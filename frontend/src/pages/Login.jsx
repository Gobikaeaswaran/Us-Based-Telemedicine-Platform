import React, { useState } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import api from '../services/api';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FileHeart,
  Lock,
  Mail,
  PhoneCall,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  Video,
} from 'lucide-react';

const DEMO_ACCOUNTS = {
  'patient@telemed.com': {
    access_token: 'demo_token_patient',
    role: 'patient',
    user_id: 'pat_2841',
    full_name: 'Alex Rivera',
    email: 'patient@telemed.com',
    password: 'Patient@123',
    label: 'Patient',
    subtitle: 'Alex Rivera',
  },
  'dr.sharma@telemed.com': {
    access_token: 'demo_token_doctor',
    role: 'doctor',
    user_id: 'doc_102',
    full_name: 'Dr. Priya Sharma, MD',
    email: 'dr.sharma@telemed.com',
    password: 'Doctor@123',
    label: 'Physician',
    subtitle: 'Dr. Priya Sharma, MD',
  },
  'nurse@telemed.com': {
    access_token: 'demo_token_nurse',
    role: 'nurse',
    user_id: 'nur_301',
    full_name: 'Marcus Vance, RN',
    email: 'nurse@telemed.com',
    password: 'Nurse@123',
    label: 'Triage Nurse',
    subtitle: 'Marcus Vance, RN',
  },
  'pharmacist@telemed.com': {
    access_token: 'demo_token_pharmacist',
    role: 'pharmacist',
    user_id: 'phr_401',
    full_name: 'David Patel, PharmD',
    email: 'pharmacist@telemed.com',
    password: 'Pharma@123',
    label: 'Pharmacist',
    subtitle: 'David Patel, PharmD',
  },
  'lab@telemed.com': {
    access_token: 'demo_token_lab',
    role: 'lab_scientist',
    user_id: 'lab_501',
    full_name: 'Dr. Maya Lin, MLS',
    email: 'lab@telemed.com',
    password: 'Lab@123',
    label: 'Lab Scientist',
    subtitle: 'Dr. Maya Lin, MLS',
  },
  'auditor@telemed.com': {
    access_token: 'demo_token_auditor',
    role: 'auditor',
    user_id: 'aud_601',
    full_name: 'Audrey Grant',
    email: 'auditor@telemed.com',
    password: 'Auditor@123',
    label: 'Auditor',
    subtitle: 'Audrey Grant',
  },
  'admin@telemed.com': {
    access_token: 'demo_token_admin',
    role: 'admin',
    user_id: 'adm_001',
    full_name: 'Sarah Chen, MHA',
    email: 'admin@telemed.com',
    password: 'Admin@123',
    label: 'Admin',
    subtitle: 'Sarah Chen, MHA',
  },
};

