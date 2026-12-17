import os
import uuid
from datetime import datetime, timedelta
from typing import Annotated, List, Optional
from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Request, Response, UploadFile
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload

from app.auth.security import ensure_doctor_assigned_to_patient, get_current_user, require_role, require_roles
from app.config import settings
from app.database.session import get_db
from app.models.all_models import (
    Appointment,
    Doctor,
    DoctorAvailability,
    DoctorVerificationStatus,
    MedicalRecord,
    Patient,
    PatientInsuranceCard,
    Speciality,
    User,
    UserRole,
)
from app.patients.routes import _validate_report_upload, serialize_insurance_card
from app.schemas.all_schemas import (
    AvailabilityCreate,
    AvailabilityResponse,
    DoctorProfileUpdate,
    DoctorPublicResponse,
    DoctorResponse,
    InsuranceCardResponse,
    MedicalRecordResponse,
    SpecialityResponse,
)
from app.security.audit import log_phi_event
from app.security.encryption import decrypt_bytes, encrypt_bytes
from app.security.us_constants import US_STATE_CODES

router = APIRouter()


def _private_credentials_dir() -> str:
    path = os.path.join(settings.UPLOAD_DIR, "private_credentials")
    os.makedirs(path, exist_ok=True)
    return path


@router.get("/specialities", response_model=List[SpecialityResponse])
async def list_specialities(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Speciality).filter(Speciality.is_active == True))
    return result.scalars().all()


@router.get("/search", response_model=List[DoctorPublicResponse])
async def search_doctors(
    state: Optional[str] = Query(default=None, min_length=2, max_length=2),
    speciality_id: Optional[str] = None,
    language: Optional[str] = None,
    query: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
):
    stmt = (
        select(Doctor)
        .join(Doctor.user)
        .options(selectinload(Doctor.user), selectinload(Doctor.speciality))
        .filter(Doctor.verification_status == DoctorVerificationStatus.VERIFIED)
    )

    if speciality_id:
        stmt = stmt.filter(Doctor.speciality_id == speciality_id)
    if language:
        stmt = stmt.filter(Doctor.languages_spoken.ilike(f"%{language}%"))
    if query:
        stmt = stmt.filter(User.full_name.ilike(f"%{query}%"))

    result = await db.execute(stmt)
    doctors = result.scalars().all()

    if state:
        target_state = state.strip().upper()
        if target_state not in US_STATE_CODES:
            raise HTTPException(status_code=400, detail="Invalid US state code.")
        doctors = [
            d for d in doctors
            if target_state in [s.upper() for s in (d.states_licensed or [])]
        ]

    return doctors


@router.get("/profile/{doctor_id}", response_model=DoctorPublicResponse)
async def get_doctor_by_id(doctor_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Doctor)
        .options(selectinload(Doctor.user), selectinload(Doctor.speciality))
        .filter(Doctor.id == doctor_id)
    )
    doctor = result.scalars().first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")
    return doctor


@router.get("/my-profile", response_model=DoctorResponse)
async def get_my_doctor_profile(
    current_user: User = Depends(require_role(UserRole.DOCTOR)),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Doctor)
        .options(selectinload(Doctor.user), selectinload(Doctor.speciality))
        .filter(Doctor.user_id == current_user.id)
    )
    doctor = result.scalars().first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor profile not found")
    return doctor


@router.put("/my-profile", response_model=DoctorResponse)
async def update_my_doctor_profile(
    update_data: DoctorProfileUpdate,
    request: Request,
    current_user: User = Depends(require_role(UserRole.DOCTOR)),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Doctor)
        .options(selectinload(Doctor.user), selectinload(Doctor.speciality))
        .filter(Doctor.user_id == current_user.id)
    )
    doctor = result.scalars().first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor profile not found")

    payload = update_data.model_dump(exclude_unset=True)
    if "state_licenses" in payload and payload["state_licenses"] is not None:
        serialized = []
        states = set(payload.get("states_licensed") or doctor.states_licensed or [])
        expiries = []
        for lic in update_data.state_licenses or []:
            serialized.append(
                {
                    "state": lic.state,
                    "license_number": lic.license_number,
                    "expiry_date": lic.expiry_date.isoformat(),
                }
            )
            states.add(lic.state)
            expiries.append(lic.expiry_date)
        payload["state_licenses"] = serialized
        payload["states_licensed"] = sorted(states)
        if serialized and not payload.get("medical_license_number"):
            payload["medical_license_number"] = serialized[0]["license_number"]
        if expiries and not payload.get("license_expiry"):
            payload["license_expiry"] = min(expiries)

    for key, value in payload.items():
        setattr(doctor, key, value)

    log_phi_event(
        db,
        user=current_user,
        action="DOCTOR_PROFILE_UPDATED",
        entity_type="Doctor",
        entity_id=doctor.id,
        request=request,
    )
    await db.commit()
    await db.refresh(doctor)
    return doctor


