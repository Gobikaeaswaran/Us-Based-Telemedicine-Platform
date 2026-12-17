import uuid
import enum
from datetime import date, datetime
from sqlalchemy import (
    Column, String, Boolean, Integer, Float, Text, ForeignKey,
    DateTime, Date, Enum, JSON
)
from sqlalchemy.orm import relationship
from app.database.session import Base


def generate_uuid():
    return str(uuid.uuid4())


class UserRole(str, enum.Enum):
    PATIENT = "patient"
    DOCTOR = "doctor"
    NURSE = "nurse"
    PHARMACIST = "pharmacist"
    LAB_SCIENTIST = "lab_scientist"
    AUDITOR = "auditor"
    ADMIN = "admin"
    SUPPORT = "support"


class Gender(str, enum.Enum):
    MALE = "male"
    FEMALE = "female"
    OTHER = "other"


class DoctorVerificationStatus(str, enum.Enum):
    PENDING = "pending"
    VERIFIED = "verified"
    REJECTED = "rejected"
    SUSPENDED = "suspended"


class AppointmentStatus(str, enum.Enum):
    PENDING_PAYMENT = "pending_payment"
    CONFIRMED = "confirmed"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    CANCELLED = "cancelled"
    RESCHEDULED = "rescheduled"


class PaymentStatus(str, enum.Enum):
    CREATED = "created"
    AUTHORIZED = "authorized"
    CAPTURED = "captured"
    FAILED = "failed"
    REFUNDED = "refunded"


class ConsultationMode(str, enum.Enum):
    VIDEO = "video"
    AUDIO = "audio"
    CHAT = "chat"
    IN_PERSON = "in_person"


class NotificationChannel(str, enum.Enum):
    IN_APP = "in_app"
    EMAIL = "email"
    SMS = "sms"


class NotificationStatus(str, enum.Enum):
    PENDING = "pending"
    SENT = "sent"
    FAILED = "failed"
    READ = "read"


class AutomationJobStatus(str, enum.Enum):
    SCHEDULED = "scheduled"
    RUNNING = "running"
    COMPLETED = "completed"
    CANCELLED = "cancelled"
    FAILED = "failed"


class InsuranceVerificationStatus(str, enum.Enum):
    PENDING = "pending"
    VERIFIED = "verified"
    REJECTED = "rejected"


class TriageAcuity(str, enum.Enum):
    NORMAL = "normal"
    URGENT = "urgent"
    CRITICAL = "critical"


class PharmacyValidationStatus(str, enum.Enum):
    NEEDS_VERIFICATION = "needs_verification"
    VALIDATED_APPROVED = "validated_approved"
    REJECTED = "rejected"


class DiagnosticCategory(str, enum.Enum):
    BLOOD_TEST = "blood_test"
    RADIOLOGY = "radiology"
    PATHOLOGY = "pathology"


class BillingRecordStatus(str, enum.Enum):
    PAID = "paid"
    UNPAID = "unpaid"


class User(Base):
    __tablename__ = "users"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    email = Column(String(255), unique=True, index=True, nullable=False)
    phone_number = Column(String(20), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(120), nullable=False)
    role = Column(Enum(UserRole), default=UserRole.PATIENT, nullable=False)
    mrn = Column(String(32), unique=True, nullable=True)
    designation = Column(String(120), nullable=True)
    assigned_station = Column(String(120), nullable=True)
    timezone = Column(String(10), default="ET", nullable=False)
    mfa_enabled = Column(Boolean, default=False, nullable=False)
    mfa_secret = Column(String(64), nullable=True)
    last_active_at = Column(DateTime, default=datetime.utcnow, nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)
    is_verified = Column(Boolean, default=False, nullable=False)
    email_verification_token = Column(String(128), unique=True, index=True, nullable=True)
    email_verification_code = Column(String(12), nullable=True)
    email_verification_expires_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    patient_profile = relationship("Patient", back_populates="user", uselist=False, cascade="all, delete-orphan")
    doctor_profile = relationship("Doctor", back_populates="user", uselist=False, cascade="all, delete-orphan")


