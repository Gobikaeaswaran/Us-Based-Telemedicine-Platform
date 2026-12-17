import re
from pydantic import BaseModel, EmailStr, Field, model_validator
from typing import Optional, List, Any, Dict, Literal
from datetime import date, datetime
from app.models.all_models import (
    UserRole, Gender, DoctorVerificationStatus, AppointmentStatus, PaymentStatus,
    ConsultationMode, NotificationChannel, NotificationStatus, InsuranceVerificationStatus
)
from app.security.us_constants import (
    US_STATE_CODES,
    US_TIMEZONES,
    is_valid_us_state,
    normalize_us_phone,
    validate_npi,
    validate_strong_password,
    validate_us_zip,
)


def normalize_phone_number(raw: Optional[str]) -> Optional[str]:
    return normalize_us_phone(raw)


# Token & MFA Schemas
class Token(BaseModel):
    access_token: Optional[str] = None
    token_type: str = "bearer"
    role: UserRole
    user_id: str
    full_name: str
    email: Optional[str] = None
    timezone: str = "ET"
    mfa_required: bool = False
    mfa_enabled: bool = False
    mfa_challenge_token: Optional[str] = None


class TokenPayload(BaseModel):
    sub: Optional[str] = None
    role: Optional[str] = None


class MFASetupResponse(BaseModel):
    secret: str
    otpauth_uri: str


class MFAVerifyRequest(BaseModel):
    code: str = Field(..., min_length=6, max_length=8)


class MFALoginVerifyRequest(BaseModel):
    mfa_challenge_token: str
    code: str = Field(..., min_length=6, max_length=8)


class StateLicenseItem(BaseModel):
    state: str = Field(..., min_length=2, max_length=2)
    license_number: str = Field(..., min_length=2, max_length=60)
    expiry_date: date

    @model_validator(mode="after")
    def validate_state(self):
        st = self.state.strip().upper()
        if st not in US_STATE_CODES:
            raise ValueError(f"Invalid US state code: {self.state}")
        self.state = st
        self.license_number = self.license_number.strip()
        return self


