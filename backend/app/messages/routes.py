from datetime import datetime
from typing import List
from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy import and_, or_
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload

from app.auth.security import get_current_user, require_roles
from app.database.session import get_db
from app.models.all_models import (
    Appointment,
    AppointmentStatus,
    Doctor,
    Patient,
    SecureMessage,
    User,
    UserRole,
)
from app.notifications.service import (
    PHI_FREE_EMAIL_BODY,
    PHI_FREE_EMAIL_SUBJECT,
    PHI_FREE_SMS_BODY,
    create_and_dispatch_notification,
)
from app.schemas.all_schemas import SecureMessageCreate, SecureMessageResponse
from app.security.audit import log_phi_event

router = APIRouter()


async def _verify_messaging_relationship(
    db: AsyncSession,
    sender: User,
    recipient_user_id: str,
) -> User:
    rec_res = await db.execute(select(User).filter(User.id == recipient_user_id))
    recipient = rec_res.scalars().first()
    if not recipient:
        raise HTTPException(status_code=404, detail="Recipient user not found.")

    if sender.role == UserRole.ADMIN:
        return recipient
    if sender.role == UserRole.SUPPORT:
        raise HTTPException(status_code=403, detail="Support staff cannot access clinical messaging threads.")

    if sender.role == UserRole.PATIENT and recipient.role == UserRole.DOCTOR:
        pat_res = await db.execute(select(Patient).filter(Patient.user_id == sender.id))
        doc_res = await db.execute(select(Doctor).filter(Doctor.user_id == recipient.id))
        pat = pat_res.scalars().first()
        doc = doc_res.scalars().first()
        if pat and doc:
            apt_res = await db.execute(
                select(Appointment.id).filter(
                    Appointment.patient_id == pat.id,
                    Appointment.doctor_id == doc.id,
                    Appointment.status != AppointmentStatus.CANCELLED,
                )
            )
            if apt_res.scalars().first():
                return recipient

    if sender.role == UserRole.DOCTOR and recipient.role == UserRole.PATIENT:
        doc_res = await db.execute(select(Doctor).filter(Doctor.user_id == sender.id))
        pat_res = await db.execute(select(Patient).filter(Patient.user_id == recipient.id))
        doc = doc_res.scalars().first()
        pat = pat_res.scalars().first()
        if pat and doc:
            apt_res = await db.execute(
                select(Appointment.id).filter(
                    Appointment.patient_id == pat.id,
                    Appointment.doctor_id == doc.id,
                    Appointment.status != AppointmentStatus.CANCELLED,
                )
            )
            if apt_res.scalars().first():
                return recipient

    raise HTTPException(
        status_code=403,
        detail="Secure messaging is restricted to patients and their assigned care providers.",
    )


@router.get("/contacts")
async def list_secure_message_contacts(
    current_user: User = Depends(require_roles(UserRole.PATIENT, UserRole.DOCTOR)),
    db: AsyncSession = Depends(get_db),
):
    if current_user.role == UserRole.PATIENT:
        pat = (await db.execute(select(Patient).filter(Patient.user_id == current_user.id))).scalars().first()
        if not pat:
            return []
        apts = (
            await db.execute(
                select(Appointment)
                .options(selectinload(Appointment.doctor).selectinload(Doctor.user))
                .filter(
                    Appointment.patient_id == pat.id,
                    Appointment.status != AppointmentStatus.CANCELLED,
                )
            )
        ).scalars().all()
        seen = {}
        for a in apts:
            if a.doctor and a.doctor.user and a.doctor.user_id not in seen:
                seen[a.doctor.user_id] = {
                    "user_id": a.doctor.user_id,
                    "full_name": a.doctor.user.full_name,
                    "role": "doctor",
                    "appointment_id": a.id,
                }
        return list(seen.values())

    doc = (await db.execute(select(Doctor).filter(Doctor.user_id == current_user.id))).scalars().first()
    if not doc:
        return []
    apts = (
        await db.execute(
            select(Appointment)
            .options(selectinload(Appointment.patient).selectinload(Patient.user))
            .filter(
                Appointment.doctor_id == doc.id,
                Appointment.status != AppointmentStatus.CANCELLED,
            )
        )
    ).scalars().all()
    seen = {}
    for a in apts:
        if a.patient and a.patient.user and a.patient.user_id not in seen:
            seen[a.patient.user_id] = {
                "user_id": a.patient.user_id,
                "full_name": a.patient.user.full_name,
                "role": "patient",
                "appointment_id": a.id,
            }
    return list(seen.values())


@router.get("/{other_user_id}", response_model=List[SecureMessageResponse])
async def get_message_thread(
    other_user_id: str,
    request: Request,
    current_user: User = Depends(require_roles(UserRole.PATIENT, UserRole.DOCTOR, UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    await _verify_messaging_relationship(db, current_user, other_user_id)
    res = await db.execute(
        select(SecureMessage)
        .filter(
            or_(
                and_(
                    SecureMessage.sender_user_id == current_user.id,
                    SecureMessage.recipient_user_id == other_user_id,
                ),
                and_(
                    SecureMessage.sender_user_id == other_user_id,
                    SecureMessage.recipient_user_id == current_user.id,
                ),
            )
        )
        .order_by(SecureMessage.created_at.asc())
    )
    messages = res.scalars().all()
    now = datetime.utcnow()
    for msg in messages:
        if msg.recipient_user_id == current_user.id and msg.read_at is None:
            msg.read_at = now

    log_phi_event(
        db,
        user=current_user,
        action="PHI_READ",
        entity_type="SecureMessageThread",
        entity_id=other_user_id,
        request=request,
    )
    await db.commit()
    return messages


@router.post("/", response_model=SecureMessageResponse, status_code=201)
async def send_secure_message(
    msg_in: SecureMessageCreate,
    request: Request,
    current_user: User = Depends(require_roles(UserRole.PATIENT, UserRole.DOCTOR)),
    db: AsyncSession = Depends(get_db),
):
    recipient = await _verify_messaging_relationship(db, current_user, msg_in.recipient_user_id)
    msg = SecureMessage(
        appointment_id=msg_in.appointment_id,
        sender_user_id=current_user.id,
        recipient_user_id=recipient.id,
        body=msg_in.body.strip(),
    )
    db.add(msg)
    await db.flush()

    log_phi_event(
        db,
        user=current_user,
        action="PHI_CREATE",
        entity_type="SecureMessage",
        entity_id=msg.id,
        request=request,
    )

    await create_and_dispatch_notification(
        db=db,
        user_id=recipient.id,
        notification_type="secure_message.received",
        title="New Secure Care Message",
        body="You have a new message, please log in.",
        action_url="/doctor/dashboard" if recipient.role == UserRole.DOCTOR else "/patient/dashboard",
        channels=("in_app", "email", "sms"),
        email_subject=PHI_FREE_EMAIL_SUBJECT,
        email_body=PHI_FREE_EMAIL_BODY,
        sms_body=PHI_FREE_SMS_BODY,
    )
    await db.commit()
    await db.refresh(msg)
    return msg
