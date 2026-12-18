from datetime import date
import re
import pyotp
from fastapi import APIRouter, Depends, HTTPException, Request, status
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.audit import record_audit_event
from app.core.config import SUPPORTED_LANGUAGES, US_STATES, US_TIMEZONES, settings
from app.core.database import get_db
from app.core.deps import get_current_user
from app.core.security import (
    create_access_token,
    decode_token,
    generate_mfa_secret,
    get_mfa_provisioning_uri,
    hash_password,
    revoke_session,
    touch_session,
    verify_mfa_code,
    verify_password,
)
from app.models.user import DoctorProfile, PatientProfile, User

router = APIRouter(prefix="/auth", tags=["Authentication & MFA"])


class PatientRegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8)
    full_name: str = Field(min_length=2, max_length=160)
    phone_us: str = Field(min_length=7, max_length=32)
    date_of_birth: date | None = None
    height_inches: float | None = Field(default=66.0, ge=20, le=108)
    weight_lbs: float | None = Field(default=155.0, ge=10, le=900)
    allergies: str = "None reported"
    current_medications: str = "None reported"
    preferred_language: str = "English"
    home_state: str = "CA"
    insurance_plan_type: str = "self_pay"  # self_pay | commercial | medicare | medicaid


class DoctorRegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8)
    full_name: str = Field(min_length=2, max_length=160)
    phone_us: str = Field(min_length=7, max_length=32)
    npi_number: str = Field(min_length=10, max_length=10)
    specialty: str = "Family Medicine"
    bio: str = ""
    languages_spoken: list[str] = Field(default_factory=lambda: ["English"])
    timezone: str = "America/New_York"
    live_video_fee_usd: float = Field(default=69.0, ge=20.0, le=500.0)
    async_express_fee_usd: float = Field(default=29.0, ge=15.0, le=250.0)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class MfaVerifyRequest(BaseModel):
    mfa_challenge_token: str
    code: str = Field(min_length=6, max_length=8)


class SessionLogoutRequest(BaseModel):
    reason: str = "user_logout"


def _serialize_user(user: User) -> dict:
    data = {
        "id": user.id,
        "email": user.email,
        "role": user.role,
        "full_name": user.full_name,
        "phone_us": user.phone_us,
        "mfa_enabled": user.mfa_enabled,
    }
    if user.role == "patient" and user.patient_profile:
        p = user.patient_profile
        data["patient_profile_id"] = p.id
        data["home_state"] = p.home_state
        data["preferred_language"] = p.preferred_language
        data["insurance_plan_type"] = p.insurance_plan_type
        data["insurance_verification_status"] = p.insurance_verification_status
    elif user.role == "doctor" and user.doctor_profile:
        d = user.doctor_profile
        data["doctor_profile_id"] = d.id
        data["npi_number"] = d.npi_number
        data["specialty"] = d.specialty
        data["kyc_status"] = d.kyc_status
        data["timezone"] = d.timezone
    return data


@router.post("/register/patient", status_code=status.HTTP_201_CREATED)
def register_patient(payload: PatientRegisterRequest, request: Request, db: Session = Depends(get_db)):
    state_code = payload.home_state.upper().strip()
    if state_code not in US_STATES:
        raise HTTPException(status_code=400, detail="Invalid US state code. Must be one of 50 US states or DC.")
    if payload.preferred_language not in SUPPORTED_LANGUAGES:
        raise HTTPException(status_code=400, detail=f"Supported languages: {', '.join(SUPPORTED_LANGUAGES)}")
    if payload.insurance_plan_type not in ("self_pay", "commercial", "medicaid", "medicare"):
        raise HTTPException(status_code=400, detail="Invalid insurance_plan_type.")

    existing = db.execute(select(User).where(User.email == payload.email.lower())).scalar_one_or_none()
    if existing:
        raise HTTPException(status_code=409, detail="An account with this email already exists.")

    user = User(
        email=payload.email.lower(),
        password_hash=hash_password(payload.password),
        role="patient",
        full_name=payload.full_name.strip(),
        phone_us=payload.phone_us.strip(),
        mfa_enabled=False,
    )
    db.add(user)
    db.flush()

    profile = PatientProfile(
        user_id=user.id,
        date_of_birth=payload.date_of_birth,
        height_inches=payload.height_inches,
        weight_lbs=payload.weight_lbs,
        allergies=payload.allergies.strip() or "None reported",
        current_medications=payload.current_medications.strip() or "None reported",
        preferred_language=payload.preferred_language,
        home_state=state_code,
        insurance_plan_type=payload.insurance_plan_type,
    )
    db.add(profile)
    db.commit()
    db.refresh(user)

    token, _ = create_access_token(user_id=user.id, role=user.role, mfa_verified=True)
    record_audit_event(
        db,
        action="PATIENT_REGISTERED",
        resource_type="user",
        resource_id=user.id,
        actor_user_id=user.id,
        actor_role="patient",
        ip_address=request.client.host if request.client else None,
        details={"home_state": state_code, "language": payload.preferred_language},
    )
    return {"access_token": token, "token_type": "bearer", "mfa_required": False, "user": _serialize_user(user)}


