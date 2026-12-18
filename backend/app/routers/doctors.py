from datetime import date, datetime, time, timedelta, timezone
from zoneinfo import ZoneInfo
from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Request, UploadFile
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.core.audit import record_audit_event
from app.core.config import US_STATES, US_TIMEZONES
from app.core.database import get_db
from app.core.deps import require_roles
from app.core.security import validate_and_save_upload
from app.models.clinical import Appointment, DoctorAvailabilitySlot
from app.models.user import DoctorProfile, DoctorStateLicense, User

router = APIRouter(prefix="/doctors", tags=["Doctors & 50-State Licensing"])


class DoctorProfileUpdate(BaseModel):
    specialty: str | None = None
    bio: str | None = None
    languages_spoken: list[str] | None = None
    timezone: str | None = None
    live_video_fee_usd: float | None = Field(default=None, ge=20.0, le=500.0)
    async_express_fee_usd: float | None = Field(default=None, ge=15.0, le=250.0)


class AvailabilityRuleIn(BaseModel):
    day_of_week: int = Field(ge=0, le=6)  # 0=Mon .. 6=Sun
    start_time_local: str = Field(pattern=r"^\d{2}:\d{2}$")
    end_time_local: str = Field(pattern=r"^\d{2}:\d{2}$")
    slot_duration_minutes: int = Field(default=30, ge=15, le=60)
    timezone: str = "America/New_York"


def _serialize_license(lic: DoctorStateLicense) -> dict:
    return {
        "id": lic.id,
        "state_code": lic.state_code,
        "state_name": US_STATES.get(lic.state_code, lic.state_code),
        "license_number": lic.license_number,
        "expiration_date": str(lic.expiration_date),
        "certificate_original_name": lic.certificate_original_name,
        "certificate_mime_type": lic.certificate_mime_type,
        "verification_status": lic.verification_status,
        "rejection_reason": lic.rejection_reason,
        "reviewed_at": lic.reviewed_at.isoformat() if lic.reviewed_at else None,
    }


def _serialize_doctor_card(doc: DoctorProfile, user: User, include_all_licenses: bool = False) -> dict:
    approved_states = [l.state_code for l in doc.state_licenses if l.verification_status == "approved" and l.expiration_date >= date.today()]
    return {
        "id": doc.id,
        "user_id": user.id,
        "full_name": user.full_name,
        "email": user.email,
        "npi_number": doc.npi_number,
        "specialty": doc.specialty,
        "bio": doc.bio,
        "languages_spoken": doc.languages_spoken,
        "timezone": doc.timezone,
        "live_video_fee_usd": float(doc.live_video_fee_usd),
        "async_express_fee_usd": float(doc.async_express_fee_usd),
        "kyc_status": doc.kyc_status,
        "approved_states": sorted(approved_states),
        "state_licenses": [_serialize_license(l) for l in doc.state_licenses] if include_all_licenses else None,
    }


@router.get("/discover")
def discover_doctors(
    state: str | None = Query(default=None, min_length=2, max_length=2),
    specialty: str | None = None,
    language: str | None = None,
    db: Session = Depends(get_db),
):
    stmt = (
        select(DoctorProfile)
        .options(selectinload(DoctorProfile.user), selectinload(DoctorProfile.state_licenses))
        .where(DoctorProfile.kyc_status == "approved")
    )
    doctors = db.execute(stmt).scalars().all()
    today = date.today()
    state_filter = state.upper().strip() if state else None
    results = []

    for doc in doctors:
        approved_codes = [
            l.state_code for l in doc.state_licenses
            if l.verification_status == "approved" and l.expiration_date >= today
        ]
        if not approved_codes:
            continue
        if state_filter and state_filter not in approved_codes:
            continue
        if specialty and specialty.lower() not in doc.specialty.lower():
            continue
        if language and not any(language.lower() == lang.lower() for lang in (doc.languages_spoken or [])):
            continue
        results.append(_serialize_doctor_card(doc, doc.user, include_all_licenses=False))

    return {"count": len(results), "state_filter": state_filter, "doctors": results}


