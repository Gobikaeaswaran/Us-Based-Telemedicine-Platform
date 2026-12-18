# US Telemedicine Platform

A full-stack US online telemedicine marketplace connecting patients with state-licensed physicians across all 50 US states and D.C., featuring live HD video consultations, bilingual asynchronous care, clinical AI assistance, and a dedicated operations & compliance console.

## Core Modules

- **50-State Marketplace & Landing (`/`):** Live state-filtered verified doctor discovery, transparent upfront visit pricing ($69 Live HD Video / $29 Bilingual Async Express), and emergency 911/988 triage guidance.
- **Role-Based Authentication & MFA (`/auth`):** Separate Patient, Doctor, and Internal Admin roles with 2-step TOTP MFA for clinical and administrative accounts, plus an automated 15-minute HIPAA session inactivity guard (13-minute warning + keepalive).
- **Patient Portal (`/patient`):**
  - State-gated physician search, timezone-aware slot booking, and deterministic 911/988 red-flag screening.
  - Live waiting room check-in, video room launch, bilingual async messaging with photo uploads, signed US eRx PDF downloads, and HL7 FHIR R4 JSON export.
  - Daily recovery vitals tracking with clinical alerting, lab PDF upload with plain-language explainer, pharmacy preferences, insurance card upload, and photo ID verification.
- **Doctor Portal (`/doctor`):**
  - Daily queue & async inbox with KYC status tracking.
  - Split-view consultation room with embedded video (plus audio-only toggle), patient chart context, bilingual chat, 1-click AI Medical Scribe (SOAP note + ICD-10 codes), and doctor-only AI draft prescriptions with allergy/interaction checks before signing.
  - Multi-state medical license manager supporting per-state certificate uploads, fee configuration, and weekly availability.
- **Internal Admin Console (`/internal-admin`):**
  - Doctor KYC and per-state license certificate review queue.
  - Patient insurance card verification queue.
  - Platform revenue & commission summary.
  - Tamper-evident SHA-256 HIPAA audit ledger with 1-click chain integrity verification.

## Tech Stack

| Layer | Technologies |
|---|---|
| **Backend** | Python, FastAPI, SQLAlchemy, Pydantic, PostgreSQL 16, Redis 7 |
| **Frontend** | React 19, Vite, Tailwind CSS, Framer Motion, GSAP, Lenis, Lucide React |
| **Clinical & Compliance** | JWT + TOTP MFA, SHA-256 Audit Chaining, HL7 FHIR R4 Export, ReportLab eRx PDF, Google Gemini API (server-side only) |
| **Infrastructure** | Docker Compose (PostgreSQL on `:5434`, Redis on `:6381`) |

## Project Structure

```text
US-telemedicine/
|-- backend/
|   |-- app/                # FastAPI routers, models, schemas, services, and seeders
|   |-- tests/              # Backend test suite
|   |-- .env.example        # Backend environment variable template
|   `-- requirements.txt    # Python dependencies
|-- frontend/
|   |-- src/
|   |   |-- components/     # Landing sections, portal shell, HIPAA & safety modals, UI kit
|   |   |-- context/        # Auth & metadata state provider
|   |   |-- lib/            # API client and utilities
|   |   `-- pages/          # LandingPage, AuthPage, PatientPortal, DoctorPortal, AdminConsole
|   |-- package.json
|   `-- vite.config.js      # Dev server proxy (/api & /health -> http://127.0.0.1:8000)
|-- docker-compose.yml      # Local PostgreSQL + Redis services
`-- start-local.ps1         # Windows local startup helper
```

## Local Setup

### Prerequisites
- Docker Desktop (for PostgreSQL 16 & Redis 7)
- Python 3.11+
- Node.js 18+

### 1. Start Database & Cache
```bash
docker compose up -d
```

### 2. Configure Backend Environment
Copy the example file and fill in your local environment values:
```bash
cp backend/.env.example backend/.env
```

Key variables in `backend/.env`:
- `DATABASE_URL` - PostgreSQL connection string (default port `5434`)
- `REDIS_URL` - Redis connection string (default port `6381`)
- `JWT_SECRET_KEY` - Signing secret for access tokens
- `GEMINI_API_KEY` / `GEMINI_MODEL` - Server-side clinical AI features
- `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` - Payment configuration
- `VIDEO_PROVIDER` / `VIDEO_BASE_URL` - Video consultation provider settings

### 3. Install Dependencies & Run Backend (`:8000`)
```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# macOS / Linux:
# source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

API documentation is available at `http://127.0.0.1:8000/docs` and health check at `http://127.0.0.1:8000/health`.

### 4. Install Dependencies & Run Frontend (`:5173`)
```bash
cd frontend
npm install --legacy-peer-deps
npm run dev
```

Open `http://localhost:5173` in your browser. On Windows, after installing dependencies once, you can also launch the stack using `.\start-local.ps1`.

## Local Development Test Accounts

Seeded automatically for local testing (MFA codes are pre-populated in local development mode):

| Role | Email | Password | Notes |
|---|---|---|---|
| **Patient (TX)** | `patient@ustelemed.com` | `Patient@123` | Spanish preferred, Penicillin allergy |
| **Patient (Medicaid CA)** | `medicaid@ustelemed.com` | `Patient@123` | Medicaid no-show fee waiver |
| **Doctor (Verified, MFA)** | `dr.brooks@ustelemed.com` | `Doctor@123` | Licensed across 6 US states |
| **Doctor (Pending KYC, MFA)** | `dr.chen@ustelemed.com` | `Doctor@123` | Pending state license verification |
| **Internal Admin (MFA)** | `admin@ustelemed.com` | `Admin@123` | Full KYC, insurance, revenue & audit access |