@router.post("/register/doctor", status_code=status.HTTP_201_CREATED)
def register_doctor(payload: DoctorRegisterRequest, request: Request, db: Session = Depends(get_db)):
    if not re.fullmatch(r"\d{10}", payload.npi_number.strip()):
        raise HTTPException(status_code=400, detail="US NPI number must be exactly 10 digits.")
    if payload.timezone not in US_TIMEZONES:
        raise HTTPException(status_code=400, detail=f"Timezone must be a valid US timezone: {', '.join(US_TIMEZONES)}")

    if db.execute(select(User).where(User.email == payload.email.lower())).scalar_one_or_none():
        raise HTTPException(status_code=409, detail="An account with this email already exists.")
    if db.execute(select(DoctorProfile).where(DoctorProfile.npi_number == payload.npi_number.strip())).scalar_one_or_none():
        raise HTTPException(status_code=409, detail="This 10-digit NPI number is already registered.")

    mfa_secret = generate_mfa_secret()
    user = User(
        email=payload.email.lower(),
        password_hash=hash_password(payload.password),
        role="doctor",
        full_name=payload.full_name.strip(),
        phone_us=payload.phone_us.strip(),
        mfa_secret=mfa_secret,
        mfa_enabled=True,
    )
    db.add(user)
    db.flush()

    doc = DoctorProfile(
        user_id=user.id,
        npi_number=payload.npi_number.strip(),
        specialty=payload.specialty.strip(),
        bio=payload.bio.strip(),
        languages_spoken=payload.languages_spoken or ["English"],
        timezone=payload.timezone,
        live_video_fee_usd=payload.live_video_fee_usd,
        async_express_fee_usd=payload.async_express_fee_usd,
        kyc_status="pending",
    )
    db.add(doc)
    db.commit()
    db.refresh(user)

    record_audit_event(
        db,
        action="DOCTOR_REGISTERED_PENDING_KYC",
        resource_type="doctor_profile",
        resource_id=doc.id,
        actor_user_id=user.id,
        actor_role="doctor",
        ip_address=request.client.host if request.client else None,
        details={"npi_number": doc.npi_number, "specialty": doc.specialty},
    )

    mfa_challenge, _ = create_access_token(
        user_id=user.id, role="doctor", mfa_verified=False, token_type="mfa_challenge", expires_minutes=10
    )
    res = {
        "mfa_required": True,
        "mfa_challenge_token": mfa_challenge,
        "mfa_secret": mfa_secret,
        "mfa_provisioning_uri": get_mfa_provisioning_uri(mfa_secret, user.email),
        "user": _serialize_user(user),
        "message": "Doctor registered in PENDING KYC status. Complete MFA login, then upload each State Medical Board certificate.",
    }
    if settings.ENVIRONMENT == "development":
        res["dev_totp_code"] = pyotp.TOTP(mfa_secret).now()
    return res


