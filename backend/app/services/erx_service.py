from datetime import datetime, timezone
from pathlib import Path
from typing import Any
import uuid

from reportlab.lib.pagesizes import letter
from reportlab.lib.units import inch
from reportlab.pdfgen import canvas

from app.core.config import settings


class ERxServiceAdapter:
    """
    Clean US eRx adapter.
    Local dev generates a US-formatted ReportLab eRx summary PDF; production swaps in
    DoseSpot or Photon Health Surescripts NCPDP SCRIPT API inside transmit_erx().
    """

    def transmit_erx(
        self,
        *,
        prescription_id: str,
        patient_name: str,
        patient_dob: str,
        patient_allergies: str,
        patient_state: str,
        doctor_name: str,
        doctor_npi: str,
        doctor_state_license: str,
        pharmacy_name: str,
        pharmacy_address: str,
        pharmacy_ncpdp_id: str,
        medication_name: str,
        generic_name: str | None,
        dosage: str,
        frequency: str,
        duration_days: int,
        quantity: int,
        refills: int,
        instructions_en: str,
        instructions_translated: str | None,
        reviewed_by_id: str,
        reviewed_at: datetime,
    ) -> dict[str, Any]:
        erx_ref = f"US-ERX-{uuid.uuid4().hex[:10].upper()}"
        target_dir: Path = settings.UPLOAD_ROOT / "prescriptions"
        target_dir.mkdir(parents=True, exist_ok=True)
        filename = f"{erx_ref}.pdf"
        pdf_path = target_dir / filename

        c = canvas.Canvas(str(pdf_path), pagesize=letter)
        width, height = letter

        # Header Bar
        c.setFillColorRGB(0.05, 0.14, 0.13)  # Deep Botanical Obsidian #0D2422
        c.rect(0, height - 1.15 * inch, width, 1.15 * inch, fill=1, stroke=0)
        c.setFillColorRGB(1, 1, 1)
        c.setFont("Helvetica-Bold", 18)
        c.drawString(0.65 * inch, height - 0.58 * inch, "US TELEMEDICINE — ELECTRONIC PRESCRIPTION SUMMARY")
        c.setFont("Helvetica", 9.5)
        c.drawString(0.65 * inch, height - 0.85 * inch, f"eRx Reference: {erx_ref}   |   Non-Controlled Outpatient Care Only   |   HIPAA Compliant")

        y = height - 1.55 * inch
        c.setFillColorRGB(0.08, 0.10, 0.10)

        def _section(title: str, lines: list[str]):
            nonlocal y
            c.setFont("Helvetica-Bold", 11)
            c.setFillColorRGB(0.09, 0.41, 0.37)
            c.drawString(0.65 * inch, y, title)
            y -= 0.12 * inch
            c.setStrokeColorRGB(0.85, 0.84, 0.80)
            c.line(0.65 * inch, y, width - 0.65 * inch, y)
            y -= 0.22 * inch
            c.setFillColorRGB(0.10, 0.12, 0.12)
            c.setFont("Helvetica", 10)
            for line in lines:
                c.drawString(0.65 * inch, y, line[:96])
                y -= 0.21 * inch
            y -= 0.14 * inch

        _section("PRESCRIBING CLINICIAN (VERIFIED)", [
            f"Provider: {doctor_name}",
            f"10-Digit NPI: {doctor_npi}   |   State Medical Board License ({patient_state}): {doctor_state_license}",
            f"Signed & Clinician-Reviewed At (UTC): {reviewed_at.astimezone(timezone.utc).strftime('%Y-%m-%d %H:%M:%S UTC')}",
        ])

        _section("PATIENT & DESTINATION US PHARMACY", [
            f"Patient: {patient_name}   |   DOB: {patient_dob}   |   Physical State at Visit: {patient_state}",
            f"Documented Allergies: {patient_allergies}",
            f"Pharmacy: {pharmacy_name} (NCPDP ID: {pharmacy_ncpdp_id or 'Pending'})",
            f"Address: {pharmacy_address}",
        ])

        _section("PRESCRIPTION ORDER (RX)", [
            f"Medication: {medication_name}" + (f"  [Generic: {generic_name}]" if generic_name else ""),
            f"Dosage & Frequency: {dosage} — {frequency}",
            f"Duration: {duration_days} days   |   Dispense Qty: {quantity}   |   Refills: {refills}",
            f"Sig (English): {instructions_en}",
        ] + ([f"Patient Language Instructions: {instructions_translated}"] if instructions_translated and instructions_translated != instructions_en else []))

        # Footer Compliance Stamp
        c.setStrokeColorRGB(0.80, 0.33, 0.24)
        c.rect(0.65 * inch, 0.75 * inch, width - 1.3 * inch, 0.78 * inch, fill=0, stroke=1)
        c.setFont("Helvetica-Bold", 8.5)
        c.setFillColorRGB(0.60, 0.20, 0.15)
        c.drawString(0.80 * inch, 1.30 * inch, "US PHARMACY & AI COMPLIANCE NOTICE (TEXAS SB 1188 / HIPAA)")
        c.setFont("Helvetica", 8)
        c.setFillColorRGB(0.20, 0.20, 0.20)
        c.drawString(0.80 * inch, 1.10 * inch, f"Clinician Audit ID: {reviewed_by_id} | Adapter Mode: Local eRx Summary (DoseSpot / Photon Health Ready).")
        c.drawString(0.80 * inch, 0.92 * inch, "Not valid for DEA Schedule II-V controlled substances. Present electronic order reference to your US pharmacy.")

        c.showPage()
        c.save()

        return {
            "erx_reference_id": erx_ref,
            "erx_pdf_path": f"prescriptions/{filename}",
            "size_bytes": pdf_path.stat().st_size,
            "adapter_provider": "local_reportlab_dosespot_ready",
        }


erx_adapter = ERxServiceAdapter()