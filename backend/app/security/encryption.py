import base64
import hashlib
from typing import Optional
from cryptography.fernet import Fernet, InvalidToken
from app.config import settings


def _derive_fernet() -> Fernet:
    configured = (settings.PHI_ENCRYPTION_KEY or "").strip()
    if configured:
        try:
            return Fernet(configured.encode("utf-8"))
        except Exception:
            digest = hashlib.sha256(configured.encode("utf-8")).digest()
            return Fernet(base64.urlsafe_b64encode(digest))

    digest = hashlib.sha256(f"phi-at-rest:{settings.SECRET_KEY}".encode("utf-8")).digest()
    return Fernet(base64.urlsafe_b64encode(digest))


_ENCRYPTED_PREFIX = b"ENCv1:"


def encrypt_bytes(data: bytes) -> bytes:
    """Encrypt binary PHI payload (medical reports, insurance cards, IDs) at rest."""
    if not data:
        return data
    if data.startswith(_ENCRYPTED_PREFIX):
        return data
    token = _derive_fernet().encrypt(data)
    return _ENCRYPTED_PREFIX + token


def decrypt_bytes(data: bytes) -> bytes:
    """Decrypt binary PHI payload; transparently passes through legacy unencrypted bytes."""
    if not data or not data.startswith(_ENCRYPTED_PREFIX):
        return data
    payload = data[len(_ENCRYPTED_PREFIX):]
    try:
        return _derive_fernet().decrypt(payload)
    except InvalidToken:
        return data


def encrypt_text(value: Optional[str]) -> Optional[str]:
    if value is None or value == "":
        return value
    if value.startswith("ENCv1:"):
        return value
    token = _derive_fernet().encrypt(value.encode("utf-8")).decode("utf-8")
    return f"ENCv1:{token}"


def decrypt_text(value: Optional[str]) -> Optional[str]:
    if not value or not value.startswith("ENCv1:"):
        return value
    try:
        return _derive_fernet().decrypt(value[len("ENCv1:"):].encode("utf-8")).decode("utf-8")
    except InvalidToken:
        return value
