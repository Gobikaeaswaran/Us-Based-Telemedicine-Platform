from sqlalchemy import inspect
from sqlalchemy.engine import Connection


def _add_columns_if_missing(connection: Connection, table_name: str, new_columns: dict) -> None:
    if table_name not in inspect(connection).get_table_names():
        return
    columns = {column["name"] for column in inspect(connection).get_columns(table_name)}
    for name, column_type in new_columns.items():
        if name not in columns:
            connection.exec_driver_sql(
                f"ALTER TABLE {table_name} ADD COLUMN {name} {column_type}"
            )


def _add_user_columns(connection: Connection) -> None:
    _add_columns_if_missing(
        connection,
        "users",
        {
            "timezone": "VARCHAR(10) NOT NULL DEFAULT 'ET'",
            "mfa_enabled": "BOOLEAN NOT NULL DEFAULT FALSE",
            "mfa_secret": "VARCHAR(64)",
            "last_active_at": "TIMESTAMP",
        },
    )


def _add_doctor_registration_columns(connection: Connection) -> None:
    if "doctors" not in inspect(connection).get_table_names():
        return
    columns = {column["name"] for column in inspect(connection).get_columns("doctors")}
    gender_type = "gender" if connection.dialect.name == "postgresql" else "VARCHAR(6)"

    # Migrate legacy India column `license_council` -> `primary_licensing_board`
    if "license_council" in columns and "primary_licensing_board" not in columns:
        try:
            connection.exec_driver_sql(
                "ALTER TABLE doctors RENAME COLUMN license_council TO primary_licensing_board"
            )
            columns.remove("license_council")
            columns.add("primary_licensing_board")
        except Exception:
            connection.exec_driver_sql(
                "ALTER TABLE doctors ADD COLUMN primary_licensing_board VARCHAR(150) NOT NULL DEFAULT 'Pending State Medical Board verification'"
            )
            connection.exec_driver_sql(
                "UPDATE doctors SET primary_licensing_board = license_council WHERE license_council IS NOT NULL"
            )
            columns.add("primary_licensing_board")

    json_type = "JSON" if connection.dialect.name == "postgresql" else "TEXT"
    new_columns = {
        "date_of_birth": "DATE",
        "gender": gender_type,
        "passed_out_year": "INTEGER",
        "npi_number": "VARCHAR(20)",
        "primary_licensing_board": "VARCHAR(150) NOT NULL DEFAULT 'Pending State Medical Board verification'",
        "states_licensed": f"{json_type} NOT NULL DEFAULT '[]'",
        "state_licenses": f"{json_type} NOT NULL DEFAULT '[]'",
        "license_expiry": "DATE",
        "board_certification": "VARCHAR(200)",
        "dea_number": "VARCHAR(50)",
        "malpractice_insurance_doc": "VARCHAR(255)",
        "government_id_doc": "VARCHAR(255)",
    }

    for name, column_type in new_columns.items():
        if name not in columns:
            connection.exec_driver_sql(
                f"ALTER TABLE doctors ADD COLUMN {name} {column_type}"
            )


def _add_patient_registration_columns(connection: Connection) -> None:
    _add_columns_if_missing(
        connection,
        "patients",
        {
            "legal_name": "VARCHAR(150)",
            "sex_at_birth": "VARCHAR(30)",
            "height_cm": "FLOAT",
            "weight_kg": "FLOAT",
            "street_address": "VARCHAR(255)",
            "city": "VARCHAR(120)",
            "state": "VARCHAR(2)",
            "zip_code": "VARCHAR(10)",
            "timezone": "VARCHAR(10) NOT NULL DEFAULT 'ET'",
            "emergency_contact_relationship": "VARCHAR(60)",
            "current_medications": "TEXT",
            "past_surgeries": "TEXT",
            "family_history": "TEXT",
            "preferred_pharmacy_name": "VARCHAR(180)",
            "preferred_pharmacy_address": "VARCHAR(255)",
            "preferred_pharmacy_phone": "VARCHAR(25)",
            "preferred_pharmacy_ncpdp": "VARCHAR(30)",
            "is_minor": "BOOLEAN NOT NULL DEFAULT FALSE",
            "guardian_name": "VARCHAR(150)",
            "guardian_relationship": "VARCHAR(60)",
            "guardian_consent_signed": "BOOLEAN NOT NULL DEFAULT FALSE",
        },
    )


def _add_medical_record_columns(connection: Connection) -> None:
    _add_columns_if_missing(
        connection,
        "medical_records",
        {
            "hospital_name": "VARCHAR(200)",
            "doctor_name": "VARCHAR(150)",
            "report_date": "VARCHAR(20)",
            "notes": "TEXT",
            "original_filename": "VARCHAR(255)",
            "updated_at": "TIMESTAMP",
        },
    )


def _add_appointment_columns(connection: Connection) -> None:
    _add_columns_if_missing(
        connection,
        "appointments",
        {
            "patient_state": "VARCHAR(2)",
            "patient_timezone": "VARCHAR(10) NOT NULL DEFAULT 'ET'",
            "location_confirmed_at_call": "BOOLEAN NOT NULL DEFAULT FALSE",
            "call_confirmed_state": "VARCHAR(2)",
            "call_location_confirmed_at": "TIMESTAMP",
            "copay_amount_usd": "FLOAT",
            "reschedule_count": "INTEGER NOT NULL DEFAULT 0",
        },
    )