# User Schemas
class UserCreate(BaseModel):
    email: EmailStr
    phone_number: str
    password: str = Field(..., min_length=12)
    full_name: str
    role: UserRole = UserRole.PATIENT
    timezone: str = "ET"
    date_of_birth: Optional[date] = None
    gender: Optional[Gender] = None
    qualifications: Optional[str] = Field(default=None, min_length=2, max_length=255)
    passed_out_year: Optional[int] = Field(default=None, ge=1950, le=2100)
    height_cm: Optional[float] = Field(default=None, gt=0, le=250)
    weight_kg: Optional[float] = Field(default=None, gt=0, le=500)

    # US Address (optional during quick signup, required during intake)
    street_address: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    zip_code: Optional[str] = None

    # US Doctor Onboarding Fields
    npi_number: Optional[str] = None
    primary_licensing_board: Optional[str] = None
    board_certification: Optional[str] = None
    dea_number: Optional[str] = None
    speciality_id: Optional[str] = None
    states_licensed: List[str] = Field(default_factory=list)
    state_licenses: List[StateLicenseItem] = Field(default_factory=list)

    # Consents
    telehealth_consent_accepted: bool = False
    hipaa_npp_acknowledged: bool = False
    guardian_name: Optional[str] = None
    guardian_relationship: Optional[str] = None

    @model_validator(mode="after")
    def validate_us_registration(self):
        pw_err = validate_strong_password(self.password)
        if pw_err:
            raise ValueError(pw_err)

        normalized_phone = normalize_us_phone(self.phone_number)
        if not normalized_phone:
            raise ValueError("Please provide a valid 10-digit US phone number (+1 XXX-XXX-XXXX)")
        self.phone_number = normalized_phone

        if self.timezone not in US_TIMEZONES:
            self.timezone = "ET"

        if self.state:
            st = self.state.strip().upper()
            if not is_valid_us_state(st):
                raise ValueError("Please select a valid US state or DC.")
            self.state = st

        if self.zip_code:
            z = validate_us_zip(self.zip_code)
            if not z:
                raise ValueError("Please provide a valid 5-digit US ZIP code.")
            self.zip_code = z

        if self.role == UserRole.PATIENT:
            if self.date_of_birth is None:
                raise ValueError("Patient registration requires: date_of_birth")
            if self.date_of_birth >= date.today():
                raise ValueError("Date of birth must be in the past")
            # Minor check (<18 requires guardian if registering)
            today = date.today()
            age = today.year - self.date_of_birth.year - (
                (today.month, today.day) < (self.date_of_birth.month, self.date_of_birth.day)
            )
            if age < 18 and not (self.guardian_name and self.guardian_relationship):
                raise ValueError("Patients under 18 require parent/guardian name and relationship.")

        if self.role == UserRole.DOCTOR:
            required_fields = {
                "date_of_birth": self.date_of_birth,
                "gender": self.gender,
                "qualifications": self.qualifications,
                "passed_out_year": self.passed_out_year,
            }
            missing_fields = [name for name, value in required_fields.items() if value is None]
            if missing_fields:
                raise ValueError(f"Doctor registration requires: {', '.join(missing_fields)}")
            if self.date_of_birth and self.date_of_birth >= date.today():
                raise ValueError("Doctor date of birth must be in the past")
            if self.passed_out_year and self.passed_out_year > date.today().year:
                raise ValueError("Graduation year cannot be in the future")
            if self.qualifications and not self.qualifications.strip():
                raise ValueError("Medical degree / credentials are required")
            if self.npi_number:
                valid_npi = validate_npi(self.npi_number)
                if not valid_npi:
                    raise ValueError("NPI number must be exactly 10 digits.")
                self.npi_number = valid_npi

            normalized_states = []
            for st in self.states_licensed:
                code = st.strip().upper()
                if code in US_STATE_CODES and code not in normalized_states:
                    normalized_states.append(code)
            for lic in self.state_licenses:
                if lic.state not in normalized_states:
                    normalized_states.append(lic.state)
            self.states_licensed = normalized_states

        return self


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserResponse(BaseModel):
    id: str
    email: str
    phone_number: str
    full_name: str
    role: UserRole
    timezone: str = "ET"
    mfa_enabled: bool = False
    is_active: bool
    is_verified: bool
    created_at: datetime

    class Config:
        from_attributes = True


class ParticipantUserResponse(BaseModel):
    """Privacy-safe user summary that never exposes another party's email or phone number."""
    id: str
    full_name: str
    role: UserRole
    is_active: bool
    is_verified: bool
    created_at: datetime

    class Config:
        from_attributes = True


# Patient Intake & Profile Schemas
class PatientProfileUpdate(BaseModel):
    legal_name: Optional[str] = Field(default=None, max_length=150)
    date_of_birth: Optional[date] = None
    gender: Optional[Gender] = None
    sex_at_birth: Optional[str] = Field(default=None, max_length=30)
    height_cm: Optional[float] = Field(default=None, gt=0, le=250)
    weight_kg: Optional[float] = Field(default=None, gt=0, le=500)
    blood_group: Optional[str] = None
    street_address: Optional[str] = Field(default=None, max_length=255)
    city: Optional[str] = Field(default=None, max_length=120)
    state: Optional[str] = Field(default=None, max_length=2)
    zip_code: Optional[str] = Field(default=None, max_length=10)
    timezone: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    emergency_contact_relationship: Optional[str] = None
    allergies: Optional[str] = None
    chronic_conditions: Optional[str] = None
    current_medications: Optional[str] = None
    past_surgeries: Optional[str] = None
    family_history: Optional[str] = None
    preferred_pharmacy_name: Optional[str] = None
    preferred_pharmacy_address: Optional[str] = None
    preferred_pharmacy_phone: Optional[str] = None
    preferred_pharmacy_ncpdp: Optional[str] = None
    guardian_name: Optional[str] = None
    guardian_relationship: Optional[str] = None
    guardian_consent_signed: Optional[bool] = None

    @model_validator(mode="after")
    def validate_us_fields(self):
        if self.state:
            st = self.state.strip().upper()
            if not is_valid_us_state(st):
                raise ValueError("Invalid US state code.")
            self.state = st
        if self.zip_code:
            z = validate_us_zip(self.zip_code)
            if not z:
                raise ValueError("ZIP code must be 5 digits.")
            self.zip_code = z
        if self.emergency_contact_phone:
            ph = normalize_us_phone(self.emergency_contact_phone)
            if not ph:
                raise ValueError("Emergency contact phone must be a valid 10-digit US number.")
            self.emergency_contact_phone = ph
        if self.timezone and self.timezone not in US_TIMEZONES:
            raise ValueError("Timezone must be one of ET, CT, MT, PT, AKT, HST.")
        return self