class Patient(Base):
    __tablename__ = "patients"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    legal_name = Column(String(150), nullable=True)
    date_of_birth = Column(Date, nullable=True)
    gender = Column(Enum(Gender), nullable=True)
    sex_at_birth = Column(String(30), nullable=True)
    height_cm = Column(Float, nullable=True)
    weight_kg = Column(Float, nullable=True)
    blood_group = Column(String(10), nullable=True)

    # US Address & Timezone
    street_address = Column(String(255), nullable=True)
    city = Column(String(120), nullable=True)
    state = Column(String(2), nullable=True)
    zip_code = Column(String(10), nullable=True)
    timezone = Column(String(10), default="ET", nullable=False)

    # Emergency Contact
    emergency_contact_name = Column(String(120), nullable=True)
    emergency_contact_phone = Column(String(20), nullable=True)
    emergency_contact_relationship = Column(String(60), nullable=True)

    # Clinical Intake History
    allergies = Column(Text, nullable=True)
    chronic_conditions = Column(Text, nullable=True)
    current_medications = Column(Text, nullable=True)
    past_surgeries = Column(Text, nullable=True)
    family_history = Column(Text, nullable=True)

    # Preferred US Pharmacy
    preferred_pharmacy_name = Column(String(180), nullable=True)
    preferred_pharmacy_address = Column(String(255), nullable=True)
    preferred_pharmacy_phone = Column(String(25), nullable=True)
    preferred_pharmacy_ncpdp = Column(String(30), nullable=True)

    # Minor / Guardian Consent
    is_minor = Column(Boolean, default=False, nullable=False)
    guardian_name = Column(String(150), nullable=True)
    guardian_relationship = Column(String(60), nullable=True)
    guardian_consent_signed = Column(Boolean, default=False, nullable=False)

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    user = relationship("User", back_populates="patient_profile")
    appointments = relationship("Appointment", back_populates="patient")
    medical_records = relationship("MedicalRecord", back_populates="patient")
    prescriptions = relationship("Prescription", back_populates="patient")


class Speciality(Base):
    __tablename__ = "specialities"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    name = Column(String(100), unique=True, index=True, nullable=False)
    code = Column(String(50), unique=True, nullable=False)
    description = Column(Text, nullable=True)
    icon_name = Column(String(50), default="Stethoscope", nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)

    doctors = relationship("Doctor", back_populates="speciality")


