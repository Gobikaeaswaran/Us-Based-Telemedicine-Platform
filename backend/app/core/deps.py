from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.audit import record_audit_event
from app.core.database import get_db
from app.core.security import decode_token, is_session_active, touch_session

bearer_scheme = HTTPBearer(auto_error=False)


def get_current_user(
    request: Request,
    creds: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
):
    from app.models.user import User

    if creds is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Authentication required.")

    payload = decode_token(creds.credentials)
    if payload.get("type") != "access":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token type.")

    user_id = payload.get("sub")
    role = payload.get("role")
    jti = payload.get("jti")

    if not user_id or not jti:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Malformed session token.")

    if role in ("doctor", "admin") and not payload.get("mfa_verified", False):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="MFA verification required.")

    if not is_session_active(jti):
        try:
            record_audit_event(
                db,
                action="SESSION_TIMEOUT_LOGOUT",
                resource_type="auth_session",
                resource_id=jti,
                actor_user_id=user_id,
                actor_role=role,
                ip_address=request.client.host if request.client else None,
                details={"reason": "hipaa_15min_inactivity_timeout"},
            )
        except Exception:
            pass
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="HIPAA 15-minute inactivity timeout reached. Please sign in again.",
        )

    user = db.get(User, user_id)
    if not user or not user.is_active:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User account unavailable.")

    touch_session(jti)
    request.state.session_jti = jti
    return user


def require_roles(*allowed_roles: str):
    def _guard(current_user=Depends(get_current_user)):
        if current_user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access restricted to: {', '.join(allowed_roles)}.",
            )
        return current_user

    return _guard