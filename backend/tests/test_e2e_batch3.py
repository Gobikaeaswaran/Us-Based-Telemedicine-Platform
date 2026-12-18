from sqlalchemy import select
from fastapi.testclient import TestClient

from app.core.database import SessionLocal
from app.models.user import User
from app.main import app


def upgrade_demo_mfa_secrets():
    db = SessionLocal()
    try:
        users = db.execute(select(User).where(User.mfa_secret.is_not(None))).scalars().all()
        for u in users:
            if len(u.mfa_secret) == 16:
                u.mfa_secret = u.mfa_secret * 2
        db.commit()
    finally:
        db.close()


def run_all():
    upgrade_demo_mfa_secrets()

    with TestClient(app) as client:
        # 1. Health & 51 US Jurisdictions (50 States + DC)
        h = client.get("/health").json()
        meta = client.get("/api/v1/meta/constants").json()
        assert h["postgres"] is True and h["redis"] is True
        assert len(meta["us_states"]) == 51
        print("1. Health (Postgres 5434 + Redis 6381) + 51 US States/DC Metadata OK")

        # 2. Admin 2-Step TOTP MFA Login + KYC + Revenue + HIPAA Audit Chain
        r_adm = client.post("/api/v1/auth/login", json={"email": "admin@ustelemed.com", "password": "Admin@123"}).json()
        assert r_adm["mfa_required"] is True and "dev_totp_code" in r_adm
        adm_tok = client.post("/api/v1/auth/mfa/verify", json={
            "mfa_challenge_token": r_adm["mfa_challenge_token"],
            "code": r_adm["dev_totp_code"],
        }).json()["access_token"]
        adm_hdr = {"Authorization": f"Bearer {adm_tok}"}

        kyc = client.get("/api/v1/admin/doctors/kyc", headers=adm_hdr).json()
        rev = client.get("/api/v1/admin/revenue/summary", headers=adm_hdr).json()
        chain = client.get("/api/v1/admin/audit-logs/verify", headers=adm_hdr).json()
        assert len(kyc["doctors"]) >= 3 and chain["valid"] is True
        print(f"2. Admin MFA + KYC ({len(kyc['doctors'])} docs) + Revenue (${rev['gross_volume_usd']}) + Audit Chain Valid: {chain['valid']}")

        # 3. Doctor MFA + Dynamic '+ Add State License' (NV PDF Upload) + Admin Approval
        r_doc = client.post("/api/v1/auth/login", json={"email": "dr.brooks@ustelemed.com", "password": "Doctor@123"}).json()
        doc_tok = client.post("/api/v1/auth/mfa/verify", json={
            "mfa_challenge_token": r_doc["mfa_challenge_token"],
            "code": r_doc["dev_totp_code"],
        }).json()["access_token"]
        doc_hdr = {"Authorization": f"Bearer {doc_tok}"}

        up_lic = client.post(
            "/api/v1/doctors/me/licenses",
            headers=doc_hdr,
            data={"state_code": "NV", "license_number": "NV-MED-88210", "expiration_date": "2029-05-01"},
            files={"certificate_file": ("nv_board.pdf", b"%PDF-1.7\nNV Medical Board Cert\n%%EOF", "application/pdf")},
        )
        assert up_lic.status_code == 200 and up_lic.json()["license"]["state_code"] == "NV"
        lic_id = up_lic.json()["license"]["id"]

        app_res = client.put(f"/api/v1/admin/licenses/{lic_id}/review", headers=adm_hdr, json={"decision": "approved"})
        assert app_res.status_code == 200 and app_res.json()["verification_status"] == "approved"
        print("3. Doctor MFA + Per-State NV Certificate Upload + Admin Approval OK")

        # 4. 50-State Discovery (NV) + 911 Red-Flag Gate + Bilingual $29 Async Booking
        disc = client.get("/api/v1/doctors/discover?state=NV").json()
        assert disc["count"] >= 1
        doc_id = disc["doctors"][0]["id"]

        pat_tok = client.post("/api/v1/auth/login", json={"email": "patient@ustelemed.com", "password": "Patient@123"}).json()["access_token"]
        pat_hdr = {"Authorization": f"Bearer {pat_tok}"}

        rf_resp = client.post("/api/v1/appointments", headers=pat_hdr, json={
            "doctor_id": doc_id, "visit_type": "async_express", "patient_physical_state": "NV",
            "condition_category": "Cold & Flu", "chief_complaint": "Severe chest pain and cannot breathe",
            "preferred_language": "English", "payment_method": "stripe_card",
        })
        assert rf_resp.status_code == 422 and rf_resp.json()["detail"]["red_flag"]["emergency_number"] == "911"

        bk = client.post("/api/v1/appointments", headers=pat_hdr, json={
            "doctor_id": doc_id, "visit_type": "async_express", "patient_physical_state": "NV",
            "condition_category": "Skin Rashes & Dermatology",
            "chief_complaint": "Tengo sarpullido rojo con picazon en mi brazo",
            "preferred_language": "Spanish", "payment_method": "stripe_card",
        })
        assert bk.status_code == 201 and bk.json()["amount_paid_usd"] == 29.0
        appt_id = bk.json()["id"]
        print(f"4. 50-State Discovery (NV) + 911 Block + $29 Bilingual Async Booking OK ({appt_id[:8]})")

        # 5. AI SOAP Scribe + Hidden Doctor-Only Draft Rx -> Signed eRx PDF + HL7 FHIR R4
        soap = client.post(
            f"/api/v1/appointments/{appt_id}/soap-note/generate",
            headers=doc_hdr,
            json={"visit_notes_or_transcript": "Pruritic erythematous forearm rash x2 days"},
        ).json()
        assert len(soap["icd10_codes"]) >= 1

        draft = client.post(f"/api/v1/appointments/{appt_id}/prescriptions/draft", headers=doc_hdr).json()
        rx_id = draft["id"]
        assert draft["visible_to_patient"] is False

        pat_rxs_before = client.get(f"/api/v1/appointments/{appt_id}/prescriptions", headers=pat_hdr).json()
        assert len(pat_rxs_before) == 0

        signed = client.post(f"/api/v1/appointments/{appt_id}/prescriptions/{rx_id}/sign", headers=doc_hdr, json={
            "medication_name": "Triamcinolone Acetonide Cream", "dosage": "0.1%", "frequency": "Twice daily",
            "duration_days": 7, "quantity": 1, "refills": 0,
            "instructions_en": "Apply thin layer to affected skin twice daily.",
        }).json()
        assert signed["visible_to_patient"] is True and signed["erx_reference_id"].startswith("US-ERX-")

        pdf_res = client.get(f"/api/v1/appointments/{appt_id}/prescriptions/{rx_id}/pdf", headers=pat_hdr)
        fhir_res = client.get(f"/api/v1/appointments/{appt_id}/fhir-export", headers=pat_hdr).json()
        assert pdf_res.status_code == 200 and pdf_res.content.startswith(b"%PDF-")
        assert fhir_res["resourceType"] == "Bundle"
        print(f"5. AI Scribe + Hidden Draft Rx -> Signed eRx PDF ({len(pdf_res.content)}B) + FHIR R4 OK")

        # 6. Bilingual Lab Explainer + Day-3 Vitals Escalation Alert
        lab = client.post(
            "/api/v1/patients/me/labs",
            headers=pat_hdr,
            data={"title": "Quest Annual Panel"},
            files={"file": ("quest_lab.pdf", b"%PDF-1.7\nHbA1c: 6.8%\n%%EOF", "application/pdf")},
        ).json()
        vit = client.post("/api/v1/patients/me/vitals", headers=pat_hdr, json={
            "appointment_id": appt_id, "systolic_bp": 166, "diastolic_bp": 102,
            "temperature_f": 101.8, "pain_level_1_10": 5, "symptoms_note": "Feeling worse today",
        }).json()
        assert lab["ai_explanation_translated"] is not None and vit["doctor_flagged"] is True
        print("6. Bilingual Lab Explainer + Day-3 Vitals Escalation Alert OK")
        print("ALL 6 BATCH-3 END-TO-END CHECKS PASSED!")


if __name__ == "__main__":
    run_all()