class PatientResponse(BaseModel):
    id: str
    user_id: str
    user: Optional[UserResponse] = None
    legal_name: Optional[str] = None
    date_of_birth: Optional[date] = None
    gender: Optional[Gender] = None
    sex_at_birth: Optional[str] = None
    height_cm: Optional[float] = None
    weight_kg: Optional[float] = None
    blood_group: Optional[str] = None
    street_address: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    zip_code: Optional[str] = None
    timezone: str = "ET"
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    emergency_contact_relationship: Optional[str] = None
    allergies: Optional[str] = None
    chronic_conditions: Optional[str] = None
    current_medications: Optional[str] = None
    past_surgeries: Optional[str] = None
    family_history: Optional[str] = None
    preferred_pharmacy_name: Optional[str] = None
    preferred_pharmacy_address: Optional[str] = None
    preferred_pharmacy_phone: Optional[str] = None
    preferred_pharmacy_ncpdp: Optional[str] = None
    is_minor: bool = False
    guardian_name: Optional[str] = None
    guardian_relationship: Optional[str] = None
    guardian_consent_signed: bool = False

    class Config:
        from_attributes = True


class PatientPublicResponse(BaseModel):
    id: str
    user_id: str
    user: Optional[ParticipantUserResponse] = None
    date_of_birth: Optional[date] = None
    gender: Optional[Gender] = None
    blood_group: Optional[str] = None
    state: Optional[str] = None
    timezone: str = "ET"
    preferred_pharmacy_name: Optional[str] = None
    preferred_pharmacy_address: Optional[str] = None

    class Config:
        from_attributes = True


class ConsentCreateRequest(BaseModel):
    consent_type: Literal[
        "telehealth_informed_consent",
        "hipaa_npp_acknowledgement",
        "minor_guardian_consent",
    ]
    version: str = "v1.0-US"
    accepted: bool = True
    guardian_name: Optional[str] = None
    guardian_relationship: Optional[str] = None


class ConsentRecordResponse(BaseModel):
    id: str
    user_id: str
    patient_id: Optional[str] = None
    consent_type: str
    version: str
    accepted: bool
    accepted_at: datetime
    ip_address: Optional[str] = None
    guardian_name: Optional[str] = None
    guardian_relationship: Optional[str] = None

    class Config:
        from_attributes = True


class MedicalRecordUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    record_type: Optional[str] = Field(default=None, min_length=1, max_length=50)
    hospital_name: Optional[str] = Field(default=None, max_length=200)
    doctor_name: Optional[str] = Field(default=None, max_length=150)
    report_date: Optional[str] = Field(default=None, max_length=20)
    notes: Optional[str] = None
    description: Optional[str] = None


class MedicalRecordResponse(BaseModel):
    id: str
    patient_id: str
    title: str
    record_type: str
    hospital_name: Optional[str] = None
    doctor_name: Optional[str] = None
    report_date: Optional[str] = None
    notes: Optional[str] = None
    file_path: str
    original_filename: Optional[str] = None
    file_size_bytes: int
    mime_type: str
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


