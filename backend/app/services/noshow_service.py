from datetime import datetime, timedelta, timezone
from decimal import Decimal
from typing import Any
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.audit import record_audit_event
from app.core.config import settings
from app.models.clinical import Appointment
from app.models.user import PatientProfile

STANDARD_NOSHOW_FEE_USD = Decimal("25.00")


def compute_waiting_room_status(appointment: Appointment, now_utc: datetime | None = None) -> dict[str, Any]:
    now = now_utc or datetime.now(timezone.utc)
    start = appointment.scheduled_start_utc
    if start.tzinfo is None:
        start = start.replace(tzinfo=timezone.utc)

    grace_deadline = start + timedelta(minutes=settings.NOSHOW_GRACE_MINUTES)
    remaining_seconds = int((grace_deadline - now).total_seconds())

    if appointment.status == "no_show" or (
        appointment.visit_type == "live_video"
        and appointment.status in ("scheduled", "waiting")
        and appointment.patient_checked_in_at is None
        and remaining_seconds <= 0
    ):
        return {
            "appointment_id": appointment.id,
            "status": "no_show",
            "grace_minutes": settings.NOSHOW_GRACE_MINUTES,
            "remaining_seconds": 0,
            "countdown_display": "00:00",
            "join_video_locked": True,
            "insurance_claim_eligible": False,
            "expired": True,
        }

    clamped = max(0, min(remaining_seconds, settings.NOSHOW_GRACE_MINUTES * 60))
    mins, secs = divmod(clamped, 60)
    return {
        "appointment_id": appointment.id,
        "status": appointment.status,
        "grace_minutes": settings.NOSHOW_GRACE_MINUTES,
        "remaining_seconds": clamped,
        "countdown_display": f"{mins:02d}:{secs:02d}",
        "join_video_locked": bool(appointment.video_join_locked),
        "insurance_claim_eligible": bool(appointment.insurance_claim_eligible),
        "expired": False,
    }


def apply_noshow_policy(db: Session, appointment: Appointment, now_utc: datetime | None = None) -> Appointment:
    """
    Enforces hard compliance rule:
    - Marks visit NO_SHOW
    - Locks Join Video button
    - Sets insurance_claim_eligible = False (blocks Commercial & Medicare claims)
    - Legally exempts Medicaid patients from ANY self-pay no-show fee ($0.00)
    """
    now = now_utc or datetime.now(timezone.utc)
    patient = db.get(PatientProfile, appointment.patient_id)
    plan_type = (patient.insurance_plan_type if patient else "self_pay").lower()

    appointment.status = "no_show"
    appointment.video_join_locked = True
    appointment.noshow_marked_at = now
    appointment.insurance_claim_eligible = False  # Strictly blocks insurance & Medicare claims

    if plan_type == "medicaid":
        appointment.noshow_fee_usd = Decimal("0.00")
        appointment.noshow_fee_waived_reason = "Federal/State Medicaid Legal Exemption ($0 No-Show Fee)"
    else:
        appointment.noshow_fee_usd = STANDARD_NOSHOW_FEE_USD
        appointment.noshow_fee_waived_reason = None

    db.add(appointment)
    record_audit_event(
        db,
        action="APPOINTMENT_AUTO_NOSHOW",
        resource_type="appointment",
        resource_id=appointment.id,
        actor_role="system_scheduler",
        details={
            "plan_type": plan_type,
            "insurance_claim_eligible": False,
            "video_join_locked": True,
            "noshow_fee_usd": str(appointment.noshow_fee_usd),
            "waived_reason": appointment.noshow_fee_waived_reason,
        },
        commit=False,
    )
    db.commit()
    db.refresh(appointment)
    return appointment


def sweep_expired_waiting_room_appointments(db: Session, now_utc: datetime | None = None) -> list[str]:
    now = now_utc or datetime.now(timezone.utc)
    cutoff = now - timedelta(minutes=settings.NOSHOW_GRACE_MINUTES)
    stmt = select(Appointment).where(
        Appointment.visit_type == "live_video",
        Appointment.status.in_(["scheduled", "waiting"]),
        Appointment.patient_checked_in_at.is_(None),
        Appointment.scheduled_start_utc <= cutoff,
    )
    expired = db.execute(stmt).scalars().all()
    marked_ids: list[str] = []
    for appt in expired:
        apply_noshow_policy(db, appt, now_utc=now)
        marked_ids.append(appt.id)
    return marked_ids