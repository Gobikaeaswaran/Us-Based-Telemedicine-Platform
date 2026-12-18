from datetime import date
from decimal import Decimal
from fastapi import APIRouter, Depends, File, Form, HTTPException, Request, UploadFile
from pydantic import BaseModel, Field
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.core.audit import record_audit_event
from app.core.config import SUPPORTED_LANGUAGES, US_STATES, settings
from app.core.database import get_db
from app.core.deps import require_roles
from app.core.security import validate_and_save_upload
from app.models.clinical import PatientLabReport, PatientVitalLog
from app.models.user import PatientProfile, User
from app.services.gemini_service import evaluate_vitals_and_day3_checkin, explain_lab_report

router = APIRouter(prefix="/patients", tags=["Patients, Labs & Vitals"])


class PatientProfileUpdate(BaseModel):
    date_of_birth: date | None = None
    height_inches: float | None = Field(default=None, ge=20, le=108)
    weight_lbs: float | None = Field(default=None, ge=10, le=900)
    allergies: str | None = None
    current_medications: str | None = None
    preferred_language: str | None = None
    home_state: str | None = None
    preferred_pharmacy_name: str | None = None
    preferred_pharmacy_address: str | None = None
    preferred_pharmacy_ncpdp_id: str | None = None
    insurance_plan_type: str | None = None


class VitalLogCreate(BaseModel):
    appointment_id: str | None = None
    systolic_bp: int | None = Field(default=None, ge=50, le=260)
    diastolic_bp: int | None = Field(default=None, ge=30, le=160)
    temperature_f: float | None = Field(default=None, ge=90.0, le=110.0)
    blood_sugar_mg_dl: int | None = Field(default=None, ge=25, le=700)
    pain_level_1_10: int | None = Field(default=None, ge=1, le=10)
    symptoms_note: str = ""


def _mask_member_id(raw: str) -> str:
    clean = "".join(ch for ch in (raw or "") if ch.isalnum())
    if len(clean) <= 4:
        return f"XXXX-{clean}"
    return f"XXXX-XXXX-{clean[-4:]}"


def _serialize_patient(user: User, p: PatientProfile) -> dict:
    return {
        "patient_id": p.id,
        "user_id": user.id,
        "full_name": user.full_name,
        "email": user.email,
        "phone_us": user.phone_us,
        "date_of_birth": str(p.date_of_birth) if p.date_of_birth else None,
        "height_inches": p.height_inches,
        "weight_lbs": p.weight_lbs,
        "allergies": p.allergies,
        "current_medications": p.current_medications,
        "preferred_language": p.preferred_language,
        "home_state": p.home_state,
        "preferred_pharmacy_name": p.preferred_pharmacy_name,
        "preferred_pharmacy_address": p.preferred_pharmacy_address,
        "preferred_pharmacy_ncpdp_id": p.preferred_pharmacy_ncpdp_id,
        "insurance_plan_type": p.insurance_plan_type,
        "insurance_provider": p.insurance_provider,
        "insurance_member_id_masked": p.insurance_member_id_masked,
        "insurance_group_number": p.insurance_group_number,
        "insurance_copay_usd": float(p.insurance_copay_usd),
        "insurance_card_original_name": p.insurance_card_original_name,
        "insurance_verification_status": p.insurance_verification_status,
        "insurance_rejection_reason": p.insurance_rejection_reason,
        "photo_id_original_name": p.photo_id_original_name,
    }


@router.get("/me")
def get_my_patient_profile(current_user: User = Depends(require_roles("patient")), db: Session = Depends(get_db)):
    p = db.execute(select(PatientProfile).where(PatientProfile.user_id == current_user.id)).scalar_one_or_none()
    if not p:
        raise HTTPException(status_code=404, detail="Patient profile not found.")
    return _serialize_patient(current_user, p)


@router.put("/me")
def update_my_patient_profile(
    payload: PatientProfileUpdate,
    current_user: User = Depends(require_roles("patient")),
    db: Session = Depends(get_db),
):
    p = db.execute(select(PatientProfile).where(PatientProfile.user_id == current_user.id)).scalar_one_or_none()
    if not p:
        raise HTTPException(status_code=404, detail="Patient profile not found.")

    if payload.home_state and payload.home_state.upper() not in US_STATES:
        raise HTTPException(status_code=400, detail="Invalid US state code.")
    if payload.preferred_language and payload.preferred_language not in SUPPORTED_LANGUAGES:
        raise HTTPException(status_code=400, detail="Unsupported language.")

    for field in (
        "date_of_birth", "height_inches", "weight_lbs", "allergies", "current_medications",
        "preferred_language", "preferred_pharmacy_name", "preferred_pharmacy_address",
        "preferred_pharmacy_ncpdp_id", "insurance_plan_type",
    ):
        val = getattr(payload, field)
        if val is not None:
            setattr(p, field, val)
    if payload.home_state:
        p.home_state = payload.home_state.upper()

    db.commit()
    db.refresh(p)
    return _serialize_patient(current_user, p)