const ROLE_ROUTES = {
  patient: '/patient/dashboard',
  doctor: '/doctor/dashboard',
  nurse: '/nurse/dashboard',
  pharmacist: '/pharmacist/dashboard',
  lab_scientist: '/lab/dashboard',
  auditor: '/auditor/dashboard',
  admin: '/admin/dashboard',
};

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { loginUser } = useAuth();

  const [email, setEmail] = useState('dr.sharma@telemed.com');
  const [password, setPassword] = useState('Doctor@123');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSuccessfulAuth = (authData) => {
    loginUser(authData);
    const requestedPage = location.state?.from;
    const patientCanContinue =
      authData.role === 'patient' && requestedPage?.startsWith('/patient/');
    const dashboard = ROLE_ROUTES[authData.role] || '/patient/dashboard';
    navigate(patientCanContinue ? requestedPage : dashboard, { replace: true });
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await api.post('/auth/login', {
        email,
        password,
      });
      handleSuccessfulAuth(res.data);
    } catch (err) {
      const rawDetail = err.response?.data?.detail;
      const formattedDetail = Array.isArray(rawDetail)
        ? rawDetail
            .map((item) => (item?.msg || '').replace(/^Value error,\s*/i, ''))
            .filter(Boolean)
            .join('. ')
        : typeof rawDetail === 'string'
          ? rawDetail
          : '';
      const isServerUnreachable =
        !err.response || (err.response.status >= 500 && !formattedDetail);

      if (isServerUnreachable) {
        const normalizedEmail = email.trim().toLowerCase();
        try {
          const savedAccounts = JSON.parse(
            localStorage.getItem('telemed_demo_accounts') || '{}'
          );
          const matched =
            savedAccounts[normalizedEmail] || DEMO_ACCOUNTS[normalizedEmail];
          if (matched) {
            if (matched.password && matched.password !== password) {
              setError('Incorrect email or password.');
              return;
            }
            handleSuccessfulAuth(matched);
            return;
          }
        } catch {
          // Fall through to error message
        }
      }

      setError(
        formattedDetail ||
          (isServerUnreachable
            ? 'Backend server is unreachable on port 8000, and no local account was found for this email. Start the FastAPI backend, Register a new account, or use Quick Demo Portals below.'
            : 'Could not sign in. Please check your credentials and try again.')
      );
      console.error('Failed to sign in', err);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemoAccount = (account) => {
    setEmail(account.email);
    setPassword(account.password);
    handleSuccessfulAuth(account);
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-[46%_54%] bg-[#F4F7FA] font-sans text-slate-800 antialiased">
      {/* Left Deep Midnight Navy Clinical Panel */}
      <aside className="hidden lg:flex flex-col justify-between bg-[#041329] text-white p-10 relative overflow-hidden">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#1D5CE5]/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-blue-400/10 blur-3xl" />

        {/* Top Brand + Home */}
        <div className="relative flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-[#1D5CE5] flex items-center justify-center text-white shadow-sm">
              <Activity className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <span className="text-lg font-black tracking-tight text-white block leading-tight">
                TeleMed<span className="text-blue-400">Care</span>
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-blue-300">
                Clinical Command &amp; Care Hub
              </span>
            </div>
          </div>

          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/15"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Home</span>
          </Link>
        </div>

        {/* Center Highlight Content */}
        <div className="relative space-y-6 my-auto py-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-500/10 px-3.5 py-1.5 text-xs font-bold text-blue-200">
            <ShieldCheck className="h-4 w-4 text-blue-400" />
            <span>HL7 FHIR R4 · Care that stays connected</span>
          </div>

          <div>
            <h1 className="max-w-lg text-3xl font-black leading-tight tracking-tight text-white">
              Your next step in clinical command &amp; patient care starts here.
            </h1>
            <p className="mt-3 max-w-lg text-sm leading-6 text-slate-300">
              Sign in to manage consultations, nurse triage queues, e-prescription validation, diagnostic lab uploads, and compliance audits in one connected hub.
            </p>
          </div>

          <div className="space-y-3">
            {[
              {
                icon: Video,
                title: 'Convenient video visits & triage',
                detail: 'Connect patients, physicians, and triage nurses in real time.',
              },
              {
                icon: FileHeart,
                title: 'Prescriptions & lab reports in one place',
                detail: 'Validated Rx slips, CBC/radiology uploads, and timelines stay synced.',
              },
              {
                icon: CheckCircle2,
                title: 'Role-based clinical access',
                detail: 'Dedicated workspaces for Patients, Doctors, Nurses, Pharmacy, Lab & Audit.',
              },
            ].map(({ icon: Icon, title, detail }) => (
              <div
                key={title}
                className="flex items-center gap-3.5 rounded-2xl border border-white/10 bg-[#081C3A] p-4"
              >
                <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-[#1D5CE5]/20 border border-blue-400/30 text-blue-400">
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-bold text-white">{title}</p>
                  <p className="mt-0.5 text-xs text-slate-400">{detail}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Emergency / Kiosk Quick Card */}
          <div className="rounded-2xl border border-amber-400/25 bg-amber-500/10 p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs text-amber-200">
              <PhoneCall className="h-4 w-4 text-amber-300 shrink-0" />
              <span>Emergency: Dial 911 · Crisis: 988 · Dispatch: 1-800-555-0199</span>
            </div>
            <Link
              to="/kiosk"
              className="rounded-lg bg-white/10 hover:bg-white/20 px-3 py-1.5 text-[11px] font-bold text-white shrink-0 transition"
            >
              Patient Kiosk
            </Link>
          </div>
        </div>

        {/* Bottom Footer */}
        <div className="relative flex items-center justify-between border-t border-white/10 pt-4 text-[11px] text-slate-400">
          <span>TeleMedCare US · HealthConnect</span>
          <span>HIPAA Compliant • HITECH Act • HL7 FHIR R4</span>
        </div>
      </aside>

      {/* Right Column: Top Utility Bar + Centered Auth Card */}
      <div className="flex flex-col min-h-screen">
        <header className="bg-white lg:bg-transparent border-b border-slate-200/80 lg:border-b-0 px-6 sm:px-10 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-2.5 lg:hidden">
            <div className="w-8 h-8 rounded-lg bg-[#1D5CE5] flex items-center justify-center text-white shadow-xs">
              <Activity className="w-5 h-5 stroke-[2.5]" />
            </div>
            <span className="text-lg font-black text-slate-900 tracking-tight">
              TeleMed<span className="text-[#1D5CE5]">Care</span>
            </span>
          </div>

          <span className="hidden lg:inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <Lock className="h-3.5 w-3.5 text-[#1D5CE5]" />
            Secure Role-Based Sign In
          </span>

          <div className="flex items-center space-x-3">
            <Link
              to="/kiosk"
              className="text-xs sm:text-sm font-semibold text-slate-600 hover:text-[#1D5CE5] transition-colors"
            >
              Check-In Kiosk
            </Link>
            <Link
              to="/register"
              className="bg-[#1D5CE5] hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all shadow-xs"
            >
              Register
            </Link>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
          <div className="mx-auto w-full max-w-[500px] rounded-3xl border border-slate-200/90 bg-white p-7 shadow-[0_12px_40px_rgba(15,23,42,0.06)] sm:p-8">
            <div className="text-center mb-6">
              <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-[#1D5CE5] bg-blue-50 border border-blue-100 px-3 py-1 rounded-full mb-2.5">
                Clinical Command &amp; Patient Portal
              </span>
              <h1 className="text-2xl font-black text-slate-900 tracking-tight">Welcome Back</h1>
              <p className="text-xs text-slate-500 mt-1">
                Sign in with your credentials or select a demo role below
              </p>
            </div>

            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs flex items-center space-x-2">
                <ShieldAlert className="w-4 h-4 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  EMAIL ADDRESS
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="dr.sharma@telemed.com"
                    className="w-full pl-10 pr-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1D5CE5]/25 focus:border-[#1D5CE5] transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  PASSWORD
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1D5CE5]/25 focus:border-[#1D5CE5] transition-all"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-[#1D5CE5] hover:bg-blue-700 disabled:opacity-60 text-white rounded-xl font-bold text-sm transition-all shadow-md shadow-blue-600/15 flex items-center justify-center gap-2 mt-2"
              >
                <span>{loading ? 'Signing In...' : 'Sign In'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            {/* Quick Demo Portals for All 7 Roles */}
            <div className="mt-7 pt-5 border-t border-slate-100">
              <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider text-center mb-3">
                QUICK DEMO PORTALS (ALL CLINICAL &amp; PATIENT ROLES)
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {Object.values(DEMO_ACCOUNTS).map((account) => {
                  const isSelected = email.toLowerCase() === account.email;
                  return (
                    <button
                      key={account.email}
                      type="button"
                      onClick={() => handleQuickDemoAccount(account)}
                      className={`py-2 px-2.5 rounded-xl text-left border transition-all active:scale-95 ${
                        isSelected
                          ? 'bg-blue-50 border-[#1D5CE5] text-[#1D5CE5]'
                          : 'bg-slate-50/80 hover:bg-blue-50/60 border-slate-200 hover:border-blue-300 text-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        <UserCheck className="w-3.5 h-3.5 text-[#1D5CE5] shrink-0" />
                        <span className="block text-xs font-bold truncate">{account.label}</span>
                      </div>
                      <span className="block text-[10px] text-slate-500 truncate mt-0.5">
                        {account.subtitle}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default Login;