from typing import Any, Dict, List
from app.models.all_models import Appointment, Doctor, Patient, Prescription


def patient_to_fhir(patient: Patient) -> Dict[str, Any]:
    full_name = patient.legal_name or (patient.user.full_name if patient.user else "Unknown Patient")
    parts = full_name.strip().split()
    family = parts[-1] if len(parts) > 1 else full_name
    given = parts[:-1] if len(parts) > 1 else [full_name]

    resource: Dict[str, Any] = {
        "resourceType": "Patient",
        "id": patient.id,
        "meta": {"profile": ["http://hl7.org/fhir/us/core/StructureDefinition/us-core-patient"]},
        "active": bool(patient.user.is_active) if patient.user else True,
        "name": [{"use": "official", "text": full_name, "family": family, "given": given}],
        "telecom": [],
        "gender": patient.gender.value if patient.gender else "unknown",
        "birthDate": patient.date_of_birth.isoformat() if patient.date_of_birth else None,
        "address": [
            {
                "use": "home",
                "line": [patient.street_address] if patient.street_address else [],
                "city": patient.city,
                "state": patient.state,
                "postalCode": patient.zip_code,
                "country": "US",
            }
        ],
    }
    if patient.user:
        resource["telecom"] = [
            {"system": "phone", "value": patient.user.phone_number, "use": "mobile"},
            {"system": "email", "value": patient.user.email, "use": "home"},
        ]
    if patient.emergency_contact_name:
        resource["contact"] = [
            {
                "relationship": [{"text": patient.emergency_contact_relationship or "Emergency"}],
                "name": {"text": patient.emergency_contact_name},
                "telecom": (
                    [{"system": "phone", "value": patient.emergency_contact_phone}]
                    if patient.emergency_contact_phone
                    else []
                ),
            }
        ]
    return resource


def practitioner_to_fhir(doctor: Doctor) -> Dict[str, Any]:
    full_name = doctor.user.full_name if doctor.user else "Verified Provider"
    identifiers: List[Dict[str, Any]] = []
    if doctor.npi_number:
        identifiers.append({"system": "http://hl7.org/fhir/sid/us-npi", "value": doctor.npi_number})
    if doctor.medical_license_number:
        identifiers.append({"system": "urn:telemedcare:state-license", "value": doctor.medical_license_number})

    qualifications = []
    for lic in doctor.state_licenses or []:
        qualifications.append(
            {
                "identifier": [{"value": lic.get("license_number")}],
                "code": {"text": f"State Medical License ({lic.get('state')})"},
                "period": {"end": lic.get("expiry_date")},
            }
        )

    return {
        "resourceType": "Practitioner",
        "id": doctor.id,
        "meta": {"profile": ["http://hl7.org/fhir/us/core/StructureDefinition/us-core-practitioner"]},
        "identifier": identifiers,
        "active": doctor.verification_status.value == "verified",
        "name": [{"use": "official", "text": full_name}],
        "qualification": qualifications or [{"code": {"text": doctor.qualifications}}],
        "extension": [
            {
                "url": "urn:telemedcare:states-licensed",
                "valueString": ",".join(doctor.states_licensed or []),
            },
            {
                "url": "urn:telemedcare:board-certification",
                "valueString": doctor.board_certification or "",
            },
        ],
    }


def appointment_to_fhir(apt: Appointment) -> Dict[str, Any]:
    status_map = {
        "pending_payment": "proposed",
        "confirmed": "booked",
        "in_progress": "arrived",
        "completed": "fulfilled",
        "cancelled": "cancelled",
        "rescheduled": "booked",
    }
    return {
        "resourceType": "Appointment",
        "id": apt.id,
        "status": status_map.get(apt.status.value if apt.status else "confirmed", "booked"),
        "serviceCategory": [{"text": "Telehealth"}],
        "appointmentType": {"text": apt.consultation_mode.value if apt.consultation_mode else "video"},
        "start": f"{apt.appointment_date}T{apt.start_time}:00",
        "end": f"{apt.appointment_date}T{apt.end_time}:00",
        "participant": [
            {"actor": {"reference": f"Patient/{apt.patient_id}"}, "status": "accepted"},
            {"actor": {"reference": f"Practitioner/{apt.doctor_id}"}, "status": "accepted"},
        ],
        "extension": [
            {"url": "urn:telemedcare:patient-state", "valueCode": apt.patient_state},
            {"url": "urn:telemedcare:patient-timezone", "valueCode": apt.patient_timezone},
            {"url": "urn:telemedcare:location-confirmed-at-call", "valueBoolean": bool(apt.location_confirmed_at_call)},
        ],
    }


def medication_request_to_fhir(rx: Prescription) -> Dict[str, Any]:
    meds = rx.medications or []
    first_med = meds[0] if meds else {}
    return {
        "resourceType": "MedicationRequest",
        "id": rx.id,
        "status": "active" if rx.erx_status in ("transmitted", "queued", "active") else "unknown",
        "intent": "order",
        "medicationCodeableConcept": {
            "text": f"{first_med.get('drug_name', 'Medication')} {first_med.get('strength', '')}".strip(),
        },
        "subject": {"reference": f"Patient/{rx.patient_id}"},
        "requester": {"reference": f"Practitioner/{rx.doctor_id}"},
        "authoredOn": rx.created_at.isoformat() if rx.created_at else None,
        "reasonCode": [{"text": rx.diagnosis}],
        "dosageInstruction": [
            {
                "text": f"{m.get('dosage', '')} ({m.get('duration', '')}) {m.get('instructions', '')}".strip()
            }
            for m in meds
        ],
        "dispenseRequest": {
            "numberOfRepeatsAllowed": rx.refills,
            "performer": {"display": rx.pharmacy_name or "Patient Preferred Pharmacy"},
        },
    }