@router.post("/me/insurance-card")
async def upload_insurance_card(
    request: Request,
    insurance_plan_type: str = Form(...),  # commercial | medicare | medicaid
    insurance_provider: str = Form(...),
    member_id: str = Form(...),
    group_number: str = Form(default=""),
    copay_usd: float = Form(default=25.0),
    file: UploadFile = File(...),
    current_user: User = Depends(require_roles("patient")),
    db: Session = Depends(get_db),
):
    if insurance_plan_type not in ("commercial", "medicare", "medicaid"):
        raise HTTPException(status_code=400, detail="Plan type must be commercial, medicare, or medicaid.")

    p = db.execute(select(PatientProfile).where(PatientProfile.user_id == current_user.id)).scalar_one_or_none()
    if not p:
        raise HTTPException(status_code=404, detail="Patient profile not found.")

    saved = await validate_and_save_upload(file, category="insurance", allowed_types=("pdf", "jpg", "png"))
    p.insurance_plan_type = insurance_plan_type
    p.insurance_provider = insurance_provider.strip()
    p.insurance_member_id_masked = _mask_member_id(member_id)
    p.insurance_group_number = group_number.strip() or None
    p.insurance_copay_usd = Decimal("0.00") if insurance_plan_type == "medicaid" else Decimal(str(copay_usd))
    p.insurance_card_path = saved["relative_path"]
    p.insurance_card_original_name = saved["original_filename"]
    p.insurance_verification_status = "pending"
    p.insurance_rejection_reason = None
    db.commit()

    record_audit_event(
        db,
        action="PATIENT_INSURANCE_UPLOADED",
        resource_type="patient_profile",
        resource_id=p.id,
        actor_user_id=current_user.id,
        actor_role="patient",
        ip_address=request.client.host if request.client else None,
        details={"plan_type": insurance_plan_type, "provider": p.insurance_provider},
    )
    return {"status": "pending_admin_verification", "profile": _serialize_patient(current_user, p)}


@router.post("/me/photo-id")
async def upload_photo_id(
    request: Request,
    file: UploadFile = File(...),
    current_user: User = Depends(require_roles("patient")),
    db: Session = Depends(get_db),
):
    p = db.execute(select(PatientProfile).where(PatientProfile.user_id == current_user.id)).scalar_one_or_none()
    if not p:
        raise HTTPException(status_code=404, detail="Patient profile not found.")

    saved = await validate_and_save_upload(file, category="photo_ids", allowed_types=("pdf", "jpg", "png"))
    p.photo_id_path = saved["relative_path"]
    p.photo_id_original_name = saved["original_filename"]
    db.commit()

    record_audit_event(
        db,
        action="PATIENT_PHOTO_ID_UPLOADED",
        resource_type="patient_profile",
        resource_id=p.id,
        actor_user_id=current_user.id,
        actor_role="patient",
        ip_address=request.client.host if request.client else None,
    )
    return {"status": "uploaded", "filename": saved["original_filename"]}


@router.get("/me/labs")
def list_my_labs(current_user: User = Depends(require_roles("patient")), db: Session = Depends(get_db)):
    p = db.execute(select(PatientProfile).where(PatientProfile.user_id == current_user.id)).scalar_one_or_none()
    labs = db.execute(
        select(PatientLabReport).where(PatientLabReport.patient_id == p.id).order_by(desc(PatientLabReport.created_at))
    ).scalars().all()
    return [
        {
            "id": l.id,
            "title": l.title,
            "original_filename": l.original_filename,
            "ai_explanation_en": l.ai_explanation_en,
            "ai_explanation_translated": l.ai_explanation_translated,
            "flagged_values": l.flagged_values,
            "doctor_questions": l.doctor_questions,
            "ai_disclosure_badge": l.ai_disclosure_badge,
            "created_at": l.created_at.isoformat(),
        }
        for l in labs
    ]


