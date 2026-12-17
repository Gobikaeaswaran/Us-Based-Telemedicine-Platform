-- 1. Expand user roles to support all 6 portals
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE users ADD CONSTRAINT users_role_check
  CHECK (role IN ('patient', 'doctor', 'nurse', 'pharmacist', 'lab_scientist', 'auditor', 'admin'));

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS mrn VARCHAR(32) UNIQUE,
  ADD COLUMN IF NOT EXISTS designation VARCHAR(100),
  ADD COLUMN IF NOT EXISTS assigned_station VARCHAR(100);

-- 2. Triage & Check-In Queue (Nurse Portal & Patient Kiosk)
CREATE TABLE IF NOT EXISTS triage_queue (
  id SERIAL PRIMARY KEY,
  patient_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  acuity_level VARCHAR(20) CHECK (acuity_level IN ('NORMAL', 'URGENT', 'CRITICAL')),
  chief_complaint TEXT NOT NULL,
  blood_pressure VARCHAR(20),
  heart_rate INTEGER,
  spo2 INTEGER,
  status VARCHAR(30) DEFAULT 'WAITING',
  assigned_nurse_id INTEGER REFERENCES users(id),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Pharmacy Validation & Billing Fields on Prescriptions
ALTER TABLE prescriptions
  ADD COLUMN IF NOT EXISTS rx_code VARCHAR(32) UNIQUE,
  ADD COLUMN IF NOT EXISTS validation_status VARCHAR(30) DEFAULT 'PENDING',
  ADD COLUMN IF NOT EXISTS validated_by INTEGER REFERENCES users(id),
  ADD COLUMN IF NOT EXISTS medication_fee NUMERIC(10,2) DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS payment_status VARCHAR(20) DEFAULT 'UNPAID';

-- 4. Laboratory & Radiology Diagnostic Reports (Lab Scientist Portal)
CREATE TABLE IF NOT EXISTS lab_reports (
  id SERIAL PRIMARY KEY,
  patient_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  uploaded_by INTEGER REFERENCES users(id),
  report_title VARCHAR(150) NOT NULL,
  category VARCHAR(50) NOT NULL, -- 'Blood Test', 'Radiology', 'Pathology'
  file_url TEXT NOT NULL,
  fee_amount NUMERIC(10,2) DEFAULT 45.00,
  waiver_applied BOOLEAN DEFAULT FALSE,
  payment_status VARCHAR(20) DEFAULT 'UNPAID',
  clinical_notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 5. HIPAA / FHIR Compliance Audit Logs (Auditor Portal)
CREATE TABLE IF NOT EXISTS compliance_audit_logs (
  id SERIAL PRIMARY KEY,
  actor_id INTEGER REFERENCES users(id),
  actor_role VARCHAR(30),
  action_type VARCHAR(80) NOT NULL,
  target_mrn VARCHAR(32),
  details TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);