@router.post("/my-profile/documents", response_model=DoctorResponse)
async def upload_doctor_credential_document(
    doc_type: Annotated[str, Form()],  # "malpractice_insurance" | "government_id"
    file: UploadFile = File(...),
    request: Request = None,
    current_user: User = Depends(require_role(UserRole.DOCTOR)),
    db: AsyncSession = Depends(get_db),
):
    if doc_type not in ("malpractice_insurance", "government_id"):
        raise HTTPException(
            status_code=400,
            detail="doc_type must be 'malpractice_insurance' or 'government_id'.",
        )

    result = await db.execute(
        select(Doctor)
        .options(selectinload(Doctor.user), selectinload(Doctor.speciality))
        .filter(Doctor.user_id == current_user.id)
    )
    doctor = result.scalars().first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor profile not found")

    content = await file.read()
    safe_ext, _ = _validate_report_upload(file, content)
    stored_name = f"cred_{doc_type}_{uuid.uuid4().hex}{safe_ext}"
    stored_path = os.path.join(_private_credentials_dir(), stored_name)
    with open(stored_path, "wb") as f:
        f.write(encrypt_bytes(content))

    rel_path = f"private_credentials/{stored_name}"
    if doc_type == "malpractice_insurance":
        doctor.malpractice_insurance_doc = rel_path
    else:
        doctor.government_id_doc = rel_path

    log_phi_event(
        db,
        user=current_user,
        action="DOCTOR_CREDENTIAL_UPLOADED",
        entity_type="Doctor",
        entity_id=doctor.id,
        request=request,
        details=f"Uploaded {doc_type}",
    )
    await db.commit()
    await db.refresh(doctor)
    return doctor


