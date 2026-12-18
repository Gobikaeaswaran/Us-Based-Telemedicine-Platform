from datetime import datetime, timezone
import hashlib
import json
from typing import Any
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

GENESIS_HASH = "0" * 64


def compute_audit_hash(
    *,
    previous_hash: str,
    timestamp_iso: str,
    actor_user_id: str | None,
    actor_role: str | None,
    action: str,
    resource_type: str,
    resource_id: str | None,
    details_json: str,
) -> str:
    canonical = "|".join([
        previous_hash,
        timestamp_iso,
        actor_user_id or "",
        actor_role or "",
        action,
        resource_type,
        resource_id or "",
        details_json,
    ])
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


def record_audit_event(
    db: Session,
    *,
    action: str,
    resource_type: str,
    resource_id: str | None = None,
    actor_user_id: str | None = None,
    actor_role: str | None = None,
    ip_address: str | None = None,
    user_agent: str | None = None,
    details: dict[str, Any] | None = None,
    commit: bool = True,
):
    from app.models.audit import HipaaAuditLog

    last_row = db.execute(
        select(HipaaAuditLog).order_by(desc(HipaaAuditLog.sequence_num)).limit(1)
    ).scalar_one_or_none()

    prev_hash = last_row.record_hash if last_row else GENESIS_HASH
    next_seq = (last_row.sequence_num + 1) if last_row else 1
    now = datetime.now(timezone.utc)
    now_iso = now.isoformat()
    details_json = json.dumps(details or {}, sort_keys=True, default=str)

    rec_hash = compute_audit_hash(
        previous_hash=prev_hash,
        timestamp_iso=now_iso,
        actor_user_id=actor_user_id,
        actor_role=actor_role,
        action=action,
        resource_type=resource_type,
        resource_id=resource_id,
        details_json=details_json,
    )

    entry = HipaaAuditLog(
        sequence_num=next_seq,
        created_at=now,
        timestamp_iso=now_iso,
        actor_user_id=actor_user_id,
        actor_role=actor_role,
        action=action,
        resource_type=resource_type,
        resource_id=resource_id,
        ip_address=ip_address,
        user_agent=user_agent,
        details_json=details_json,
        previous_hash=prev_hash,
        record_hash=rec_hash,
    )
    db.add(entry)
    if commit:
        db.commit()
        db.refresh(entry)
    return entry


def verify_audit_chain(db: Session) -> dict[str, Any]:
    from app.models.audit import HipaaAuditLog

    rows = db.execute(select(HipaaAuditLog).order_by(HipaaAuditLog.sequence_num.asc())).scalars().all()
    expected_prev = GENESIS_HASH
    for row in rows:
        if row.previous_hash != expected_prev:
            return {"valid": False, "checked_records": len(rows), "broken_sequence": row.sequence_num}
        recomputed = compute_audit_hash(
            previous_hash=row.previous_hash,
            timestamp_iso=row.timestamp_iso,
            actor_user_id=row.actor_user_id,
            actor_role=row.actor_role,
            action=row.action,
            resource_type=row.resource_type,
            resource_id=row.resource_id,
            details_json=row.details_json,
        )
        if recomputed != row.record_hash:
            return {"valid": False, "checked_records": len(rows), "broken_sequence": row.sequence_num}
        expected_prev = row.record_hash

    return {"valid": True, "checked_records": len(rows), "broken_sequence": None}