@router.post("/me/labs")
async def upload_lab_and_explain(
    request: Request,
    title: str = Form(...),
    appointment_id: str | None = Form(default=None),
    file: UploadFile = File(...),
    current_user: User = Depends(require_roles("patient")),
    db: Session = Depends(get_db),
):
    p = db.execute(select(PatientProfile).where(PatientProfile.user_id == current_user.id)).scalar_one_or_none()
    saved = await validate_and_save_upload(file, category="labs", allowed_types=("pdf", "jpg", "png"))
    full_path = settings.UPLOAD_ROOT / saved["relative_path"]

    ai_exp = explain_lab_report(full_path, p.preferred_language)
    lab = PatientLabReport(
        patient_id=p.id,
        appointment_id=appointment_id or None,
        title=title.strip(),
        file_path=saved["relative_path"],
        original_filename=saved["original_filename"],
        mime_type=saved["mime_type"],
        ai_explanation_en=ai_exp["explanation_en"],
        ai_explanation_translated=ai_exp["explanation_translated"],
        flagged_values=ai_exp["flagged_values"],
        doctor_questions=ai_exp["doctor_questions"],
    )
    db.add(lab)
    db.commit()
    db.refresh(lab)

    record_audit_event(
        db,
        action="PATIENT_LAB_UPLOADED_AI_EXPLAINED",
        resource_type="patient_lab_report",
        resource_id=lab.id,
        actor_user_id=current_user.id,
        actor_role="patient",
        ip_address=request.client.host if request.client else None,
        details={"title": lab.title, "language": p.preferred_language},
    )
    return {
        "id": lab.id,
        "title": lab.title,
        "original_filename": lab.original_filename,
        "ai_explanation_en": lab.ai_explanation_en,
        "ai_explanation_translated": lab.ai_explanation_translated,
        "flagged_values": lab.flagged_values,
        "doctor_questions": lab.doctor_questions,
        "ai_disclosure_badge": lab.ai_disclosure_badge,
    }


@router.get("/me/vitals")
def list_my_vitals(current_user: User = Depends(require_roles("patient")), db: Session = Depends(get_db)):
    p = db.execute(select(PatientProfile).where(PatientProfile.user_id == current_user.id)).scalar_one_or_none()
    rows = db.execute(
        select(PatientVitalLog).where(PatientVitalLog.patient_id == p.id).order_by(desc(PatientVitalLog.created_at))
    ).scalars().all()
    return [
        {
            "id": v.id,
            "appointment_id": v.appointment_id,
            "systolic_bp": v.systolic_bp,
            "diastolic_bp": v.diastolic_bp,
            "temperature_f": v.temperature_f,
            "blood_sugar_mg_dl": v.blood_sugar_mg_dl,
            "pain_level_1_10": v.pain_level_1_10,
            "symptoms_note": v.symptoms_note,
            "day3_checkin_prompt": v.day3_checkin_prompt,
            "day3_ai_assessment": v.day3_ai_assessment,
            "doctor_flagged": v.doctor_flagged,
            "flag_reason": v.flag_reason,
            "created_at": v.created_at.isoformat(),
        }
        for v in rows
    ]


@router.post("/me/vitals")
def log_daily_vitals(
    payload: VitalLogCreate,
    request: Request,
    current_user: User = Depends(require_roles("patient")),
    db: Session = Depends(get_db),
):
    p = db.execute(select(PatientProfile).where(PatientProfile.user_id == current_user.id)).scalar_one_or_none()
    eval_res = evaluate_vitals_and_day3_checkin(
        systolic_bp=payload.systolic_bp,
        diastolic_bp=payload.diastolic_bp,
        temperature_f=payload.temperature_f,
        blood_sugar_mg_dl=payload.blood_sugar_mg_dl,
        pain_level_1_10=payload.pain_level_1_10,
        symptoms_note=payload.symptoms_note,
    )

    vital = PatientVitalLog(
        patient_id=p.id,
        appointment_id=payload.appointment_id,
        systolic_bp=payload.systolic_bp,
        diastolic_bp=payload.diastolic_bp,
        temperature_f=payload.temperature_f,
        blood_sugar_mg_dl=payload.blood_sugar_mg_dl,
        pain_level_1_10=payload.pain_level_1_10,
        symptoms_note=payload.symptoms_note,
        day3_checkin_prompt=eval_res["day3_checkin_prompt"],
        day3_ai_assessment=eval_res["day3_ai_assessment"],
        doctor_flagged=eval_res["doctor_flagged"],
        flag_reason=eval_res["flag_reason"],
    )
    db.add(vital)
    db.commit()
    db.refresh(vital)

    record_audit_event(
        db,
        action="PATIENT_VITALS_LOGGED_FLAGGED" if vital.doctor_flagged else "PATIENT_VITALS_LOGGED",
        resource_type="patient_vital_log",
        resource_id=vital.id,
        actor_user_id=current_user.id,
        actor_role="patient",
        ip_address=request.client.host if request.client else None,
        details={"doctor_flagged": vital.doctor_flagged, "flag_reason": vital.flag_reason},
    )
    return {
        "id": vital.id,
        "red_flag": eval_res["red_flag"],
        "doctor_flagged": vital.doctor_flagged,
        "flag_reason": vital.flag_reason,
        "day3_checkin_prompt": vital.day3_checkin_prompt,
        "day3_ai_assessment": vital.day3_ai_assessment,
        "created_at": vital.created_at.isoformat(),
    }