@router.post("/login")
def login(payload: LoginRequest, request: Request, db: Session = Depends(get_db)):
    user = db.execute(select(User).where(User.email == payload.email.lower())).scalar_one_or_none()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password.")
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account is deactivated.")

    # Doctors & Admins require 2-step TOTP MFA verification
    if user.role in ("doctor", "admin") and user.mfa_enabled and user.mfa_secret:
        mfa_challenge, _ = create_access_token(
            user_id=user.id, role=user.role, mfa_verified=False, token_type="mfa_challenge", expires_minutes=10
        )
        res = {
            "mfa_required": True,
            "mfa_challenge_token": mfa_challenge,
            "role": user.role,
            "email": user.email,
            "message": "Enter the 6-digit TOTP authenticator code to complete HIPAA MFA login.",
        }
        if settings.ENVIRONMENT == "development":
            res["dev_totp_code"] = pyotp.TOTP(user.mfa_secret).now()
        return res

    token, _ = create_access_token(user_id=user.id, role=user.role, mfa_verified=True)
    record_audit_event(
        db,
        action="USER_LOGIN",
        resource_type="auth_session",
        resource_id=user.id,
        actor_user_id=user.id,
        actor_role=user.role,
        ip_address=request.client.host if request.client else None,
        details={"mfa_used": False},
    )
    return {"access_token": token, "token_type": "bearer", "mfa_required": False, "user": _serialize_user(user)}


@router.post("/mfa/verify")
def verify_mfa(payload: MfaVerifyRequest, request: Request, db: Session = Depends(get_db)):
    decoded = decode_token(payload.mfa_challenge_token)
    if decoded.get("type") != "mfa_challenge":
        raise HTTPException(status_code=400, detail="Invalid MFA challenge token.")

    user = db.get(User, decoded.get("sub"))
    if not user or not user.mfa_secret:
        raise HTTPException(status_code=401, detail="MFA account not found.")

    if not verify_mfa_code(user.mfa_secret, payload.code):
        record_audit_event(
            db,
            action="MFA_VERIFICATION_FAILED",
            resource_type="auth_session",
            resource_id=user.id,
            actor_user_id=user.id,
            actor_role=user.role,
            ip_address=request.client.host if request.client else None,
        )
        raise HTTPException(status_code=401, detail="Invalid or expired 6-digit authenticator code.")

    token, _ = create_access_token(user_id=user.id, role=user.role, mfa_verified=True)
    record_audit_event(
        db,
        action="USER_LOGIN_MFA_VERIFIED",
        resource_type="auth_session",
        resource_id=user.id,
        actor_user_id=user.id,
        actor_role=user.role,
        ip_address=request.client.host if request.client else None,
        details={"mfa_used": True},
    )
    return {"access_token": token, "token_type": "bearer", "mfa_required": False, "user": _serialize_user(user)}


@router.get("/me")
def get_me(current_user: User = Depends(get_current_user)):
    return {
        "user": _serialize_user(current_user),
        "hipaa_idle_timeout_minutes": settings.HIPAA_IDLE_TIMEOUT_MINUTES,
        "hipaa_warning_minute": settings.HIPAA_WARNING_MINUTE,
    }


@router.post("/session/keepalive")
def keepalive(request: Request, current_user: User = Depends(get_current_user)):
    jti = getattr(request.state, "session_jti", None)
    if jti:
        touch_session(jti)
    return {"status": "alive", "idle_timeout_minutes": settings.HIPAA_IDLE_TIMEOUT_MINUTES}


@router.post("/logout")
def logout(
    payload: SessionLogoutRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    jti = getattr(request.state, "session_jti", None)
    if jti:
        revoke_session(jti)

    action = "SESSION_TIMEOUT_LOGOUT" if payload.reason == "inactivity_timeout" else "USER_LOGOUT"
    record_audit_event(
        db,
        action=action,
        resource_type="auth_session",
        resource_id=jti or current_user.id,
        actor_user_id=current_user.id,
        actor_role=current_user.role,
        ip_address=request.client.host if request.client else None,
        details={"reason": payload.reason},
    )
    return {"status": "logged_out", "audit_action": action}