class Doctor(Base):
    __tablename__ = "doctors"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    speciality_id = Column(String(36), ForeignKey("specialities.id"), nullable=True)
    date_of_birth = Column(Date, nullable=True)
    gender = Column(Enum(Gender), nullable=True)
    passed_out_year = Column(Integer, nullable=True)

    # US Licensing & Credentials
    npi_number = Column(String(20), index=True, nullable=True)
    medical_license_number = Column(String(100), unique=True, index=True, nullable=False)
    primary_licensing_board = Column(String(150), nullable=False)
    states_licensed = Column(JSON, default=list, nullable=False)  # ["CA", "NY", "TX"]
    state_licenses = Column(JSON, default=list, nullable=False)   # [{state, license_number, expiry_date}]
    license_expiry = Column(Date, nullable=True)
    board_certification = Column(String(200), nullable=True)
    dea_number = Column(String(50), nullable=True)
    malpractice_insurance_doc = Column(String(255), nullable=True)
    government_id_doc = Column(String(255), nullable=True)

    qualifications = Column(String(255), nullable=False)
    years_of_experience = Column(Integer, default=0, nullable=False)
    consultation_fee = Column(Float, default=95.0, nullable=False)
    bio = Column(Text, nullable=True)
    verification_status = Column(Enum(DoctorVerificationStatus), default=DoctorVerificationStatus.PENDING, nullable=False)
    verification_notes = Column(Text, nullable=True)
    rating = Column(Float, default=5.0, nullable=False)
    languages_spoken = Column(String(255), default="English, Spanish", nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    user = relationship("User", back_populates="doctor_profile")
    speciality = relationship("Speciality", back_populates="doctors")
    availabilities = relationship("DoctorAvailability", back_populates="doctor", cascade="all, delete-orphan")
    appointments = relationship("Appointment", back_populates="doctor")
    prescriptions = relationship("Prescription", back_populates="doctor")


class DoctorAvailability(Base):
    __tablename__ = "doctor_availability"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    doctor_id = Column(String(36), ForeignKey("doctors.id", ondelete="CASCADE"), nullable=False)
    day_of_week = Column(Integer, nullable=False)  # 0=Mon, 6=Sun
    start_time = Column(String(10), nullable=False)  # "09:00"
    end_time = Column(String(10), nullable=False)    # "17:00"
    slot_duration_minutes = Column(Integer, default=30, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)

    doctor = relationship("Doctor", back_populates="availabilities")


class Appointment(Base):
    __tablename__ = "appointments"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    patient_id = Column(String(36), ForeignKey("patients.id"), nullable=False)
    doctor_id = Column(String(36), ForeignKey("doctors.id"), nullable=False)
    appointment_date = Column(String(10), nullable=False)  # "YYYY-MM-DD"
    start_time = Column(String(10), nullable=False)        # "09:30"
    end_time = Column(String(10), nullable=False)          # "10:00"
    status = Column(Enum(AppointmentStatus), default=AppointmentStatus.PENDING_PAYMENT, nullable=False)
    consultation_mode = Column(Enum(ConsultationMode), default=ConsultationMode.VIDEO, nullable=False)
    patient_state = Column(String(2), nullable=True)       # Physical state during visit (e.g. "CA")
    patient_timezone = Column(String(10), default="ET", nullable=False)
    location_confirmed_at_call = Column(Boolean, default=False, nullable=False)
    call_confirmed_state = Column(String(2), nullable=True)
    call_location_confirmed_at = Column(DateTime, nullable=True)
    copay_amount_usd = Column(Float, nullable=True)
    patient_notes = Column(Text, nullable=True)
    ai_intake_summary = Column(Text, nullable=True)
    reschedule_count = Column(Integer, default=0, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    patient = relationship("Patient", back_populates="appointments")
    doctor = relationship("Doctor", back_populates="appointments")
    consultation = relationship("Consultation", back_populates="appointment", uselist=False, cascade="all, delete-orphan")
    payments = relationship("Payment", back_populates="appointment")


class Consultation(Base):
    __tablename__ = "consultations"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    appointment_id = Column(String(36), ForeignKey("appointments.id"), unique=True, nullable=False)
    room_id = Column(String(120), unique=True, nullable=False)
    video_provider = Column(String(40), default="webrtc_baa_ready", nullable=False)
    waiting_room_status = Column(String(30), default="not_joined", nullable=False)
    admitted_at = Column(DateTime, nullable=True)
    admitted_by_doctor_id = Column(String(36), nullable=True)
    recording_enabled = Column(Boolean, default=False, nullable=False)
    connection_check_passed = Column(Boolean, default=False, nullable=False)
    fallback_phone_used = Column(Boolean, default=False, nullable=False)
    fallback_phone_number = Column(String(25), nullable=True)

    started_at = Column(DateTime, nullable=True)
    ended_at = Column(DateTime, nullable=True)
    doctor_clinical_notes = Column(Text, nullable=True)

    # Structured SOAP Notes & Clinical Disposition (Signed & Locked)
    soap_subjective = Column(Text, nullable=True)
    soap_objective = Column(Text, nullable=True)
    soap_assessment = Column(Text, nullable=True)
    soap_plan = Column(Text, nullable=True)
    clinical_disposition = Column(String(40), default="completed", nullable=True)
    referral_instructions = Column(Text, nullable=True)
    icd10_codes = Column(JSON, default=list, nullable=False)
    cpt_codes = Column(JSON, default=list, nullable=False)
    is_locked = Column(Boolean, default=False, nullable=False)
    signed_at = Column(DateTime, nullable=True)
    signed_by_doctor_id = Column(String(36), nullable=True)

    patient_consent_given = Column(Boolean, default=True, nullable=False)
    consent_timestamp = Column(DateTime, default=datetime.utcnow, nullable=False)

    appointment = relationship("Appointment", back_populates="consultation")
    prescriptions = relationship("Prescription", back_populates="consultation")


class Prescription(Base):
    __tablename__ = "prescriptions"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    rx_code = Column(String(32), unique=True, index=True, nullable=True)
    consultation_id = Column(String(36), ForeignKey("consultations.id"), nullable=True)
    doctor_id = Column(String(36), ForeignKey("doctors.id"), nullable=False)
    patient_id = Column(String(36), ForeignKey("patients.id"), nullable=False)
    diagnosis = Column(String(255), nullable=False)
    medications = Column(JSON, nullable=False)
    advice_and_diet = Column(Text, nullable=True)
    follow_up_date = Column(String(10), nullable=True)
    pharmacy_name = Column(String(180), nullable=True)
    pharmacy_address = Column(String(255), nullable=True)
    pharmacy_ncpdp = Column(String(30), nullable=True)
    erx_provider = Column(String(50), default="mock_erx", nullable=False)
    erx_transmission_id = Column(String(120), nullable=True)
    erx_status = Column(String(40), default="transmitted", nullable=False)
    validation_status = Column(
        Enum(PharmacyValidationStatus),
        default=PharmacyValidationStatus.NEEDS_VERIFICATION,
        nullable=False,
    )
    validated_by_user_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    validated_at = Column(DateTime, nullable=True)
    medication_fee = Column(Float, default=0.0, nullable=False)
    payment_status = Column(Enum(BillingRecordStatus), default=BillingRecordStatus.UNPAID, nullable=False)
    is_controlled = Column(Boolean, default=False, nullable=False)
    refills = Column(Integer, default=0, nullable=False)
    pdf_url = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    consultation = relationship("Consultation", back_populates="prescriptions")
    doctor = relationship("Doctor", back_populates="prescriptions")
    patient = relationship("Patient", back_populates="prescriptions")


class TriageEntry(Base):
    __tablename__ = "triage_entries"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    patient_id = Column(String(36), ForeignKey("patients.id", ondelete="SET NULL"), nullable=True, index=True)
    patient_name = Column(String(150), nullable=False)
    mrn = Column(String(32), index=True, nullable=False)
    acuity = Column(Enum(TriageAcuity), default=TriageAcuity.NORMAL, nullable=False)
    chief_complaint = Column(Text, nullable=False)
    blood_pressure = Column(String(20), nullable=True)
    heart_rate = Column(Integer, nullable=True)
    spo2 = Column(Integer, nullable=True)
    status = Column(String(50), default="Checked In · Triage Ready", nullable=False)
    assigned_nurse_user_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    patient = relationship("Patient")


class LabReport(Base):
    __tablename__ = "lab_reports"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    patient_id = Column(String(36), ForeignKey("patients.id", ondelete="SET NULL"), nullable=True, index=True)
    patient_name = Column(String(150), nullable=False)
    mrn = Column(String(32), index=True, nullable=False)
    uploaded_by_user_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    report_title = Column(String(200), nullable=False)
    category = Column(Enum(DiagnosticCategory), default=DiagnosticCategory.BLOOD_TEST, nullable=False)
    file_path = Column(String(255), nullable=True)
    original_filename = Column(String(255), nullable=True)
    fee_amount = Column(Float, default=45.0, nullable=False)
    waiver_applied = Column(Boolean, default=False, nullable=False)
    payment_status = Column(Enum(BillingRecordStatus), default=BillingRecordStatus.UNPAID, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    patient = relationship("Patient")


class ComplianceAuditLog(Base):
    __tablename__ = "compliance_audit_logs"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    actor_user_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    actor_role = Column(String(40), nullable=False)
    action_type = Column(String(120), nullable=False)
    target_mrn = Column(String(32), nullable=True)
    details = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


class Payment(Base):
    __tablename__ = "payments"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    appointment_id = Column(String(36), ForeignKey("appointments.id"), nullable=True)
    patient_id = Column(String(36), ForeignKey("patients.id", ondelete="SET NULL"), nullable=True)
    amount = Column(Float, nullable=False)
    currency = Column(String(10), default="USD", nullable=False)
    payment_gateway = Column(String(50), default="stripe", nullable=False)
    payment_type = Column(String(30), default="visit", nullable=False)  # visit | subscription | copay
    card_brand = Column(String(30), nullable=True)
    is_hsa_fsa = Column(Boolean, default=False, nullable=False)
    gateway_order_id = Column(String(100), unique=True, nullable=False)
    gateway_payment_id = Column(String(100), nullable=True)
    gateway_signature = Column(String(255), nullable=True)
    refunded_amount = Column(Float, default=0.0, nullable=False)
    refunded_at = Column(DateTime, nullable=True)
    refund_reason = Column(String(255), nullable=True)
    superbill_number = Column(String(60), nullable=True)
    status = Column(Enum(PaymentStatus), default=PaymentStatus.CREATED, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    appointment = relationship("Appointment", back_populates="payments")


class MedicalRecord(Base):
    __tablename__ = "medical_records"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    patient_id = Column(String(36), ForeignKey("patients.id"), nullable=False)
    title = Column(String(200), nullable=False)
    record_type = Column(String(50), nullable=False)
    hospital_name = Column(String(200), nullable=True)
    doctor_name = Column(String(150), nullable=True)
    report_date = Column(String(20), nullable=True)
    notes = Column(Text, nullable=True)
    file_path = Column(String(255), nullable=False)
    original_filename = Column(String(255), nullable=True)
    file_size_bytes = Column(Integer, default=0, nullable=False)
    mime_type = Column(String(100), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=True)

    patient = relationship("Patient", back_populates="medical_records")


class PatientInsuranceCard(Base):
    __tablename__ = "patient_insurance_cards"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    patient_id = Column(String(36), ForeignKey("patients.id", ondelete="CASCADE"), unique=True, index=True, nullable=False)
    scheme_name = Column(String(100), default="Blue Cross Blue Shield (PPO)", nullable=False)
    plan_type = Column(String(30), default="PPO", nullable=False)
    cardholder_name = Column(String(150), nullable=False)
    card_number_masked = Column(String(60), nullable=False)
    card_number_hash = Column(String(128), nullable=False)
    family_card_number_masked = Column(String(60), nullable=True)  # Group Number
    group_number = Column(String(60), nullable=True)
    expiry_date = Column(String(20), nullable=True)
    eligibility_status = Column(String(30), default="not_checked", nullable=False)
    eligibility_checked_at = Column(DateTime, nullable=True)
    eligibility_details_json = Column(JSON, nullable=True)
    file_path = Column(String(255), nullable=False)
    original_filename = Column(String(255), nullable=True)
    file_size_bytes = Column(Integer, default=0, nullable=False)
    mime_type = Column(String(100), nullable=False)
    verification_status = Column(
        Enum(InsuranceVerificationStatus),
        default=InsuranceVerificationStatus.PENDING,
        nullable=False,
    )
    rejection_reason = Column(Text, nullable=True)
    verified_by_user_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    verified_at = Column(DateTime, nullable=True)
    verification_history = Column(JSON, default=list, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    patient = relationship("Patient")


class ConsentRecord(Base):
    __tablename__ = "consent_records"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    patient_id = Column(String(36), ForeignKey("patients.id", ondelete="CASCADE"), index=True, nullable=True)
    consent_type = Column(String(80), nullable=False)  # telehealth_informed_consent | hipaa_npp_acknowledgement | minor_guardian_consent
    version = Column(String(30), default="v1.0-US", nullable=False)
    accepted = Column(Boolean, default=True, nullable=False)
    accepted_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    ip_address = Column(String(64), nullable=True)
    user_agent = Column(String(255), nullable=True)
    guardian_name = Column(String(150), nullable=True)
    guardian_relationship = Column(String(60), nullable=True)


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), nullable=True)
    user_role = Column(String(30), nullable=True)
    action = Column(String(100), nullable=False)
    entity_type = Column(String(50), nullable=False)
    entity_id = Column(String(100), nullable=False)
    ip_address = Column(String(64), nullable=True)
    user_agent = Column(String(255), nullable=True)
    details = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


class BreachIncident(Base):
    __tablename__ = "breach_incidents"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    title = Column(String(200), nullable=False)
    severity = Column(String(30), default="medium", nullable=False)  # low | medium | high | critical
    discovered_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    affected_records_count = Column(Integer, default=0, nullable=False)
    description = Column(Text, nullable=False)
    containment_actions = Column(Text, nullable=True)
    hhs_ocr_notified = Column(Boolean, default=False, nullable=False)
    individuals_notified = Column(Boolean, default=False, nullable=False)
    status = Column(String(30), default="investigating", nullable=False)  # investigating | contained | reported | closed
    reported_by_user_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)


class PlatformSetting(Base):
    __tablename__ = "platform_settings"

    key = Column(String(100), primary_key=True)
    value_json = Column(JSON, nullable=False)
    updated_by_user_id = Column(String(36), nullable=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)


class SecureMessage(Base):
    __tablename__ = "secure_messages"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    appointment_id = Column(String(36), ForeignKey("appointments.id", ondelete="CASCADE"), index=True, nullable=True)
    sender_user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    recipient_user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    body = Column(Text, nullable=False)
    read_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


class SubscriptionPlan(Base):
    __tablename__ = "subscription_plans"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    code = Column(String(50), unique=True, nullable=False)
    name = Column(String(120), nullable=False)
    monthly_price_usd = Column(Float, nullable=False)
    included_visits_per_month = Column(Integer, default=2, nullable=False)
    description = Column(Text, nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)


class PatientSubscription(Base):
    __tablename__ = "patient_subscriptions"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    patient_id = Column(String(36), ForeignKey("patients.id", ondelete="CASCADE"), index=True, nullable=False)
    plan_id = Column(String(36), ForeignKey("subscription_plans.id"), nullable=False)
    stripe_subscription_id = Column(String(120), nullable=True)
    status = Column(String(30), default="active", nullable=False)
    started_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    current_period_end = Column(DateTime, nullable=True)


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    recipient_role = Column(String(20), nullable=True, index=True)
    appointment_id = Column(String(36), ForeignKey("appointments.id", ondelete="SET NULL"), nullable=True, index=True)
    notification_type = Column(String(60), nullable=False)
    reminder_stage = Column(String(60), nullable=True, index=True)
    idempotency_key = Column(String(180), unique=True, index=True, nullable=True)
    channel = Column(Enum(NotificationChannel), default=NotificationChannel.IN_APP, nullable=False)
    title = Column(String(200), nullable=False)
    body = Column(Text, nullable=False)
    action_url = Column(String(255), nullable=True)
    metadata_json = Column(JSON, nullable=True)
    status = Column(Enum(NotificationStatus), default=NotificationStatus.SENT, nullable=False)
    provider_name = Column(String(50), nullable=True)
    provider_message_id = Column(String(150), nullable=True)
    attempt_count = Column(Integer, default=0, nullable=False)
    next_retry_at = Column(DateTime, nullable=True)
    error_message = Column(Text, nullable=True)
    sent_at = Column(DateTime, nullable=True)
    failed_at = Column(DateTime, nullable=True)
    read_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


class NotificationPreference(Base):
    __tablename__ = "notification_preferences"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    in_app_enabled = Column(Boolean, default=True, nullable=False)
    email_enabled = Column(Boolean, default=True, nullable=False)
    sms_enabled = Column(Boolean, default=True, nullable=False)
    reminder_lead_minutes = Column(Integer, default=60, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)


class AutomationJob(Base):
    __tablename__ = "automation_jobs"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    job_type = Column(String(60), index=True, nullable=False)
    entity_type = Column(String(50), index=True, nullable=False)
    entity_id = Column(String(36), index=True, nullable=False)
    idempotency_key = Column(String(150), unique=True, index=True, nullable=False)
    payload_json = Column(JSON, nullable=True)
    run_at = Column(DateTime, index=True, nullable=False)
    status = Column(Enum(AutomationJobStatus), default=AutomationJobStatus.SCHEDULED, index=True, nullable=False)
    attempts = Column(Integer, default=0, nullable=False)
    last_error = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    completed_at = Column(DateTime, nullable=True)


class AIConversation(Base):
    __tablename__ = "ai_conversations"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    role_context = Column(String(30), default="patient", nullable=False)
    title = Column(String(200), default="Health Assistant Chat", nullable=False)
    status = Column(String(30), default="active", nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    messages = relationship("AIMessage", back_populates="conversation", cascade="all, delete-orphan", order_by="AIMessage.created_at")


class AIMessage(Base):
    __tablename__ = "ai_messages"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    conversation_id = Column(String(36), ForeignKey("ai_conversations.id", ondelete="CASCADE"), index=True, nullable=False)
    sender = Column(String(20), nullable=False)  # user | assistant | tool
    content = Column(Text, nullable=False)
    tool_calls_json = Column(JSON, nullable=True)
    has_red_flags = Column(Boolean, default=False, nullable=False)
    recommended_speciality_code = Column(String(50), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    conversation = relationship("AIConversation", back_populates="messages")