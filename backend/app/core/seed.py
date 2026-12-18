from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
from pathlib import Path
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.audit import record_audit_event
from app.core.config import settings
from app.core.security import hash_password
from app.models.clinical import Appointment, DoctorAvailabilitySlot, PatientVitalLog, PaymentTransaction
from app.models.user import DoctorProfile, DoctorStateLicense, PatientProfile, User
from app.services.fhir_video_service import build_video_room_url

SAMPLE_PDF_BYTES = b"%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\ntrailer << /Root 1 0 R >>\n%%EOF\n"


def _ensure_sample_file(category: str, filename: str) -> str:
    target = settings.UPLOAD_ROOT / category / filename
    target.parent.mkdir(parents=True, exist_ok=True)
    if not target.exists():
        target.write_bytes(SAMPLE_PDF_BYTES)
    return f"{category}/{filename}"


def seed_demo_data(db: Session) -> dict:
    existing_admin = db.execute(select(User).where(User.email == "admin@ustelemed.com")).scalar_one_or_none()
    if existing_admin:
        return {"seeded": False, "message": "Demo data already present."}

    # 1. Admin Account (TOTP MFA Enabled)
    admin = User(
        email="admin@ustelemed.com",
        password_hash=hash_password("Admin@123"),
        role="admin",
        full_name="Claire Vance, MHA",
        phone_us="+1-202-555-0100",
        mfa_secret="JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP",
        mfa_enabled=True,
    )
    db.add(admin)

    # 2. Verified Multi-State Doctor #1 (CA, TX, NY, FL, WA)
    doc1_u = User(
        email="dr.brooks@ustelemed.com",
        password_hash=hash_password("Doctor@123"),
        role="doctor",
        full_name="Dr. Hannah Brooks, MD",
        phone_us="+1-415-555-0142",
        mfa_secret="KRSXG5CTMVRXEZLUKRSXG5CTMVRXEZLU",
        mfa_enabled=True,
    )
    db.add(doc1_u)
    db.flush()

    doc1 = DoctorProfile(
        user_id=doc1_u.id,
        npi_number="1987654321",
        specialty="Family Medicine & Urgent Care",
        bio="Board-certified US Family Physician specializing in rapid everyday care, bilingual Spanish consultations, and evidence-based preventive telehealth.",
        languages_spoken=["English", "Spanish"],
        timezone="America/Los_Angeles",
        live_video_fee_usd=Decimal("69.00"),
        async_express_fee_usd=Decimal("29.00"),
        kyc_status="approved",
    )
    db.add(doc1)
    db.flush()

    for st, lic_no in [("CA", "CA-A148920"), ("TX", "TX-T992310"), ("NY", "NY-318402"), ("FL", "FL-ME152901"), ("WA", "WA-MD609184")]:
        db.add(
            DoctorStateLicense(
                doctor_id=doc1.id,
                state_code=st,
                license_number=lic_no,
                expiration_date=date(2028, 12, 31),
                certificate_file_path=_ensure_sample_file("licenses", f"brooks_{st}.pdf"),
                certificate_original_name=f"MedicalBoard_{st}_{lic_no}.pdf",
                certificate_mime_type="application/pdf",
                verification_status="approved",
                reviewed_by_admin_id=admin.id,
                reviewed_at=datetime.now(timezone.utc),
            )
        )

    # 3. Verified Multi-State Doctor #2 (NY, NJ, IL, TX, CA, DC)
    doc2_u = User(
        email="dr.patel@ustelemed.com",
        password_hash=hash_password("Doctor@123"),
        role="doctor",
        full_name="Dr. Dev Patel, DO",
        phone_us="+1-212-555-0188",
        mfa_secret="MFRGGZDFMZTWQ2LKMFRGGZDFMZTWQ2LK",
        mfa_enabled=True,
    )
    db.add(doc2_u)
    db.flush()

    doc2 = DoctorProfile(
        user_id=doc2_u.id,
        npi_number="1234567890",
        specialty="Internal Medicine & Dermatology",
        bio="Internal Medicine & Outpatient Dermatology specialist focused on skin rashes, allergies, sinus infections, and chronic non-controlled refills.",
        languages_spoken=["English", "Spanish", "Mandarin", "Vietnamese"],
        timezone="America/New_York",
        live_video_fee_usd=Decimal("69.00"),
        async_express_fee_usd=Decimal("29.00"),
        kyc_status="approved",
    )
    db.add(doc2)
    db.flush()

    for st, lic_no in [("NY", "NY-298441"), ("CA", "CA-20A19221"), ("TX", "TX-P88412"), ("IL", "IL-036148201"), ("DC", "DC-MD049210")]:
        db.add(
            DoctorStateLicense(
                doctor_id=doc2.id,
                state_code=st,
                license_number=lic_no,
                expiration_date=date(2029, 6, 30),
                certificate_file_path=_ensure_sample_file("licenses", f"patel_{st}.pdf"),
                certificate_original_name=f"StateLicense_{st}_{lic_no}.pdf",
                certificate_mime_type="application/pdf",
                verification_status="approved",
                reviewed_by_admin_id=admin.id,
                reviewed_at=datetime.now(timezone.utc),
            )
        )

    # 4. Pending KYC Doctor #3 (For Admin Review Demo)
    doc3_u = User(
        email="dr.chen@ustelemed.com",
        password_hash=hash_password("Doctor@123"),
        role="doctor",
        full_name="Dr. Marcus Chen, MD",
        phone_us="+1-512-555-0177",
        mfa_secret="NBSWY3DPFQQHO33SNBSWY3DPFQQHO33S",
        mfa_enabled=True,
    )
    db.add(doc3_u)
    db.flush()

    doc3 = DoctorProfile(
        user_id=doc3_u.id,
        npi_number="1555666777",
        specialty="Urgent Care & Allergies",
        bio="Awaiting multi-state Board credential approval across Texas and Arizona.",
        languages_spoken=["English", "Mandarin", "Tagalog"],
        timezone="America/Chicago",
        live_video_fee_usd=Decimal("69.00"),
        async_express_fee_usd=Decimal("29.00"),
        kyc_status="pending",
    )
    db.add(doc3)
    db.flush()

    for st, lic_no in [("TX", "TX-PENDING-441"), ("AZ", "AZ-PENDING-998")]:
        db.add(
            DoctorStateLicense(
                doctor_id=doc3.id,
                state_code=st,
                license_number=lic_no,
                expiration_date=date(2028, 9, 30),
                certificate_file_path=_ensure_sample_file("licenses", f"chen_{st}.pdf"),
                certificate_original_name=f"BoardCertificate_{st}.pdf",
                certificate_mime_type="application/pdf",
                verification_status="pending",
            )
        )

    # Weekly Availability Slots for Verified Doctors
    for doc in (doc1, doc2):
        for dow in range(0, 7):
            db.add(
                DoctorAvailabilitySlot(
                    doctor_id=doc.id,
                    day_of_week=dow,
                    start_time_local="08:00",
                    end_time_local="19:00",
                    slot_duration_minutes=30,
                    timezone=doc.timezone,
                )
            )

    # 5. Patient #1 (Commercial Insurance — Spanish/English Bilingual, Penicillin Allergy)
    pat1_u = User(
        email="patient@ustelemed.com",
        password_hash=hash_password("Patient@123"),
        role="patient",
        full_name="Elena Martinez",
        phone_us="+1-512-555-0192",
        mfa_enabled=False,
    )
    db.add(pat1_u)
    db.flush()

    pat1 = PatientProfile(
        user_id=pat1_u.id,
        date_of_birth=date(1993, 4, 18),
        height_inches=64.0,
        weight_lbs=136.0,
        allergies="Penicillin",
        current_medications="Lisinopril 10mg daily",
        preferred_language="Spanish",
        home_state="TX",
        preferred_pharmacy_name="CVS Pharmacy #7182",
        preferred_pharmacy_address="2927 Guadalupe St, Austin, TX 78705",
        preferred_pharmacy_ncpdp_id="4519821",
        insurance_plan_type="commercial",
        insurance_provider="BlueCross BlueShield of Texas",
        insurance_member_id_masked="XXXX-XXXX-8421",
        insurance_group_number="GRP-TX-9021",
        insurance_copay_usd=Decimal("25.00"),
        insurance_card_path=_ensure_sample_file("insurance", "elena_bcbs_tx.pdf"),
        insurance_card_original_name="BCBS_TX_Card_Elena.pdf",
        insurance_verification_status="pending",
    )
    db.add(pat1)

    # 6. Patient #2 (Medicaid Plan — Legally Exempt from Self-Pay No-Show Fees)
    pat2_u = User(
        email="medicaid@ustelemed.com",
        password_hash=hash_password("Patient@123"),
        role="patient",
        full_name="Jordan Alvarez",
        phone_us="+1-415-555-0133",
        mfa_enabled=False,
    )
    db.add(pat2_u)
    db.flush()

    pat2 = PatientProfile(
        user_id=pat2_u.id,
        date_of_birth=date(1989, 11, 2),
        height_inches=70.0,
        weight_lbs=178.0,
        allergies="Sulfa",
        current_medications="None reported",
        preferred_language="English",
        home_state="CA",
        preferred_pharmacy_name="Walgreens #04112",
        preferred_pharmacy_address="498 Castro St, San Francisco, CA 94114",
        preferred_pharmacy_ncpdp_id="0548291",
        insurance_plan_type="medicaid",
        insurance_provider="Medi-Cal Managed Care",
        insurance_member_id_masked="XXXX-XXXX-3109",
        insurance_copay_usd=Decimal("0.00"),
        insurance_card_path=_ensure_sample_file("insurance", "jordan_medical_ca.pdf"),
        insurance_card_original_name="MediCal_Card_Jordan.pdf",
        insurance_verification_status="approved",
    )
    db.add(pat2)
    db.flush()

    # 7. Seed One Live Video Appointment starting right now (for immediate Waiting Room & Consultation Room demo!)
    now = datetime.now(timezone.utc)
    appt = Appointment(
        patient_id=pat1.id,
        doctor_id=doc1.id,
        visit_type="live_video",
        status="scheduled",
        patient_physical_state="TX",
        patient_timezone="America/Chicago",
        scheduled_start_utc=now,
        scheduled_end_utc=now + timedelta(minutes=30),
        condition_category="Urinary Tract Infection (UTI)",
        chief_complaint="Burning sensation during urination for 2 days, mild lower discomfort, no fever.",
        preferred_language="Spanish",
        ai_previsit_brief_en=(
            "PRE-VISIT ENGLISH CLINICAL BRIEF (Spanish Patient)\n"
            "• Category: Urinary Tract Infection (UTI)\n"
            "• Reported Symptoms: Dysuria x48h, mild suprapubic pressure, afebrile, no flank pain.\n"
            "• Allergies: Penicillin | Active Meds: Lisinopril 10mg | Red-Flag 911/988 Screen: Negative"
        ),
        payment_method="stripe_card",
        payment_status="paid",
        amount_paid_usd=Decimal("69.00"),
    )
    db.add(appt)
    db.flush()
    appt.video_room_url = build_video_room_url(appt.id)

    db.add(
        PaymentTransaction(
            appointment_id=appt.id,
            patient_id=pat1.id,
            doctor_id=doc1.id,
            payment_method="stripe_card",
            gross_amount_usd=Decimal("69.00"),
            platform_commission_usd=Decimal("10.35"),
            doctor_payout_usd=Decimal("58.65"),
            status="paid",
            stripe_payment_intent_id="pi_us_demo_seed01",
            insurance_claim_eligible=True,
        )
    )

    db.add(
        PatientVitalLog(
            patient_id=pat1.id,
            appointment_id=appt.id,
            systolic_bp=122,
            diastolic_bp=78,
            temperature_f=98.6,
            blood_sugar_mg_dl=96,
            pain_level_1_10=3,
            symptoms_note="Mild discomfort, hydrating well.",
            day3_checkin_prompt="Day-3 Recovery Check-In: How are your symptoms responding since your visit?",
            day3_ai_assessment="RECOVERY ON TRACK: Vitals are within expected outpatient recovery range.",
            doctor_flagged=False,
        )
    )

    record_audit_event(
        db,
        action="SYSTEM_DEMO_SEEDED",
        resource_type="system",
        actor_role="system",
        details={"doctors": 3, "patients": 2, "appointments": 1},
        commit=False,
    )
    db.commit()
    return {"seeded": True, "message": "US Telemedicine local demo data seeded."}