# US Health Insurance Card & Eligibility Schemas
class InsuranceCardResponse(BaseModel):
    id: str
    patient_id: str
    patient_name: Optional[str] = None
    scheme_name: str
    plan_type: str = "PPO"
    cardholder_name: str
    card_number_masked: str
    family_card_number_masked: Optional[str] = None
    group_number: Optional[str] = None
    expiry_date: Optional[str] = None
    eligibility_status: str = "not_checked"
    eligibility_checked_at: Optional[datetime] = None
    eligibility_details_json: Optional[Dict[str, Any]] = None
    original_filename: Optional[str] = None
    file_size_bytes: int
    mime_type: str
    verification_status: InsuranceVerificationStatus
    rejection_reason: Optional[str] = None
    verified_at: Optional[datetime] = None
    verification_history: List[Dict[str, Any]] = Field(default_factory=list)
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class InsuranceVerificationRequest(BaseModel):
    action: Literal["verify", "reject"]
    rejection_reason: Optional[str] = Field(default=None, max_length=500)


class EligibilityCheckRequest(BaseModel):
    carrier_name: str
    member_id: str
    group_number: Optional[str] = None
    patient_state: Optional[str] = None


class EligibilityCheckResponse(BaseModel):
    provider: str
    eligible: bool
    status: str
    plan_name: str
    copay_usd: float
    deductible_remaining_usd: float
    checked_at: datetime
    note: str


# Doctor & Speciality Schemas
class SpecialityCreate(BaseModel):
    name: str
    code: str
    description: Optional[str] = None
    icon_name: Optional[str] = "Stethoscope"


class SpecialityResponse(BaseModel):
    id: str
    name: str
    code: str
    description: Optional[str] = None
    icon_name: Optional[str] = None
    is_active: bool

    class Config:
        from_attributes = True


class DoctorProfileUpdate(BaseModel):
    speciality_id: Optional[str] = None
    npi_number: Optional[str] = None
    medical_license_number: Optional[str] = None
    primary_licensing_board: Optional[str] = None
    states_licensed: Optional[List[str]] = None
    state_licenses: Optional[List[StateLicenseItem]] = None
    license_expiry: Optional[date] = None
    board_certification: Optional[str] = None
    dea_number: Optional[str] = None
    qualifications: Optional[str] = None
    years_of_experience: Optional[int] = None
    consultation_fee: Optional[float] = None
    bio: Optional[str] = None
    languages_spoken: Optional[str] = None

    @model_validator(mode="after")
    def validate_doctor_updates(self):
        if self.npi_number:
            valid = validate_npi(self.npi_number)
            if not valid:
                raise ValueError("NPI number must be exactly 10 digits.")
            self.npi_number = valid
        if self.states_licensed is not None:
            cleaned = []
            for st in self.states_licensed:
                c = st.strip().upper()
                if c not in US_STATE_CODES:
                    raise ValueError(f"Invalid US state code: {st}")
                if c not in cleaned:
                    cleaned.append(c)
            self.states_licensed = cleaned
        return self


class DoctorResponse(BaseModel):
    id: str
    user_id: str
    user: Optional[UserResponse] = None
    speciality: Optional[SpecialityResponse] = None
    date_of_birth: Optional[date] = None
    gender: Optional[Gender] = None
    passed_out_year: Optional[int] = None
    npi_number: Optional[str] = None
    medical_license_number: str
    primary_licensing_board: str
    states_licensed: List[str] = Field(default_factory=list)
    state_licenses: List[Dict[str, Any]] = Field(default_factory=list)
    license_expiry: Optional[date] = None
    board_certification: Optional[str] = None
    dea_number: Optional[str] = None
    malpractice_insurance_doc: Optional[str] = None
    government_id_doc: Optional[str] = None
    qualifications: str
    years_of_experience: int
    consultation_fee: float
    bio: Optional[str] = None
    verification_status: DoctorVerificationStatus
    verification_notes: Optional[str] = None
    rating: float
    languages_spoken: str

    class Config:
        from_attributes = True


class DoctorPublicResponse(BaseModel):
    id: str
    user_id: str
    user: Optional[ParticipantUserResponse] = None
    speciality: Optional[SpecialityResponse] = None
    passed_out_year: Optional[int] = None
    npi_number: Optional[str] = None
    medical_license_number: str
    primary_licensing_board: str
    states_licensed: List[str] = Field(default_factory=list)
    board_certification: Optional[str] = None
    qualifications: str
    years_of_experience: int
    consultation_fee: float
    bio: Optional[str] = None
    verification_status: DoctorVerificationStatus
    rating: float
    languages_spoken: str

    class Config:
        from_attributes = True