def _add_consultation_columns(connection: Connection) -> None:
    json_type = "JSON" if connection.dialect.name == "postgresql" else "TEXT"
    _add_columns_if_missing(
        connection,
        "consultations",
        {
            "video_provider": "VARCHAR(40) NOT NULL DEFAULT 'webrtc_baa_ready'",
            "waiting_room_status": "VARCHAR(30) NOT NULL DEFAULT 'not_joined'",
            "admitted_at": "TIMESTAMP",
            "admitted_by_doctor_id": "VARCHAR(36)",
            "recording_enabled": "BOOLEAN NOT NULL DEFAULT FALSE",
            "connection_check_passed": "BOOLEAN NOT NULL DEFAULT FALSE",
            "fallback_phone_used": "BOOLEAN NOT NULL DEFAULT FALSE",
            "fallback_phone_number": "VARCHAR(25)",
            "soap_subjective": "TEXT",
            "soap_objective": "TEXT",
            "soap_assessment": "TEXT",
            "soap_plan": "TEXT",
            "clinical_disposition": "VARCHAR(40) DEFAULT 'completed'",
            "referral_instructions": "TEXT",
            "icd10_codes": f"{json_type} NOT NULL DEFAULT '[]'",
            "cpt_codes": f"{json_type} NOT NULL DEFAULT '[]'",
            "is_locked": "BOOLEAN NOT NULL DEFAULT FALSE",
            "signed_at": "TIMESTAMP",
            "signed_by_doctor_id": "VARCHAR(36)",
        },
    )


def _add_prescription_payment_insurance_audit_columns(connection: Connection) -> None:
    json_type = "JSON" if connection.dialect.name == "postgresql" else "TEXT"
    _add_columns_if_missing(
        connection,
        "prescriptions",
        {
            "pharmacy_name": "VARCHAR(180)",
            "pharmacy_address": "VARCHAR(255)",
            "pharmacy_ncpdp": "VARCHAR(30)",
            "erx_provider": "VARCHAR(50) NOT NULL DEFAULT 'mock_erx'",
            "erx_transmission_id": "VARCHAR(120)",
            "erx_status": "VARCHAR(40) NOT NULL DEFAULT 'transmitted'",
            "is_controlled": "BOOLEAN NOT NULL DEFAULT FALSE",
            "refills": "INTEGER NOT NULL DEFAULT 0",
        },
    )
    _add_columns_if_missing(
        connection,
        "payments",
        {
            "patient_id": "VARCHAR(36)",
            "payment_type": "VARCHAR(30) NOT NULL DEFAULT 'visit'",
            "card_brand": "VARCHAR(30)",
            "is_hsa_fsa": "BOOLEAN NOT NULL DEFAULT FALSE",
            "refunded_amount": "FLOAT NOT NULL DEFAULT 0.0",
            "refunded_at": "TIMESTAMP",
            "refund_reason": "VARCHAR(255)",
            "superbill_number": "VARCHAR(60)",
        },
    )
    if "payments" in inspect(connection).get_table_names():
        connection.exec_driver_sql(
            "UPDATE payments SET currency = 'USD', payment_gateway = 'stripe' WHERE currency = 'INR' OR payment_gateway = 'razorpay'"
        )
    _add_columns_if_missing(
        connection,
        "patient_insurance_cards",
        {
            "plan_type": "VARCHAR(30) NOT NULL DEFAULT 'PPO'",
            "group_number": "VARCHAR(60)",
            "eligibility_status": "VARCHAR(30) NOT NULL DEFAULT 'not_checked'",
            "eligibility_checked_at": "TIMESTAMP",
            "eligibility_details_json": json_type,
        },
    )
    _add_columns_if_missing(
        connection,
        "audit_logs",
        {
            "user_role": "VARCHAR(30)",
            "ip_address": "VARCHAR(64)",
            "user_agent": "VARCHAR(255)",
        },
    )


def _add_notification_columns(connection: Connection) -> None:
    if "notifications" not in inspect(connection).get_table_names():
        return
    columns = {column["name"] for column in inspect(connection).get_columns("notifications")}
    new_columns = {
        "recipient_role": "VARCHAR(20)",
        "appointment_id": "VARCHAR(36)",
        "reminder_stage": "VARCHAR(60)",
        "idempotency_key": "VARCHAR(180)",
        "provider_name": "VARCHAR(50)",
        "provider_message_id": "VARCHAR(150)",
        "attempt_count": "INTEGER NOT NULL DEFAULT 0",
        "next_retry_at": "TIMESTAMP",
        "error_message": "TEXT",
        "sent_at": "TIMESTAMP",
        "failed_at": "TIMESTAMP",
    }

    for name, column_type in new_columns.items():
        if name not in columns:
            connection.exec_driver_sql(
                f"ALTER TABLE notifications ADD COLUMN {name} {column_type}"
            )

    indexes = {idx["name"] for idx in inspect(connection).get_indexes("notifications")}
    if "ix_notifications_idempotency_key" not in indexes:
        connection.exec_driver_sql(
            "CREATE UNIQUE INDEX IF NOT EXISTS ix_notifications_idempotency_key ON notifications (idempotency_key)"
        )


async def migrate_doctor_registration_columns(engine) -> None:
    """Idempotent schema migration for US telemedicine localization and HIPAA compliance."""
    async with engine.begin() as connection:
        await connection.run_sync(_add_user_columns)
        await connection.run_sync(_add_doctor_registration_columns)
        await connection.run_sync(_add_patient_registration_columns)
        await connection.run_sync(_add_medical_record_columns)
        await connection.run_sync(_add_appointment_columns)
        await connection.run_sync(_add_consultation_columns)
        await connection.run_sync(_add_prescription_payment_insurance_audit_columns)
        await connection.run_sync(_add_notification_columns)
