from datetime import datetime, timezone
from typing import Any
from fastapi import HTTPException

from app.core.config import settings
from app.models.clinical import Appointment, ClinicalNote, PatientVitalLog, Prescription
from app.models.user import DoctorProfile, PatientProfile, User


# ---------------- Video Consultation Room Adapter (Jitsi / Daily.co Ready) ----------------
def build_video_room_url(appointment_id: str) -> str:
    clean_slug = appointment_id.replace("-", "")[:16]
    return f"{settings.VIDEO_BASE_URL.rstrip('/')}/USTelemed-{clean_slug}"


def resolve_joinable_video_url(appointment: Appointment) -> dict[str, Any]:
    if appointment.visit_type != "live_video":
        raise HTTPException(status_code=400, detail="Async Express consults do not use a live video room.")
    if appointment.status == "no_show" or appointment.video_join_locked:
        raise HTTPException(
            status_code=403,
            detail="Join Video is locked: 15-minute waiting room grace period expired (NO_SHOW).",
        )
    room_url = appointment.video_room_url or build_video_room_url(appointment.id)
    return {
        "provider": settings.VIDEO_PROVIDER,
        "room_url": room_url,
        "video_join_locked": False,
    }


# ---------------- HL7 FHIR R4 Visit Bundle Exporter ----------------
def build_fhir_visit_bundle(
    *,
    appointment: Appointment,
    patient_user: User,
    patient_profile: PatientProfile,
    doctor_user: User,
    doctor_profile: DoctorProfile,
    notes: list[ClinicalNote],
    prescriptions: list[Prescription],
    vitals: list[PatientVitalLog],
) -> dict[str, Any]:
    entries: list[dict[str, Any]] = [
        {
            "resource": {
                "resourceType": "Patient",
                "id": patient_profile.id,
                "name": [{"text": patient_user.full_name}],
                "birthDate": str(patient_profile.date_of_birth) if patient_profile.date_of_birth else None,
                "communication": [{"language": {"text": patient_profile.preferred_language}, "preferred": True}],
                "address": [{"state": patient_profile.home_state, "country": "US"}],
            }
        },
        {
            "resource": {
                "resourceType": "Practitioner",
                "id": doctor_profile.id,
                "identifier": [{"system": "http://hl7.org/fhir/sid/us-npi", "value": doctor_profile.npi_number}],
                "name": [{"text": doctor_user.full_name}],
                "qualification": [{"code": {"text": doctor_profile.specialty}}],
            }
        },
        {
            "resource": {
                "resourceType": "Encounter",
                "id": appointment.id,
                "status": "finished" if appointment.status == "completed" else appointment.status,
                "class": {"code": "VR", "display": "virtual"},
                "type": [{"text": appointment.visit_type}],
                "reasonCode": [{"text": appointment.condition_category}],
                "period": {
                    "start": appointment.scheduled_start_utc.isoformat(),
                    "end": appointment.scheduled_end_utc.isoformat(),
                },
            }
        },
    ]

    for note in notes:
        entries.append({
            "resource": {
                "resourceType": "DocumentReference",
                "id": note.id,
                "status": "current",
                "type": {"text": "US Telehealth SOAP Clinical Note"},
                "date": note.created_at.isoformat(),
                "description": f"S: {note.subjective} | O: {note.objective} | A: {note.assessment} | P: {note.plan}",
                "context": {"related": [{"display": f"{c.get('code')} - {c.get('description')}"} for c in (note.icd10_codes or [])]},
            }
        })

    # CRITICAL COMPLIANCE RULE: Strictly exclude AI_DRAFT or visible_to_patient=False prescriptions from FHIR export
    for rx in prescriptions:
        if not rx.visible_to_patient or rx.status == "ai_draft":
            continue
        entries.append({
            "resource": {
                "resourceType": "MedicationRequest",
                "id": rx.id,
                "status": "active",
                "intent": "order",
                "medicationCodeableConcept": {"text": f"{rx.medication_name} {rx.dosage}"},
                "dosageInstruction": [{"text": f"{rx.frequency} for {rx.duration_days} days. {rx.instructions_en}"}],
                "dispenseRequest": {"numberOfRepeatsAllowed": rx.refills, "quantity": {"value": rx.quantity}},
            }
        })

    for v in vitals:
        entries.append({
            "resource": {
                "resourceType": "Observation",
                "id": v.id,
                "status": "final",
                "code": {"text": "Post-Visit Telehealth Vitals"},
                "effectiveDateTime": v.created_at.isoformat(),
                "valueString": f"BP: {v.systolic_bp}/{v.diastolic_bp} mmHg, Temp: {v.temperature_f} F, Glucose: {v.blood_sugar_mg_dl} mg/dL, Pain: {v.pain_level_1_10}/10",
            }
        })

    return {
        "resourceType": "Bundle",
        "type": "collection",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "total": len(entries),
        "entry": entries,
    }