@router.get("/{doctor_id}/available-slots")
def get_available_slots(
    doctor_id: str,
    target_date: date = Query(default_factory=date.today),
    patient_timezone: str = Query(default="America/New_York"),
    db: Session = Depends(get_db),
):
    if patient_timezone not in US_TIMEZONES:
        patient_timezone = "America/New_York"

    doc = db.get(DoctorProfile, doctor_id)
    if not doc:
        raise HTTPException(status_code=404, detail="Doctor not found.")

    rules = db.execute(
        select(DoctorAvailabilitySlot).where(
            DoctorAvailabilitySlot.doctor_id == doctor_id,
            DoctorAvailabilitySlot.day_of_week == target_date.weekday(),
            DoctorAvailabilitySlot.is_active.is_(True),
        )
    ).scalars().all()

    # Fallback default business hours if doctor hasn't configured specific day yet
    if not rules:
        rules = [
            DoctorAvailabilitySlot(
                doctor_id=doctor_id,
                day_of_week=target_date.weekday(),
                start_time_local="09:00",
                end_time_local="17:00",
                slot_duration_minutes=30,
                timezone=doc.timezone,
            )
        ]

    day_start_utc = datetime.combine(target_date, time.min, tzinfo=timezone.utc) - timedelta(days=1)
    day_end_utc = datetime.combine(target_date, time.max, tzinfo=timezone.utc) + timedelta(days=1)
    booked = db.execute(
        select(Appointment).where(
            Appointment.doctor_id == doctor_id,
            Appointment.status.in_(["scheduled", "waiting", "in_progress"]),
            Appointment.scheduled_start_utc >= day_start_utc,
            Appointment.scheduled_start_utc <= day_end_utc,
        )
    ).scalars().all()
    booked_starts = {
        (a.scheduled_start_utc.replace(tzinfo=timezone.utc) if a.scheduled_start_utc.tzinfo is None else a.scheduled_start_utc.astimezone(timezone.utc)).strftime("%Y-%m-%dT%H:%M")
        for a in booked
    }

    pat_tz = ZoneInfo(patient_timezone)
    now_utc = datetime.now(timezone.utc)
    slots = []

    for r in rules:
        doc_tz = ZoneInfo(r.timezone if r.timezone in US_TIMEZONES else doc.timezone)
        sh, sm = map(int, r.start_time_local.split(":"))
        eh, em = map(int, r.end_time_local.split(":"))
        cursor = datetime(target_date.year, target_date.month, target_date.day, sh, sm, tzinfo=doc_tz)
        end_dt = datetime(target_date.year, target_date.month, target_date.day, eh, em, tzinfo=doc_tz)

        while cursor + timedelta(minutes=r.slot_duration_minutes) <= end_dt:
            slot_utc = cursor.astimezone(timezone.utc)
            slot_end_utc = (cursor + timedelta(minutes=r.slot_duration_minutes)).astimezone(timezone.utc)
            slot_key = slot_utc.strftime("%Y-%m-%dT%H:%M")
            is_booked = slot_key in booked_starts
            if slot_utc > now_utc - timedelta(minutes=5):
                pat_local = slot_utc.astimezone(pat_tz)
                slots.append({
                    "start_utc": slot_utc.isoformat(),
                    "end_utc": slot_end_utc.isoformat(),
                    "patient_local_label": pat_local.strftime("%I:%M %p %Z"),
                    "doctor_local_label": cursor.strftime("%I:%M %p %Z"),
                    "available": not is_booked,
                })
            cursor += timedelta(minutes=r.slot_duration_minutes)

    return {
        "doctor_id": doctor_id,
        "date": str(target_date),
        "doctor_timezone": doc.timezone,
        "patient_timezone": patient_timezone,
        "slots": slots,
    }


@router.get("/me")
def get_my_doctor_profile(current_user: User = Depends(require_roles("doctor")), db: Session = Depends(get_db)):
    doc = db.execute(
        select(DoctorProfile)
        .options(selectinload(DoctorProfile.state_licenses))
        .where(DoctorProfile.user_id == current_user.id)
    ).scalar_one_or_none()
    if not doc:
        raise HTTPException(status_code=404, detail="Doctor profile not found.")
    slots = db.execute(select(DoctorAvailabilitySlot).where(DoctorAvailabilitySlot.doctor_id == doc.id)).scalars().all()
    data = _serialize_doctor_card(doc, current_user, include_all_licenses=True)
    data["availability_rules"] = [
        {
            "id": s.id,
            "day_of_week": s.day_of_week,
            "start_time_local": s.start_time_local,
            "end_time_local": s.end_time_local,
            "slot_duration_minutes": s.slot_duration_minutes,
            "timezone": s.timezone,
        }
        for s in slots
    ]
    return data


@router.put("/me")
def update_my_doctor_profile(
    payload: DoctorProfileUpdate,
    current_user: User = Depends(require_roles("doctor")),
    db: Session = Depends(get_db),
):
    doc = db.execute(select(DoctorProfile).where(DoctorProfile.user_id == current_user.id)).scalar_one_or_none()
    if not doc:
        raise HTTPException(status_code=404, detail="Doctor profile not found.")

    if payload.timezone and payload.timezone not in US_TIMEZONES:
        raise HTTPException(status_code=400, detail="Invalid US timezone.")

    for field in ("specialty", "bio", "languages_spoken", "timezone", "live_video_fee_usd", "async_express_fee_usd"):
        val = getattr(payload, field)
        if val is not None:
            setattr(doc, field, val)

    db.commit()
    db.refresh(doc)
    return {"status": "updated", "doctor_id": doc.id}


