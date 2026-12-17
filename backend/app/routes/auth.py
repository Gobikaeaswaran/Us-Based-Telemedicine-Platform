import secrets
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, EmailStr
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models.all_models import User

router = APIRouter(prefix="/auth", tags=["Auth & Email Verification"])


class VerifyEmailRequest(BaseModel):
    token: str | None = None
    email: EmailStr | None = None
    code: str | None = None


class ResendVerificationRequest(BaseModel):
    email: EmailStr


def issue_email_verification(user: User) -> tuple[str, str]:
    token = secrets.token_urlsafe(32)
    code = f"{secrets.randbelow(900000) + 100000:06d}"
    user.email_verification_token = token
    user.email_verification_code = code
    user.email_verification_expires_at = datetime.utcnow() + timedelta(hours=24)
    user.is_verified = False
    return token, code


@router.post("/verify-email")
def verify_email(payload: VerifyEmailRequest, db: Session = Depends(get_db)):
    user = None
    if payload.token:
        user = db.query(User).filter(User.email_verification_token == payload.token).first()
    elif payload.email and payload.code:
        user = (
            db.query(User)
            .filter(
                User.email == payload.email.strip().lower(),
                User.email_verification_code == payload.code.strip(),
            )
            .first()
        )

    if not user:
        raise HTTPException(status_code=400, detail="Invalid verification token or code.")

    if user.email_verification_expires_at and user.email_verification_expires_at < datetime.utcnow():
        raise HTTPException(status_code=400, detail="Verification token/code has expired. Please request a new one.")

    user.is_verified = True
    user.email_verification_token = None
    user.email_verification_code = None
    user.email_verification_expires_at = None
    db.commit()
    return {"verified": True, "email": user.email, "message": "Email verified successfully."}


@router.post("/resend-verification")
def resend_verification(payload: ResendVerificationRequest, db: Session = Depends(get_db)):
    normalized_email = payload.email.strip().lower()
    user = db.query(User).filter(User.email == normalized_email).first()
    if not user:
        # Avoid leaking account existence while keeping UX clear
        return {"sent": True, "message": "If an account exists for that email, a new verification link has been sent."}

    token, code = issue_email_verification(user)
    db.commit()
    # Connect your transactional mailer (Resend / SendGrid / SMTP) here;
    # in local dev, verify_url/code can be inspected in server logs or returned in non-prod.
    verify_link = f"http://localhost:3001/verify-email?token={token}"
    return {
        "sent": True,
        "message": "Verification link and 6-digit code sent to your email.",
        "dev_verify_link": verify_link,
        "dev_code": code,
    }