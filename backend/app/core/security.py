from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any
import secrets
import uuid

import bcrypt
import jwt
import pyotp
import redis
from fastapi import HTTPException, UploadFile, status

from app.core.config import settings

# In-memory fallback if Redis is transiently unreachable
_memory_sessions: dict[str, float] = {}


def _get_redis() -> redis.Redis | None:
    try:
        client = redis.from_url(settings.REDIS_URL, decode_responses=True, socket_connect_timeout=1)
        client.ping()
        return client
    except Exception:
        return None


# ---------------- Password Hashing (bcrypt) ----------------
def hash_password(plain_password: str) -> str:
    return bcrypt.hashpw(plain_password.encode("utf-8"), bcrypt.gensalt(rounds=12)).decode("utf-8")


def verify_password(plain_password: str, password_hash: str) -> bool:
    try:
        return bcrypt.checkpw(plain_password.encode("utf-8"), password_hash.encode("utf-8"))
    except Exception:
        return False


# ---------------- TOTP MFA (Doctors & Admins) ----------------
def generate_mfa_secret() -> str:
    return pyotp.random_base32()


def get_mfa_provisioning_uri(secret: str, email: str) -> str:
    return pyotp.TOTP(secret).provisioning_uri(name=email, issuer_name="US Telemedicine")


def verify_mfa_code(secret: str, code: str) -> bool:
    if not secret or not code:
        return False
    totp = pyotp.TOTP(secret)
    return bool(totp.verify(code.strip(), valid_window=1))


# ---------------- JWT & HIPAA 15-Minute Idle Session Tracker ----------------
def create_access_token(
    *,
    user_id: str,
    role: str,
    mfa_verified: bool = True,
    token_type: str = "access",
    expires_minutes: int | None = None,
) -> tuple[str, str]:
    now = datetime.now(timezone.utc)
    jti = secrets.token_hex(16)
    exp_delta = timedelta(minutes=expires_minutes or settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    payload: dict[str, Any] = {
        "sub": user_id,
        "role": role,
        "mfa_verified": mfa_verified,
        "type": token_type,
        "jti": jti,
        "iat": int(now.timestamp()),
        "exp": int((now + exp_delta).timestamp()),
    }
    encoded = jwt.encode(payload, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)
    if token_type == "access":
        touch_session(jti)
    return encoded, jti


def decode_token(token: str) -> dict[str, Any]:
    try:
        return jwt.decode(token, settings.JWT_SECRET_KEY, algorithms=[settings.JWT_ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session expired. Please sign in again.",
        )
    except jwt.InvalidTokenError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication credentials.",
        )


def touch_session(jti: str) -> None:
    now_ts = datetime.now(timezone.utc).timestamp()
    ttl_seconds = settings.HIPAA_IDLE_TIMEOUT_MINUTES * 60
    r = _get_redis()
    if r is not None:
        r.setex(f"hipaa:session:{jti}", ttl_seconds, str(now_ts))
    else:
        _memory_sessions[jti] = now_ts


def is_session_active(jti: str) -> bool:
    r = _get_redis()
    if r is not None:
        return r.exists(f"hipaa:session:{jti}") == 1
    last_seen = _memory_sessions.get(jti)
    if last_seen is None:
        return False
    elapsed = datetime.now(timezone.utc).timestamp() - last_seen
    return elapsed <= (settings.HIPAA_IDLE_TIMEOUT_MINUTES * 60)


def revoke_session(jti: str) -> None:
    r = _get_redis()
    if r is not None:
        r.delete(f"hipaa:session:{jti}")
    _memory_sessions.pop(jti, None)


# ---------------- Magic-Byte Private File Upload Validation ----------------
MAGIC_SIGNATURES: dict[str, tuple[str, str]] = {
    "pdf": ("application/pdf", ".pdf"),
    "jpg": ("image/jpeg", ".jpg"),
    "png": ("image/png", ".png"),
    "webp": ("image/webp", ".webp"),
}


def detect_magic_type(header_bytes: bytes) -> str | None:
    if header_bytes.startswith(b"%PDF-"):
        return "pdf"
    if header_bytes.startswith(b"\xff\xd8\xff"):
        return "jpg"
    if header_bytes.startswith(b"\x89PNG\r\n\x1a\n"):
        return "png"
    if len(header_bytes) >= 12 and header_bytes[:4] == b"RIFF" and header_bytes[8:12] == b"WEBP":
        return "webp"
    return None


async def validate_and_save_upload(
    file: UploadFile,
    category: str,
    allowed_types: tuple[str, ...] = ("pdf", "jpg", "png"),
) -> dict[str, Any]:
    allowed_categories = {"licenses", "insurance", "photo_ids", "labs", "prescriptions"}
    if category not in allowed_categories:
        raise HTTPException(status_code=400, detail="Invalid upload category.")

    raw = await file.read()
    if not raw:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")
    if len(raw) > settings.MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="File exceeds 10 MB HIPAA upload limit.")

    detected = detect_magic_type(raw[:16])
    if detected not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported or mismatched file signature. Allowed: {', '.join(t.upper() for t in allowed_types)}.",
        )

    mime_type, ext = MAGIC_SIGNATURES[detected]
    target_dir: Path = settings.UPLOAD_ROOT / category
    target_dir.mkdir(parents=True, exist_ok=True)
    safe_name = f"{uuid.uuid4().hex}{ext}"
    full_path = target_dir / safe_name
    full_path.write_bytes(raw)

    return {
        "relative_path": f"{category}/{safe_name}",
        "filename": safe_name,
        "original_filename": Path(file.filename or f"upload{ext}").name,
        "mime_type": mime_type,
        "size_bytes": len(raw),
    }