from typing import Optional, Tuple
from fastapi import Request
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.all_models import AuditLog, User


def extract_client_meta(request: Optional[Request]) -> Tuple[Optional[str], Optional[str]]:
    if request is None:
        return None, None
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        ip = forwarded.split(",")[0].strip()[:64]
    elif request.client:
        ip = (request.client.host or "")[:64] or None
    else:
        ip = None
    ua = (request.headers.get("user-agent") or "")[:255] or None
    return ip, ua


def log_phi_event(
    db: AsyncSession,
    *,
    user: Optional[User],
    action: str,
    entity_type: str,
    entity_id: str,
    request: Optional[Request] = None,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None,
    details: Optional[str] = None,
) -> AuditLog:
    """Append a HIPAA PHI access/mutation event to audit_logs without logging raw PHI values."""
    req_ip, req_ua = extract_client_meta(request)
    entry = AuditLog(
        user_id=user.id if user else None,
        user_role=user.role.value if user and getattr(user, "role", None) else None,
        action=action,
        entity_type=entity_type,
        entity_id=str(entity_id),
        ip_address=ip_address or req_ip,
        user_agent=user_agent or req_ua,
        details=details,
    )
    db.add(entry)
    return entry