class AvailabilityCreate(BaseModel):
    day_of_week: int
    start_time: str
    end_time: str
    slot_duration_minutes: int = 30


class AvailabilityResponse(BaseModel):
    id: str
    doctor_id: str
    day_of_week: int
    start_time: str
    end_time: str
    slot_duration_minutes: int
    is_active: bool

    class Config:
        from_attributes = True


# Slot Lock & Booking Schemas
class SlotLockRequest(BaseModel):
    doctor_id: str
    appointment_date: str  # YYYY-MM-DD
    start_time: str        # HH:MM
    end_time: str          # HH:MM
    patient_state: str = Field(..., min_length=2, max_length=2)
    patient_timezone: str = "ET"
    consultation_mode: ConsultationMode = ConsultationMode.VIDEO
    patient_notes: Optional[str] = None
    ai_intake_summary: Optional[str] = None
    copay_amount_usd: Optional[float] = None

    @model_validator(mode="after")
    def validate_location(self):
        st = self.patient_state.strip().upper()
        if st not in US_STATE_CODES:
            raise ValueError("Please select a valid US state for your physical location during the visit.")
        self.patient_state = st
        if self.patient_timezone not in US_TIMEZONES:
            self.patient_timezone = "ET"
        return self


class AppointmentRescheduleRequest(BaseModel):
    appointment_date: str = Field(..., pattern=r"^\d{4}-\d{2}-\d{2}$")
    start_time: str = Field(..., pattern=r"^\d{2}:\d{2}$")
    end_time: str = Field(..., pattern=r"^\d{2}:\d{2}$")
    consultation_mode: Optional[ConsultationMode] = None
    reason: Optional[str] = Field(default=None, max_length=300)


class AppointmentResponse(BaseModel):
    id: str
    patient_id: str
    doctor_id: str
    doctor: Optional[DoctorPublicResponse] = None
    patient: Optional[PatientPublicResponse] = None
    appointment_date: str
    start_time: str
    end_time: str
    status: AppointmentStatus
    consultation_mode: ConsultationMode
    patient_state: Optional[str] = None
    patient_timezone: str = "ET"
    location_confirmed_at_call: bool = False
    call_confirmed_state: Optional[str] = None
    copay_amount_usd: Optional[float] = None
    patient_notes: Optional[str] = None
    ai_intake_summary: Optional[str] = None
    reschedule_count: int = 0
    created_at: datetime

    class Config:
        from_attributes = True


# Stripe USD Payments & Subscriptions
class PaymentOrderCreate(BaseModel):
    appointment_id: str
    payment_type: Literal["visit", "copay"] = "visit"
    is_hsa_fsa: bool = False
    card_brand: Optional[str] = None


class PaymentOrderResponse(BaseModel):
    order_id: str
    client_secret: str
    amount: float
    currency: str
    publishable_key: str
    appointment_id: str
    provider: str = "stripe"


class PaymentVerifyRequest(BaseModel):
    appointment_id: str
    payment_intent_id: str
    stripe_signature: Optional[str] = None
    is_hsa_fsa: bool = False
    card_brand: Optional[str] = None


class PaymentRefundRequest(BaseModel):
    amount: Optional[float] = Field(default=None, gt=0)
    reason: str = Field(..., min_length=3, max_length=255)


class PaymentRecordResponse(BaseModel):
    id: str
    appointment_id: Optional[str] = None
    amount: float
    currency: str
    payment_gateway: str
    payment_type: str
    is_hsa_fsa: bool
    card_brand: Optional[str] = None
    gateway_order_id: str
    gateway_payment_id: Optional[str] = None
    refunded_amount: float = 0.0
    refund_reason: Optional[str] = None
    superbill_number: Optional[str] = None
    status: PaymentStatus
    created_at: datetime

    class Config:
        from_attributes = True


class SubscriptionSubscribeRequest(BaseModel):
    plan_code: str
    is_hsa_fsa: bool = False


