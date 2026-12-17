from datetime import date, datetime
from fastapi import APIRouter, Depends, HTTPException, Request, status
from jose import JWTError, jwt
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload

from app.auth.security import (
    create_access_token,
    create_mfa_challenge_token,
    get_current_user,
    get_password_hash,
    verify_password,
)
from app.config import settings
from app.database.session import get_db
from app.models.all_models import (
    ConsentRecord,
    Doctor,
    DoctorVerificationStatus,
    Patient,
    User,
    UserRole,
)
from app.schemas.all_schemas import (
    MFALoginVerifyRequest,
    MFASetupResponse,
    MFAVerifyRequest,
    Token,
    UserCreate,
    UserLogin,
    UserResponse,
)
from app.security.audit import extract_client_meta, log_phi_event
from app.security.mfa import build_otpauth_uri, generate_totp_secret, verify_totp_code

router = APIRouter()


def _is_minor_from_dob(dob: date | None) -> bool:
    if not dob:
        return False
    today = date.today()
    age = today.year - dob.year - ((today.month, today.day) < (dob.month, dob.day))
    return age < 18


@router.post("/register", response_model=Token)
async def register(
    user_in: UserCreate,
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    # Prevent self-registration as ADMIN or SUPPORT
    if user_in.role not in (UserRole.PATIENT, UserRole.DOCTOR):
        raise HTTPException(
            status_code=403,
            detail="Self-registration is only permitted for patient or provider accounts.",
        )

    result = await db.execute(select(User).filter(User.email == user_in.email))
    if result.scalars().first():
        raise HTTPException(status_code=400, detail="An account with this email already exists.")

    result = await db.execute(select(User).filter(User.phone_number == user_in.phone_number))
    if result.scalars().first():
        raise HTTPException(status_code=400, detail="An account with this US phone number already exists.")

    now = datetime.utcnow()
    new_user = User(
        email=user_in.email,
        phone_number=user_in.phone_number,
        hashed_password=get_password_hash(user_in.password),
        full_name=user_in.full_name.strip(),
        role=user_in.role,
        timezone=user_in.timezone or "ET",
        last_active_at=now,
        is_active=True,
        is_verified=user_in.role != UserRole.DOCTOR,
    )
    db.add(new_user)
    await db.flush()

    client_ip, client_ua = extract_client_meta(request)

    if new_user.role == UserRole.PATIENT:
        is_minor = _is_minor_from_dob(user_in.date_of_birth)
        patient_profile = Patient(
            user_id=new_user.id,
            legal_name=user_in.full_name.strip(),
            date_of_birth=user_in.date_of_birth,
            gender=user_in.gender,
            height_cm=user_in.height_cm,
            weight_kg=user_in.weight_kg,
            street_address=user_in.street_address.strip() if user_in.street_address else None,
            city=user_in.city.strip() if user_in.city else None,
            state=user_in.state,
            zip_code=user_in.zip_code,
            timezone=user_in.timezone or "ET",
            is_minor=is_minor,
            guardian_name=user_in.guardian_name.strip() if user_in.guardian_name else None,
            guardian_relationship=user_in.guardian_relationship.strip() if user_in.guardian_relationship else None,
            guardian_consent_signed=bool(is_minor and user_in.guardian_name and user_in.telehealth_consent_accepted),
        )
        db.add(patient_profile)
        await db.flush()

        if user_in.telehealth_consent_accepted:
            db.add(
                ConsentRecord(
                    user_id=new_user.id,
                    patient_id=patient_profile.id,
                    consent_type="telehealth_informed_consent",
                    version="v1.0-US",
                    accepted=True,
                    accepted_at=now,
                    ip_address=client_ip,
                    user_agent=client_ua,
                    guardian_name=patient_profile.guardian_name if is_minor else None,
                    guardian_relationship=patient_profile.guardian_relationship if is_minor else None,
                )
            )
        if user_in.hipaa_npp_acknowledged:
            db.add(
                ConsentRecord(
                    user_id=new_user.id,
                    patient_id=patient_profile.id,
                    consent_type="hipaa_npp_acknowledgement",
                    version="v1.0-US",
                    accepted=True,
                    accepted_at=now,
                    ip_address=client_ip,
                    user_agent=client_ua,
                )
            )
        if is_minor and user_in.guardian_name:
            db.add(
                ConsentRecord(
                    user_id=new_user.id,
                    patient_id=patient_profile.id,
                    consent_type="minor_guardian_consent",
                    version="v1.0-US",
                    accepted=True,
                    accepted_at=now,
                    ip_address=client_ip,
                    user_agent=client_ua,
                    guardian_name=user_in.guardian_name.strip(),
                    guardian_relationship=(user_in.guardian_relationship or "Parent/Guardian").strip(),
                )
            )

    elif new_user.role == UserRole.DOCTOR:
        serialized_licenses = [
            {
                "state": lic.state,
                "license_number": lic.license_number,
                "expiry_date": lic.expiry_date.isoformat(),
            }
            for lic in user_in.state_licenses
        ]
        primary_license_no = (
            serialized_licenses[0]["license_number"]
            if serialized_licenses
            else f"PENDING-{new_user.id[:8].upper()}"
        )
        earliest_expiry = (
            min((lic.expiry_date for lic in user_in.state_licenses), default=None)
        )
        doctor_profile = Doctor(
            user_id=new_user.id,
            speciality_id=user_in.speciality_id,
            date_of_birth=user_in.date_of_birth,
            gender=user_in.gender,
            passed_out_year=user_in.passed_out_year,
            npi_number=user_in.npi_number,
            medical_license_number=primary_license_no,
            primary_licensing_board=(
                user_in.primary_licensing_board.strip()
                if user_in.primary_licensing_board
                else "Pending US State Medical Board Verification"
            ),
            states_licensed=user_in.states_licensed,
            state_licenses=serialized_licenses,
            license_expiry=earliest_expiry,
            board_certification=user_in.board_certification.strip() if user_in.board_certification else None,
            dea_number=user_in.dea_number.strip() if user_in.dea_number else None,
            qualifications=user_in.qualifications.strip(),
            years_of_experience=max(0, datetime.utcnow().year - (user_in.passed_out_year or datetime.utcnow().year)),
            consultation_fee=95.0,
            languages_spoken="English, Spanish",
            verification_status=DoctorVerificationStatus.PENDING,
        )
        db.add(doctor_profile)
        await db.flush()

    log_phi_event(
        db,
        user=new_user,
        action="USER_REGISTERED",
        entity_type="User",
        entity_id=new_user.id,
        request=request,
        details=f"Registered role={new_user.role.value}",
    )
    await db.commit()
    await db.refresh(new_user)

    token = create_access_token({"sub": new_user.id, "role": new_user.role.value})
    return {
        "access_token": token,
        "token_type": "bearer",
        "role": new_user.role,
        "user_id": new_user.id,
        "full_name": new_user.full_name,
        "email": new_user.email,
        "timezone": new_user.timezone,
        "mfa_required": False,
        "mfa_enabled": new_user.mfa_enabled,
    }


@router.post("/login", response_model=Token)
async def login(
    credentials: UserLogin,
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(User)
        .options(selectinload(User.doctor_profile))
        .filter(User.email == credentials.email)
    )
    user = result.scalars().first()
    if not user or not verify_password(credentials.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is deactivated. Contact platform administrator.",
        )

    if user.role == UserRole.DOCTOR and user.doctor_profile:
        doc_status = user.doctor_profile.verification_status
        if doc_status == DoctorVerificationStatus.PENDING:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Your provider application is awaiting administrator verification.",
            )
        if doc_status == DoctorVerificationStatus.REJECTED:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Your provider application was not approved.",
            )
        if doc_status == DoctorVerificationStatus.SUSPENDED:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Your provider account is currently suspended. Contact compliance administration.",
            )

    requires_mfa = bool(user.mfa_enabled and user.mfa_secret) or (
        settings.REQUIRE_MFA_FOR_CLINICAL_ADMIN
        and user.role in (UserRole.DOCTOR, UserRole.ADMIN)
        and bool(user.mfa_secret)
    )
    if requires_mfa:
        challenge = create_mfa_challenge_token(user.id)
        log_phi_event(
            db,
            user=user,
            action="USER_MFA_CHALLENGE_ISSUED",
            entity_type="User",
            entity_id=user.id,
            request=request,
        )
        await db.commit()
        return {
            "access_token": None,
            "token_type": "bearer",
            "role": user.role,
            "user_id": user.id,
            "full_name": user.full_name,
            "email": user.email,
            "timezone": user.timezone,
            "mfa_required": True,
            "mfa_enabled": True,
            "mfa_challenge_token": challenge,
        }

    user.last_active_at = datetime.utcnow()
    log_phi_event(
        db,
        user=user,
        action="USER_LOGIN",
        entity_type="User",
        entity_id=user.id,
        request=request,
    )
    await db.commit()

    token = create_access_token({"sub": user.id, "role": user.role.value})
    return {
        "access_token": token,
        "token_type": "bearer",
        "role": user.role,
        "user_id": user.id,
        "full_name": user.full_name,
        "email": user.email,
        "timezone": user.timezone,
        "mfa_required": False,
        "mfa_enabled": bool(user.mfa_enabled),
    }


