from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field
from sqlalchemy import desc, select
from sqlalchemy.orm import Session, selectinload

from app.core.audit import record_audit_event, verify_audit_chain
from app.core.config import US_STATES, settings
from app.core.database import get_db
from app.core.deps import require_roles
from app.models.audit import HipaaAuditLog
from app.models.clinical import Appointment, PaymentTransaction
from app.models.user import DoctorProfile, DoctorStateLicense, PatientProfile, User

router = APIRouter(prefix="/admin", tags=["Admin Console (Internal URL Ready)"])


class ReviewDecision(BaseModel):
    decision: str = Field(pattern="^(approved|rejected)$")
    reason: str | None = None


@router.get("/doctors/kyc")
def list_doctors_for_kyc(
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    docs = db.execute(
        select(DoctorProfile)
        .options(selectinload(DoctorProfile.user), selectinload(DoctorProfile.state_licenses))
        .order_by(desc(DoctorProfile.created_at))
    ).scalars().all()

    return {
        "doctors": [
            {
                "doctor_id": d.id,
                "full_name": d.user.full_name,
                "email": d.user.email,
                "npi_number": d.npi_number,
                "specialty": d.specialty,
                "kyc_status": d.kyc_status,
                "live_video_fee_usd": float(d.live_video_fee_usd),
                "async_express_fee_usd": float(d.async_express_fee_usd),
                "state_licenses": [
                    {
                        "id": l.id,
                        "state_code": l.state_code,
                        "state_name": US_STATES.get(l.state_code, l.state_code),
                        "license_number": l.license_number,
                        "expiration_date": str(l.expiration_date),
                        "certificate_original_name": l.certificate_original_name,
                        "certificate_mime_type": l.certificate_mime_type,
                        "verification_status": l.verification_status,
                        "rejection_reason": l.rejection_reason,
                        "reviewed_at": l.reviewed_at.isoformat() if l.reviewed_at else None,
                    }
                    for l in d.state_licenses
                ],
            }
            for d in docs
        ]
    }


@router.get("/licenses/{license_id}/certificate")
def view_state_license_certificate(
    license_id: str,
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    lic = db.get(DoctorStateLicense, license_id)
    if not lic:
        raise HTTPException(status_code=404, detail="State license not found.")
    full_path = settings.UPLOAD_ROOT / lic.certificate_file_path
    if not full_path.exists():
        raise HTTPException(status_code=404, detail="Certificate file missing on disk.")
    return FileResponse(path=str(full_path), media_type=lic.certificate_mime_type, filename=lic.certificate_original_name)


@router.put("/licenses/{license_id}/review")
def review_state_license(
    license_id: str,
    payload: ReviewDecision,
    request: Request,
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    lic = db.get(DoctorStateLicense, license_id)
    if not lic:
        raise HTTPException(status_code=404, detail="State license not found.")
    doc = db.execute(
        select(DoctorProfile).options(selectinload(DoctorProfile.state_licenses)).where(DoctorProfile.id == lic.doctor_id)
    ).scalar_one()

    lic.verification_status = payload.decision
    lic.reviewed_by_admin_id = current_user.id
    lic.reviewed_at = datetime.now(timezone.utc)
    lic.rejection_reason = payload.reason if payload.decision == "rejected" else None

    # Automatically promote doctor KYC to approved once >=1 State Medical Board certificate is approved
    if any(l.verification_status == "approved" for l in doc.state_licenses):
        doc.kyc_status = "approved"
    elif all(l.verification_status == "rejected" for l in doc.state_licenses):
        doc.kyc_status = "rejected"
    else:
        doc.kyc_status = "pending"

    db.commit()

    record_audit_event(
        db,
        action=f"ADMIN_LICENSE_{payload.decision.upper()}",
        resource_type="doctor_state_license",
        resource_id=lic.id,
        actor_user_id=current_user.id,
        actor_role="admin",
        ip_address=request.client.host if request.client else None,
        details={"doctor_id": doc.id, "state_code": lic.state_code, "doctor_kyc_status": doc.kyc_status},
    )
    return {"license_id": lic.id, "state_code": lic.state_code, "verification_status": lic.verification_status, "doctor_kyc_status": doc.kyc_status}


@router.get("/patients/insurance")
def list_patient_insurance_queue(
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    rows = db.execute(
        select(PatientProfile).options(selectinload(PatientProfile.user)).order_by(desc(PatientProfile.created_at))
    ).scalars().all()
    return {
        "patients": [
            {
                "patient_id": p.id,
                "full_name": p.user.full_name,
                "email": p.user.email,
                "home_state": p.home_state,
                "insurance_plan_type": p.insurance_plan_type,
                "insurance_provider": p.insurance_provider,
                "insurance_member_id_masked": p.insurance_member_id_masked,
                "insurance_group_number": p.insurance_group_number,
                "insurance_copay_usd": float(p.insurance_copay_usd),
                "insurance_card_original_name": p.insurance_card_original_name,
                "insurance_verification_status": p.insurance_verification_status,
                "insurance_rejection_reason": p.insurance_rejection_reason,
            }
            for p in rows
        ]
    }


@router.put("/patients/{patient_id}/insurance/review")
def review_patient_insurance(
    patient_id: str,
    payload: ReviewDecision,
    request: Request,
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    p = db.get(PatientProfile, patient_id)
    if not p:
        raise HTTPException(status_code=404, detail="Patient profile not found.")
    p.insurance_verification_status = payload.decision
    p.insurance_rejection_reason = payload.reason if payload.decision == "rejected" else None
    db.commit()

    record_audit_event(
        db,
        action=f"ADMIN_INSURANCE_{payload.decision.upper()}",
        resource_type="patient_profile",
        resource_id=p.id,
        actor_user_id=current_user.id,
        actor_role="admin",
        ip_address=request.client.host if request.client else None,
        details={"plan_type": p.insurance_plan_type, "provider": p.insurance_provider},
    )
    return {"patient_id": p.id, "insurance_verification_status": p.insurance_verification_status}


@router.get("/revenue/summary")
def get_revenue_summary(
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    txs = db.execute(select(PaymentTransaction).order_by(desc(PaymentTransaction.created_at))).scalars().all()
    appts = db.execute(select(Appointment)).scalars().all()
    gross = sum(float(t.gross_amount_usd) for t in txs if t.status == "paid")
    commission = sum(float(t.platform_commission_usd) for t in txs if t.status == "paid")
    payouts = sum(float(t.doctor_payout_usd) for t in txs if t.status == "paid")
    return {
        "gross_volume_usd": round(gross, 2),
        "platform_commission_usd": round(commission, 2),
        "doctor_payouts_usd": round(payouts, 2),
        "commission_rate": settings.PLATFORM_COMMISSION_RATE,
        "total_appointments": len(appts),
        "completed_appointments": sum(1 for a in appts if a.status == "completed"),
        "noshow_appointments": sum(1 for a in appts if a.status == "no_show"),
        "recent_transactions": [
            {
                "id": t.id,
                "appointment_id": t.appointment_id,
                "payment_method": t.payment_method,
                "gross_amount_usd": float(t.gross_amount_usd),
                "platform_commission_usd": float(t.platform_commission_usd),
                "doctor_payout_usd": float(t.doctor_payout_usd),
                "status": t.status,
                "created_at": t.created_at.isoformat(),
            }
            for t in txs[:20]
        ],
    }


@router.get("/audit-logs")
def list_audit_logs(
    limit: int = 50,
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    rows = db.execute(select(HipaaAuditLog).order_by(desc(HipaaAuditLog.sequence_num)).limit(min(limit, 200))).scalars().all()
    return {
        "logs": [
            {
                "sequence_num": r.sequence_num,
                "timestamp_iso": r.timestamp_iso,
                "actor_user_id": r.actor_user_id,
                "actor_role": r.actor_role,
                "action": r.action,
                "resource_type": r.resource_type,
                "resource_id": r.resource_id,
                "ip_address": r.ip_address,
                "details_json": r.details_json,
                "record_hash": r.record_hash[:16] + "...",
            }
            for r in rows
        ]
    }


@router.get("/audit-logs/verify")
def verify_hipaa_chain(
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    return verify_audit_chain(db)