@router.get("/{doctor_id}/documents/{doc_type}")
async def download_doctor_credential_document(
    doctor_id: str,
    doc_type: str,
    current_user: User = Depends(require_roles(UserRole.DOCTOR, UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    if doc_type not in ("malpractice_insurance", "government_id"):
        raise HTTPException(status_code=400, detail="Invalid credential document type.")

    res = await db.execute(select(Doctor).filter(Doctor.id == doctor_id))
    doctor = res.scalars().first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")
    if current_user.role == UserRole.DOCTOR and doctor.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to access another provider's credential files.")

    rel_path = (
        doctor.malpractice_insurance_doc
        if doc_type == "malpractice_insurance"
        else doctor.government_id_doc
    )
    if not rel_path:
        raise HTTPException(status_code=404, detail="Document not uploaded.")

    full_path = os.path.join(_private_credentials_dir(), os.path.basename(rel_path))
    if not os.path.exists(full_path):
        raise HTTPException(status_code=404, detail="Document file missing on server.")

    with open(full_path, "rb") as f:
        decrypted = decrypt_bytes(f.read())

    ext = os.path.splitext(full_path)[1].lower()
    media = "application/pdf" if ext == ".pdf" else "image/png" if ext == ".png" else "image/jpeg"
    return Response(
        content=decrypted,
        media_type=media,
        headers={"Content-Disposition": f'inline; filename="{os.path.basename(full_path)}"'},
    )


@router.post("/availabilities", response_model=AvailabilityResponse)
async def set_doctor_availability(
    avail_in: AvailabilityCreate,
    current_user: User = Depends(require_role(UserRole.DOCTOR)),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Doctor).filter(Doctor.user_id == current_user.id))
    doctor = result.scalars().first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor profile not found")

    new_avail = DoctorAvailability(
        doctor_id=doctor.id,
        day_of_week=avail_in.day_of_week,
        start_time=avail_in.start_time,
        end_time=avail_in.end_time,
        slot_duration_minutes=avail_in.slot_duration_minutes,
        is_active=True,
    )
    db.add(new_avail)
    await db.commit()
    await db.refresh(new_avail)
    return new_avail


@router.get("/{doctor_id}/slots")
async def get_doctor_available_slots(
    doctor_id: str,
    date: str = Query(..., regex=r"^\d{4}-\d{2}-\d{2}$"),
    db: AsyncSession = Depends(get_db),
):
    doc_res = await db.execute(select(Doctor).filter(Doctor.id == doctor_id))
    doctor = doc_res.scalars().first()
    if not doctor or doctor.verification_status != DoctorVerificationStatus.VERIFIED:
        raise HTTPException(status_code=404, detail="Verified provider not found.")

    date_obj = datetime.strptime(date, "%Y-%m-%d").date()
    day_of_week = date_obj.weekday()

    result = await db.execute(
        select(DoctorAvailability).filter(
            DoctorAvailability.doctor_id == doctor_id,
            DoctorAvailability.day_of_week == day_of_week,
        )
    )
    availabilities = result.scalars().all()

    booked_res = await db.execute(
        select(Appointment).filter(
            Appointment.doctor_id == doctor_id,
            Appointment.appointment_date == date,
            Appointment.status.notin_(["cancelled"]),
        )
    )
    booked_slots = set((b.start_time, b.end_time) for b in booked_res.scalars().all())

    available_slots = []
    ranges = availabilities if availabilities else [
        DoctorAvailability(
            doctor_id=doctor_id,
            day_of_week=day_of_week,
            start_time="09:00",
            end_time="17:00",
            slot_duration_minutes=30,
        )
    ]

    for avail in ranges:
        start_dt = datetime.strptime(avail.start_time, "%H:%M")
        end_dt = datetime.strptime(avail.end_time, "%H:%M")
        step = timedelta(minutes=avail.slot_duration_minutes)

        curr = start_dt
        while curr + step <= end_dt:
            s_str = curr.strftime("%H:%M")
            e_str = (curr + step).strftime("%H:%M")
            is_booked = (s_str, e_str) in booked_slots
            available_slots.append(
                {
                    "start_time": s_str,
                    "end_time": e_str,
                    "is_available": not is_booked,
                }
            )
            curr += step

    return {"doctor_id": doctor_id, "date": date, "slots": available_slots}


@router.get("/patients/{patient_id}/reports", response_model=List[MedicalRecordResponse])
async def get_assigned_patient_medical_reports(
    patient_id: str,
    request: Request = None,
    current_user: User = Depends(require_role(UserRole.DOCTOR)),
    db: AsyncSession = Depends(get_db),
):
    if current_user.role == UserRole.DOCTOR:
        await ensure_doctor_assigned_to_patient(db, current_user.id, patient_id)

    records_res = await db.execute(
        select(MedicalRecord)
        .filter(MedicalRecord.patient_id == patient_id)
        .order_by(MedicalRecord.report_date.desc(), MedicalRecord.created_at.desc())
    )
    records = records_res.scalars().all()
    log_phi_event(
        db,
        user=current_user,
        action="PHI_READ",
        entity_type="PatientMedicalRecords",
        entity_id=patient_id,
        request=request,
    )
    await db.commit()
    return records


@router.get("/patients/{patient_id}/insurance-card", response_model=Optional[InsuranceCardResponse])
async def get_assigned_patient_insurance_card(
    patient_id: str,
    request: Request = None,
    current_user: User = Depends(require_role(UserRole.DOCTOR)),
    db: AsyncSession = Depends(get_db),
):
    if current_user.role == UserRole.DOCTOR:
        await ensure_doctor_assigned_to_patient(db, current_user.id, patient_id)

    card_res = await db.execute(
        select(PatientInsuranceCard)
        .options(selectinload(PatientInsuranceCard.patient).selectinload(Patient.user))
        .filter(PatientInsuranceCard.patient_id == patient_id)
    )
    card = card_res.scalars().first()
    if card:
        log_phi_event(
            db,
            user=current_user,
            action="PHI_READ",
            entity_type="PatientInsuranceCard",
            entity_id=card.id,
            request=request,
        )
        await db.commit()
    return serialize_insurance_card(card) if card else None
