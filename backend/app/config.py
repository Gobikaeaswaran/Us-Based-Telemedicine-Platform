from pydantic_settings import BaseSettings
from typing import List, Optional
import os


class Settings(BaseSettings):
    PROJECT_NAME: str = "TeleMedCare US Platform API"
    VERSION: str = "2.0.0"
    API_V1_STR: str = "/api/v1"

    # Hosting & Region (US HIPAA Deployment)
    ENVIRONMENT: str = os.getenv("ENVIRONMENT", "development")
    HOSTING_REGION: str = os.getenv("HOSTING_REGION", "us-east-1")
    ENFORCE_HTTPS: bool = os.getenv("ENFORCE_HTTPS", "false").lower() in ("true", "1")
    HSTS_MAX_AGE_SECONDS: int = int(os.getenv("HSTS_MAX_AGE_SECONDS", "31536000"))
    CORS_ORIGINS: str = os.getenv("CORS_ORIGINS", "http://localhost:3000,http://localhost:5173")

    # Security & HIPAA Session Controls
    SECRET_KEY: str = os.getenv("SECRET_KEY", "dev-only-change-before-us-production-key")
    PHI_ENCRYPTION_KEY: Optional[str] = os.getenv("PHI_ENCRYPTION_KEY", None)
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "15"))
    SESSION_INACTIVITY_TIMEOUT_MINUTES: int = int(os.getenv("SESSION_INACTIVITY_TIMEOUT_MINUTES", "15"))
    REQUIRE_MFA_FOR_CLINICAL_ADMIN: bool = os.getenv("REQUIRE_MFA_FOR_CLINICAL_ADMIN", "false").lower() in ("true", "1")

    # Database
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL",
        "sqlite+aiosqlite:///./telemedicine.db"
    )

    # Redis & Video Consultations (Provider-Agnostic HIPAA-Eligible Layer)
    REDIS_URL: Optional[str] = os.getenv("REDIS_URL", None)
    VIDEO_PROVIDER: str = os.getenv("VIDEO_PROVIDER", "webrtc_baa_ready")  # twilio | vonage | daily | webrtc_baa_ready
    VIDEO_ACCOUNT_SID: Optional[str] = os.getenv("VIDEO_ACCOUNT_SID", None)
    VIDEO_API_KEY: Optional[str] = os.getenv("VIDEO_API_KEY", None)
    VIDEO_API_SECRET: Optional[str] = os.getenv("VIDEO_API_SECRET", None)
    VIDEO_RECORDING_ENABLED: bool = os.getenv("VIDEO_RECORDING_ENABLED", "false").lower() in ("true", "1")
    VIDEO_FALLBACK_CLINIC_PHONE: str = os.getenv("VIDEO_FALLBACK_CLINIC_PHONE", "+1-800-555-0199")
    TURN_URLS: Optional[str] = os.getenv("TURN_URLS", None)
    TURN_USERNAME: Optional[str] = os.getenv("TURN_USERNAME", None)
    TURN_CREDENTIAL: Optional[str] = os.getenv("TURN_CREDENTIAL", None)

    # Stripe Payments (USD + HSA/FSA)
    STRIPE_PUBLISHABLE_KEY: str = os.getenv("STRIPE_PUBLISHABLE_KEY", "pk_test_placeholder_configure_in_env")
    STRIPE_SECRET_KEY: str = os.getenv("STRIPE_SECRET_KEY", "")
    STRIPE_WEBHOOK_SECRET: str = os.getenv("STRIPE_WEBHOOK_SECRET", "")
    ENABLE_MOCK_PAYMENT: bool = os.getenv("ENABLE_MOCK_PAYMENT", "true").lower() in ("true", "1")

    # e-Prescribing & Insurance Eligibility (Provider-Agnostic)
    ERX_PROVIDER: str = os.getenv("ERX_PROVIDER", "mock_erx")  # dosespot | surescripts | mock_erx
    ERX_API_KEY: Optional[str] = os.getenv("ERX_API_KEY", None)
    ALLOW_CONTROLLED_SUBSTANCES_ERX: bool = os.getenv("ALLOW_CONTROLLED_SUBSTANCES_ERX", "false").lower() in ("true", "1")
    INSURANCE_ELIGIBILITY_PROVIDER: str = os.getenv("INSURANCE_ELIGIBILITY_PROVIDER", "mock_clearinghouse")
    INSURANCE_ELIGIBILITY_API_KEY: Optional[str] = os.getenv("INSURANCE_ELIGIBILITY_API_KEY", None)

    # Storage & Retention
    UPLOAD_DIR: str = os.getenv("UPLOAD_DIR", "./uploads")
    DEFAULT_DATA_RETENTION_YEARS: int = int(os.getenv("DEFAULT_DATA_RETENTION_YEARS", "7"))

    # Automation & Notifications (PHI-free Email & SMS)
    SLOT_LOCK_TTL_MINUTES: int = int(os.getenv("SLOT_LOCK_TTL_MINUTES", "5"))
    SCHEDULER_POLL_SECONDS: int = int(os.getenv("SCHEDULER_POLL_SECONDS", "60"))
    ENABLE_BACKGROUND_SCHEDULER: bool = os.getenv("ENABLE_BACKGROUND_SCHEDULER", "true").lower() in ("true", "1")
    NOTIFICATION_PROVIDER: str = os.getenv("NOTIFICATION_PROVIDER", "console")
    EMAIL_PROVIDER: str = os.getenv("EMAIL_PROVIDER", "mock")
    SMTP_HOST: Optional[str] = os.getenv("SMTP_HOST", None)
    SMTP_PORT: int = int(os.getenv("SMTP_PORT", "587"))
    SMTP_USER: Optional[str] = os.getenv("SMTP_USER", None)
    SMTP_PASSWORD: Optional[str] = os.getenv("SMTP_PASSWORD", None)
    SMTP_FROM_EMAIL: str = os.getenv("SMTP_FROM_EMAIL", "noreply@telemedcare-us.example")
    SMTP_USE_TLS: bool = os.getenv("SMTP_USE_TLS", "true").lower() in ("true", "1")
    SMS_PROVIDER: str = os.getenv("SMS_PROVIDER", "mock")
    TWILIO_ACCOUNT_SID: Optional[str] = os.getenv("TWILIO_ACCOUNT_SID", None)
    TWILIO_AUTH_TOKEN: Optional[str] = os.getenv("TWILIO_AUTH_TOKEN", None)
    TWILIO_FROM_NUMBER: Optional[str] = os.getenv("TWILIO_FROM_NUMBER", None)
    NOTIFICATION_MAX_ATTEMPTS: int = int(os.getenv("NOTIFICATION_MAX_ATTEMPTS", "3"))
    NOTIFICATION_RETRY_DELAY_SECONDS: int = int(os.getenv("NOTIFICATION_RETRY_DELAY_SECONDS", "60"))

    # AI Agent (Backend-only LLM key; BAA required in production if PHI is sent)
    AI_API_KEY: Optional[str] = None
    GEMINI_API_KEY: Optional[str] = None
    OPENAI_API_KEY: Optional[str] = None
    AI_MODEL: str = "gemini-2.5-flash"
    AI_PROVIDER_URL: str = "https://generativelanguage.googleapis.com/v1beta/models"

    @property
    def resolved_ai_api_key(self) -> Optional[str]:
        return (self.AI_API_KEY or self.GEMINI_API_KEY or self.OPENAI_API_KEY or "").strip() or None

    @property
    def cors_origin_list(self) -> List[str]:
        raw = (self.CORS_ORIGINS or "").strip()
        if not raw:
            return ["http://localhost:3000"]
        return [item.strip() for item in raw.split(",") if item.strip()]

    class Config:
        env_file = (".env", "backend/.env")
        extra = "ignore"
        case_sensitive = True


settings = Settings()