# Consultations, Video Waiting Room, SOAP Notes & Superbill
class ConsultationLocationConfirmRequest(BaseModel):
    confirmed_state: str = Field(..., min_length=2, max_length=2)
    connection_check_passed: bool = True

    @model_validator(mode="after")
    def validate_state(self):
        st = self.confirmed_state.strip().upper()
        if st not in US_STATE_CODES:
            raise ValueError("Please select a valid US state.")
        self.confirmed_state = st
        return self


class ConsultationFallbackPhoneRequest(BaseModel):
    phone_number: Optional[str] = None


class ConsultationRoomResponse(BaseModel):
    consultation_id: str
    appointment_id: str
    room_id: str
    video_provider: str
    vendor_token: Optional[str] = None
    ice_servers: List[dict]
    doctor_name: str
    patient_name: str
    patient_state: Optional[str] = None
    patient_timezone: str = "ET"
    location_confirmed_at_call: bool = False
    waiting_room_status: str = "not_joined"
    recording_enabled: bool = False
    fallback_phone_number: str = "+1-800-555-0199"
    is_locked: bool = False
    soap_subjective: Optional[str] = None
    soap_objective: Optional[str] = None
    soap_assessment: Optional[str] = None
    soap_plan: Optional[str] = None
    clinical_disposition: Optional[str] = None
    referral_instructions: Optional[str] = None
    icd10_codes: List[str] = Field(default_factory=list)
    cpt_codes: List[str] = Field(default_factory=list)


class ClinicalNoteUpdate(BaseModel):
    doctor_clinical_notes: Optional[str] = ""
    soap_subjective: Optional[str] = None
    soap_objective: Optional[str] = None
    soap_assessment: Optional[str] = None
    soap_plan: Optional[str] = None
    clinical_disposition: Optional[Literal["completed", "follow_up_needed", "referral_issued", "needs_in_person_care"]] = "completed"
    referral_instructions: Optional[str] = None
    icd10_codes: Optional[List[str]] = None
    cpt_codes: Optional[List[str]] = None
    sign_and_lock: bool = False


# Prescription & eRx Schemas
class MedicationItem(BaseModel):
    drug_name: str
    strength: str
    dosage: str
    duration: str
    instructions: Optional[str] = "Take as directed"
    refills: int = Field(default=0, ge=0, le=11)
    is_controlled: bool = False


class PrescriptionCreate(BaseModel):
    consultation_id: Optional[str] = None
    appointment_id: str
    diagnosis: str
    medications: List[MedicationItem]
    advice_and_diet: Optional[str] = None
    follow_up_date: Optional[str] = None
    pharmacy_name: Optional[str] = None
    pharmacy_address: Optional[str] = None
    pharmacy_ncpdp: Optional[str] = None


class PrescriptionResponse(BaseModel):
    id: str
    doctor_id: str
    patient_id: str
    diagnosis: str
    medications: List[Any]
    advice_and_diet: Optional[str] = None
    follow_up_date: Optional[str] = None
    pharmacy_name: Optional[str] = None
    pharmacy_address: Optional[str] = None
    pharmacy_ncpdp: Optional[str] = None
    erx_provider: str = "mock_erx"
    erx_transmission_id: Optional[str] = None
    erx_status: str = "transmitted"
    is_controlled: bool = False
    refills: int = 0
    pdf_url: Optional[str] = None
    created_at: datetime
    doctor: Optional[DoctorResponse] = None

    class Config:
        from_attributes = True


# Secure Messaging
class SecureMessageCreate(BaseModel):
    appointment_id: Optional[str] = None
    recipient_user_id: str
    body: str = Field(..., min_length=1, max_length=4000)


class SecureMessageResponse(BaseModel):
    id: str
    appointment_id: Optional[str] = None
    sender_user_id: str
    recipient_user_id: str
    body: str
    read_at: Optional[datetime] = None
    created_at: datetime

    class Config:
        from_attributes = True


