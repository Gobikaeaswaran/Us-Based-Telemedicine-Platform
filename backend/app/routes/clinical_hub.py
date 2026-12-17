import uuid
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.models.all_models import (
    ComplianceAuditLog,
    LabReport,
    Prescription,
    TriageEntry,
    User,
    UserRole,
)
from app.schemas import (
    ComplianceAuditResponse,
    LabReportCreateRequest,
    LabReportResponse,
    PharmacyValidateRequest,
    TriageCreateRequest,
    TriageResponse,
)

router = APIRouter(prefix="/clinical", tags=["Clinical Command Hub"])


def log_audit(db: Session, role: str, action: str, mrn: str = None, details: str = None):
    entry = ComplianceAuditLog(
        id=str(uuid.uuid4()),
        actor_role=role,
        action_type=action,
        target_mrn=mrn,
        details=details,
    )
    db.add(entry)


# 1. Nurse Triage & Check-In Kiosk Endpoints
@router.get("/triage", response_model=List[TriageResponse])
def list_triage_queue(db: Session = Depends(get_db)):
    return db.query(TriageEntry).order_by(TriageEntry.created_at.desc()).all()


@router.post("/triage/checkin", response_model=TriageResponse)
def create_triage_checkin(payload: TriageCreateRequest, db: Session = Depends(get_db)):
    mrn = payload.mrn or f"MRN-2026-{uuid.uuid4().hex[:4].upper()}"
    entry = TriageEntry(
        id=f"TRG-{uuid.uuid4().hex[:6].upper()}",
        patient_id=payload.patient_id,
        patient_name=payload.patient_name,
        mrn=mrn,
        acuity=payload.acuity,
        chief_complaint=payload.chief_complaint,
        blood_pressure=payload.blood_pressure,
        heart_rate=payload.heart_rate,
        spo2=payload.spo2,
        status="Checked In · Triage Ready",
    )
    db.add(entry)
    log_audit(db, "nurse", "PATIENT_CHECKIN_TRIAGE", mrn, f"Acuity: {payload.acuity} — {payload.chief_complaint}")
    db.commit()
    db.refresh(entry)
    return entry


@router.patch("/triage/{triage_id}/escalate", response_model=TriageResponse)
def escalate_triage_case(triage_id: str, db: Session = Depends(get_db)):
    entry = db.query(TriageEntry).filter(TriageEntry.id == triage_id).first()
    if not entry:
        raise HTTPException(status_code=404, detail="Triage case not found")
    entry.acuity = "CRITICAL"
    entry.status = "Escalated to Physician"
    log_audit(db, "nurse", "TRIAGE_ESCALATED_CRITICAL", entry.mrn, f"Case {triage_id} escalated")
    db.commit()
    db.refresh(entry)
    return entry


# 2. Pharmacist Validation Endpoint
@router.patch("/pharmacy/{rx_id}/validate")
def validate_prescription(rx_id: str, payload: PharmacyValidateRequest, db: Session = Depends(get_db)):
    rx = db.query(Prescription).filter(Prescription.id == rx_id).first()
    if not rx:
        raise HTTPException(status_code=404, detail="Prescription not found")
    rx.validation_status = payload.validation_status
    if payload.medication_fee is not None:
        rx.medication_fee = payload.medication_fee
    log_audit(db, "pharmacist", "RX_VALIDATED", None, f"Prescription {rx_id} -> {payload.validation_status}")
    db.commit()
    return {"id": rx.id, "validation_status": rx.validation_status}


# 3. Medical Laboratory Scientist Endpoints
@router.get("/labs", response_model=List[LabReportResponse])
def list_lab_reports(db: Session = Depends(get_db)):
    return db.query(LabReport).order_by(LabReport.created_at.desc()).all()


@router.post("/labs", response_model=LabReportResponse)
def upload_lab_report(payload: LabReportCreateRequest, db: Session = Depends(get_db)):
    fee = 0.0 if payload.waiver_applied else payload.fee_amount
    report = LabReport(
        id=f"LAB-{uuid.uuid4().hex[:6].upper()}",
        patient_id=payload.patient_id,
        patient_name=payload.patient_name,
        mrn=payload.mrn,
        report_title=payload.report_title,
        category=payload.category,
        fee_amount=fee,
        waiver_applied=payload.waiver_applied,
        payment_status="Paid" if fee == 0 else "Unpaid",
    )
    db.add(report)
    log_audit(db, "lab_scientist", "LAB_REPORT_UPLOADED", payload.mrn, f"{payload.report_title} (${fee:.2f})")
    db.commit()
    db.refresh(report)
    return report


@router.delete("/labs/{report_id}")
def delete_lab_report(report_id: str, db: Session = Depends(get_db)):
    report = db.query(LabReport).filter(LabReport.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Lab report not found")
    db.delete(report)
    db.commit()
    return {"deleted": report_id}


# 4. Compliance Auditor & Clinical Directory Endpoints
@router.get("/auditor/logs", response_model=List[ComplianceAuditResponse])
def list_audit_logs(db: Session = Depends(get_db)):
    return db.query(ComplianceAuditLog).order_by(ComplianceAuditLog.created_at.desc()).limit(250).all()


@router.get("/staff/directory")
def get_clinical_staff_directory(db: Session = Depends(get_db)):
    staff_roles = [UserRole.NURSE, UserRole.PHARMACIST, UserRole.LAB_SCIENTIST, UserRole.AUDITOR]
    staff = db.query(User).filter(User.role.in_(staff_roles)).all()
    return [
        {
            "id": u.id,
            "full_name": u.full_name,
            "role": u.role.value,
            "designation": u.designation or u.role.value.replace("_", " ").title(),
            "assigned_station": u.assigned_station or "Clinical Hub",
        }
        for u in staff
    ]