@router.post("/me/licenses")
async def add_or_update_state_license(
    request: Request,
    state_code: str = Form(...),
    license_number: str = Form(...),
    expiration_date: date = Form(...),
    certificate_file: UploadFile = File(...),
    current_user: User = Depends(require_roles("doctor")),
    db: Session = Depends(get_db),
):
    """Dynamic '+ Add State License' endpoint across all 50 US states + D.C. with separate certificate upload per state."""
    code = state_code.upper().strip()
    if code not in US_STATES:
        raise HTTPException(status_code=400, detail="Invalid US state code. Choose any of the 50 US states or DC.")
    if expiration_date < date.today():
        raise HTTPException(status_code=400, detail="State Medical Board license expiration date must be in the future.")

    doc = db.execute(select(DoctorProfile).where(DoctorProfile.user_id == current_user.id)).scalar_one_or_none()
    if not doc:
        raise HTTPException(status_code=404, detail="Doctor profile not found.")

    saved = await validate_and_save_upload(certificate_file, category="licenses", allowed_types=("pdf", "jpg", "png"))

    existing = db.execute(
        select(DoctorStateLicense).where(
            DoctorStateLicense.doctor_id == doc.id,
            DoctorStateLicense.state_code == code,
        )
    ).scalar_one_or_none()

    if existing:
        existing.license_number = license_number.strip()
        existing.expiration_date = expiration_date
        existing.certificate_file_path = saved["relative_path"]
        existing.certificate_original_name = saved["original_filename"]
        existing.certificate_mime_type = saved["mime_type"]
        existing.verification_status = "pending"
        existing.rejection_reason = None
        lic = existing
    else:
        lic = DoctorStateLicense(
            doctor_id=doc.id,
            state_code=code,
            license_number=license_number.strip(),
            expiration_date=expiration_date,
            certificate_file_path=saved["relative_path"],
            certificate_original_name=saved["original_filename"],
            certificate_mime_type=saved["mime_type"],
            verification_status="pending",
        )
        db.add(lic)

    db.commit()
    db.refresh(lic)

    record_audit_event(
        db,
        action="DOCTOR_STATE_LICENSE_UPLOADED",
        resource_type="doctor_state_license",
        resource_id=lic.id,
        actor_user_id=current_user.id,
        actor_role="doctor",
        ip_address=request.client.host if request.client else None,
        details={"state_code": code, "license_number": lic.license_number, "file": saved["original_filename"]},
    )
    return {"status": "pending_admin_review", "license": _serialize_license(lic)}


@router.delete("/me/licenses/{license_id}")
def delete_state_license(
    license_id: str,
    current_user: User = Depends(require_roles("doctor")),
    db: Session = Depends(get_db),
):
    doc = db.execute(select(DoctorProfile).where(DoctorProfile.user_id == current_user.id)).scalar_one_or_none()
    lic = db.get(DoctorStateLicense, license_id)
    if not doc or not lic or lic.doctor_id != doc.id:
        raise HTTPException(status_code=404, detail="State license not found.")
    db.delete(lic)
    db.commit()
    return {"status": "deleted", "license_id": license_id}


@router.put("/me/availability")
def replace_weekly_availability(
    rules: list[AvailabilityRuleIn],
    current_user: User = Depends(require_roles("doctor")),
    db: Session = Depends(get_db),
):
    doc = db.execute(select(DoctorProfile).where(DoctorProfile.user_id == current_user.id)).scalar_one_or_none()
    if not doc:
        raise HTTPException(status_code=404, detail="Doctor profile not found.")

    old = db.execute(select(DoctorAvailabilitySlot).where(DoctorAvailabilitySlot.doctor_id == doc.id)).scalars().all()
    for o in old:
        db.delete(o)

    for r in rules:
        if r.timezone not in US_TIMEZONES:
            raise HTTPException(status_code=400, detail=f"Invalid US timezone: {r.timezone}")
        db.add(
            DoctorAvailabilitySlot(
                doctor_id=doc.id,
                day_of_week=r.day_of_week,
                start_time_local=r.start_time_local,
                end_time_local=r.end_time_local,
                slot_duration_minutes=r.slot_duration_minutes,
                timezone=r.timezone,
            )
        )
    db.commit()
    return {"status": "saved", "rule_count": len(rules)}