@router.post("/mfa/setup", response_model=MFASetupResponse)
async def setup_mfa(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    secret = generate_totp_secret()
    current_user.mfa_secret = secret
    log_phi_event(
        db,
        user=current_user,
        action="MFA_SETUP_INITIATED",
        entity_type="User",
        entity_id=current_user.id,
        request=request,
    )
    await db.commit()
    return MFASetupResponse(
        secret=secret,
        otpauth_uri=build_otpauth_uri(secret, current_user.email),
    )


@router.post("/mfa/verify")
async def enable_mfa(
    verify_in: MFAVerifyRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if not current_user.mfa_secret:
        raise HTTPException(status_code=400, detail="MFA setup has not been initiated.")
    if not verify_totp_code(current_user.mfa_secret, verify_in.code):
        raise HTTPException(status_code=400, detail="Invalid 6-digit MFA verification code.")
    current_user.mfa_enabled = True
    log_phi_event(
        db,
        user=current_user,
        action="MFA_ENABLED",
        entity_type="User",
        entity_id=current_user.id,
        request=request,
    )
    await db.commit()
    return {"message": "Multi-factor authentication enabled.", "mfa_enabled": True}


@router.post("/mfa/login-verify", response_model=Token)
async def verify_mfa_login(
    verify_in: MFALoginVerifyRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    try:
        payload = jwt.decode(
            verify_in.mfa_challenge_token,
            settings.SECRET_KEY,
            algorithms=[settings.ALGORITHM],
        )
        if payload.get("purpose") != "mfa_challenge":
            raise ValueError("Invalid challenge token purpose")
        user_id = payload.get("sub")
    except (JWTError, ValueError):
        raise HTTPException(status_code=401, detail="Invalid or expired MFA challenge token.")

    res = await db.execute(select(User).filter(User.id == user_id))
    user = res.scalars().first()
    if not user or not user.mfa_secret or not verify_totp_code(user.mfa_secret, verify_in.code):
        raise HTTPException(status_code=401, detail="Invalid MFA code.")

    user.last_active_at = datetime.utcnow()
    log_phi_event(
        db,
        user=user,
        action="USER_LOGIN_MFA",
        entity_type="User",
        entity_id=user.id,
        request=request,
    )
    await db.commit()

    token = create_access_token({"sub": user.id, "role": user.role.value})
    return {
        "access_token": token,
        "token_type": "bearer",
        "role": user.role,
        "user_id": user.id,
        "full_name": user.full_name,
        "email": user.email,
        "timezone": user.timezone,
        "mfa_required": False,
        "mfa_enabled": True,
    }


@router.post("/logout")
async def logout_session(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    log_phi_event(
        db,
        user=current_user,
        action="USER_LOGOUT",
        entity_type="User",
        entity_id=current_user.id,
        request=request,
    )
    await db.commit()
    return {"message": "Signed out cleanly."}


@router.get("/me", response_model=UserResponse)
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user
