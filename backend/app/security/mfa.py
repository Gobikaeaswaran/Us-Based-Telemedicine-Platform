import base64
import hashlib
import hmac
import secrets
import struct
import time
from typing import Optional
from urllib.parse import quote


def generate_totp_secret(num_bytes: int = 20) -> str:
    raw = secrets.token_bytes(num_bytes)
    return base64.b32encode(raw).decode("ascii").rstrip("=")


def _hotp(secret: str, counter: int, digits: int = 6) -> str:
    normalized = secret.strip().upper().replace(" ", "")
    padding = "=" * ((8 - len(normalized) % 8) % 8)
    key = base64.b32decode(normalized + padding, casefold=True)
    msg = struct.pack(">Q", counter)
    digest = hmac.new(key, msg, hashlib.sha1).digest()
    offset = digest[-1] & 0x0F
    code_int = struct.unpack(">I", digest[offset:offset + 4])[0] & 0x7FFFFFFF
    return str(code_int % (10 ** digits)).zfill(digits)


def current_totp_code(secret: str, timestamp: Optional[float] = None, step: int = 30) -> str:
    ts = time.time() if timestamp is None else float(timestamp)
    counter = int(ts // step)
    return _hotp(secret, counter)


def build_otpauth_uri(secret: str, email: str, issuer: str = "TeleMedCare US") -> str:
    label = quote(f"{issuer}:{email}")
    issuer_q = quote(issuer)
    return f"otpauth://totp/{label}?secret={secret}&issuer={issuer_q}&algorithm=SHA1&digits=6&period=30"


def verify_totp_code(secret: str, code: str, window: int = 1, step: int = 30) -> bool:
    if not secret or not code:
        return False
    cleaned = code.strip().replace(" ", "")
    if not cleaned.isdigit() or len(cleaned) != 6:
        return False
    now_counter = int(time.time() // step)
    for offset in range(-window, window + 1):
        try:
            expected = _hotp(secret, now_counter + offset)
        except Exception:
            return False
        if hmac.compare_digest(expected, cleaned):
            return True
    return False