# Admin Breach Log & Retention Settings
class BreachIncidentCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=200)
    severity: Literal["low", "medium", "high", "critical"] = "medium"
    affected_records_count: int = Field(default=0, ge=0)
    description: str = Field(..., min_length=5)
    containment_actions: Optional[str] = None
    hhs_ocr_notified: bool = False
    individuals_notified: bool = False


class BreachIncidentUpdate(BaseModel):
    status: Optional[Literal["investigating", "contained", "reported", "closed"]] = None
    containment_actions: Optional[str] = None
    hhs_ocr_notified: Optional[bool] = None
    individuals_notified: Optional[bool] = None


class BreachIncidentResponse(BaseModel):
    id: str
    title: str
    severity: str
    discovered_at: datetime
    affected_records_count: int
    description: str
    containment_actions: Optional[str] = None
    hhs_ocr_notified: bool
    individuals_notified: bool
    status: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class PlatformSettingsUpdate(BaseModel):
    data_retention_years: Optional[int] = Field(default=None, ge=6, le=30)
    audit_log_retention_years: Optional[int] = Field(default=None, ge=6, le=30)
    allow_controlled_substances_erx: Optional[bool] = None
    session_timeout_minutes: Optional[int] = Field(default=None, ge=5, le=60)


# AI Pre-intake Schemas
class AIIntakeRequest(BaseModel):
    chief_complaint: str
    duration: str
    symptoms_description: str
    existing_conditions: Optional[str] = None
    preferred_language: Optional[str] = "English"


class AIIntakeResponse(BaseModel):
    has_red_flags: bool
    emergency_warning: Optional[str] = None
    recommended_speciality_code: str
    clinical_summary_for_doctor: str
    patient_friendly_summary: str


class AIChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(..., min_length=1, max_length=2000)


class AIChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)
    conversation_id: Optional[str] = None
    history: List[AIChatMessage] = Field(default_factory=list)
    preferred_language: Optional[str] = "English"
    patient_context: Optional[Dict[str, Any]] = None


class AIChatResponse(BaseModel):
    conversation_id: Optional[str] = None
    reply: str
    has_red_flags: bool = False
    emergency_warning: Optional[str] = None
    recommended_speciality_code: Optional[str] = None
    recommended_speciality_name: Optional[str] = None
    recommended_doctors: List[dict] = Field(default_factory=list)
    booking_proposal: Optional[dict] = None
    tool_results: List[dict] = Field(default_factory=list)
    suggested_actions: List[str] = Field(default_factory=list)
    disclaimer: str


class AIMessageRecord(BaseModel):
    id: str
    sender: str
    content: str
    tool_calls_json: Optional[Any] = None
    has_red_flags: bool = False
    recommended_speciality_code: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class AIConversationSummary(BaseModel):
    id: str
    role_context: str
    title: str
    status: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class AIConversationDetail(AIConversationSummary):
    messages: List[AIMessageRecord] = Field(default_factory=list)


# Notification Schemas
class NotificationResponse(BaseModel):
    id: str
    user_id: str
    recipient_role: Optional[str] = None
    appointment_id: Optional[str] = None
    notification_type: str
    reminder_stage: Optional[str] = None
    channel: NotificationChannel
    title: str
    body: str
    action_url: Optional[str] = None
    metadata_json: Optional[Any] = None
    status: NotificationStatus
    provider_name: Optional[str] = None
    provider_message_id: Optional[str] = None
    attempt_count: int = 0
    next_retry_at: Optional[datetime] = None
    error_message: Optional[str] = None
    sent_at: Optional[datetime] = None
    failed_at: Optional[datetime] = None
    read_at: Optional[datetime] = None
    created_at: datetime

    class Config:
        from_attributes = True


class NotificationPreferenceUpdate(BaseModel):
    in_app_enabled: Optional[bool] = None
    email_enabled: Optional[bool] = None
    sms_enabled: Optional[bool] = None
    reminder_lead_minutes: Optional[int] = Field(default=None, ge=5, le=1440)


class NotificationPreferenceResponse(BaseModel):
    id: str
    user_id: str
    in_app_enabled: bool
    email_enabled: bool
    sms_enabled: bool
    reminder_lead_minutes: int
    updated_at: datetime

    class Config:
        from_attributes = True
