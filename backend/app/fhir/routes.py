from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from app.auth.security import get_current_user, ensure_appointment_participant, ensure_doctor_assigned_to_patient
from app.database.session import get_db
from app.fhir.mappers import (
    appointment_to_fhir,
    medication_request_to_fhir,
    patient_to_fhir,
    practitioner_to_fhir,
)
from app.models.all_models import Appointment, Doctor, Patient, Prescription, User, UserRole
from app.security.audit import log_phi_event

router = APIRouter()


@router.get("/Patient/{patient_id}")
async def get_fhir_patient(
    patient_id: str,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    res = await db.execute(
        select(Patient).options(selectinload(Patient.user)).filter(Patient.id == patient_id)
    )
    patient = res.scalars().first()
    if not patient:
        raise HTTPException(status_code=404, detail="FHIR Patient resource not found")

    if current_user.role == UserRole.PATIENT and patient.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    elif current_user.role == UserRole.DOCTOR:
        await ensure_doctor_assigned_to_patient(db, current_user.id, patient.id)
    elif current_user.role == UserRole.SUPPORT:
        raise HTTPException(status_code=403, detail="Support role cannot access clinical FHIR Patient records")

    log_phi_event(db, user=current_user, action="PHI_READ", entity_type="FHIR_Patient", entity_id=patient.id, request=request)
    await db.commit()
    return patient_to_fhir(patient)


@router.get("/Practitioner/{doctor_id}")
async def get_fhir_practitioner(
    doctor_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    res = await db.execute(
        select(Doctor).options(selectinload(Doctor.user)).filter(Doctor.id == doctor_id)
    )
    doctor = res.scalars().first()
    if not doctor:
        raise HTTPException(status_code=404, detail="FHIR Practitioner resource not found")
    return practitioner_to_fhir(doctor)


@router.get("/Appointment/{appointment_id}")
async def get_fhir_appointment(
    appointment_id: str,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    res = await db.execute(
        select(Appointment)
        .options(selectinload(Appointment.patient), selectinload(Appointment.doctor))
        .filter(Appointment.id == appointment_id)
    )
    apt = res.scalars().first()
    if not apt:
        raise HTTPException(status_code=404, detail="FHIR Appointment resource not found")
    ensure_appointment_participant(apt, current_user)
    log_phi_event(db, user=current_user, action="PHI_READ", entity_type="FHIR_Appointment", entity_id=apt.id, request=request)
    await db.commit()
    return appointment_to_fhir(apt)


@router.get("/MedicationRequest/{prescription_id}")
async def get_fhir_medication_request(
    prescription_id: str,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    res = await db.execute(
        select(Prescription)
        .options(selectinload(Prescription.patient), selectinload(Prescription.doctor))
        .filter(Prescription.id == prescription_id)
    )
    rx = res.scalars().first()
    if not rx:
        raise HTTPException(status_code=404, detail="FHIR MedicationRequest resource not found")
    if current_user.role == UserRole.PATIENT and (not rx.patient or rx.patient.user_id != current_user.id):
        raise HTTPException(status_code=403, detail="Not authorized")
    elif current_user.role == UserRole.DOCTOR and (not rx.doctor or rx.doctor.user_id != current_user.id):
        raise HTTPException(status_code=403, detail="Not authorized")
    elif current_user.role == UserRole.SUPPORT:
        raise HTTPException(status_code=403, detail="Support role cannot access medication orders")

    log_phi_event(db, user=current_user, action="PHI_READ", entity_type="FHIR_MedicationRequest", entity_id=rx.id, request=request)
    await db.commit()
    return medication_request_to_fhir(rx)
