import React, { Component, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { LanguageProvider } from './hooks/useLanguage';
import Login from './pages/Login';
import Register from './pages/Register';
import LandingPage from './pages/LandingPage';
import AdminExactDashboard from './pages/admin/AdminExactDashboard';
import DoctorExactDashboard from './pages/doctor/DoctorExactDashboard';
import DoctorProfile from './pages/doctor/DoctorProfile';
import NurseDashboard from './pages/nurse/NurseDashboard.jsx';
import PharmacistDashboard from './pages/pharmacist/PharmacistDashboard.jsx';
import LabDashboard from './pages/lab/LabDashboard.jsx';
import AuditorDashboard from './pages/auditor/AuditorDashboard.jsx';
import PatientExactDashboard from './pages/patient/PatientExactDashboard';
import FindDoctors from './pages/patient/FindDoctors';
import Checkout from './pages/patient/Checkout';
import Appointments from './pages/patient/Appointments';
import PatientPrescriptions from './pages/patient/Prescriptions';
import PatientRecords from './pages/patient/HealthRecords';
import ConsultationRoom from './pages/ConsultationRoom';
import TopHeader from './components/TopHeader';
import Sidebar from './components/Sidebar';

const PORTAL_LINKS = [
  { label: 'Landing', path: '/' },
  { label: 'Emergency Hub / Login', path: '/login' },
  { label: 'Doctor Portal', path: '/doctor/dashboard' },
  { label: 'Nurse Portal', path: '/nurse/dashboard' },
  { label: 'Check-In Kiosk', path: '/kiosk' },
  { label: 'Pharmacist Portal', path: '/pharmacist/dashboard' },
  { label: 'Lab Portal', path: '/lab/dashboard' },
  { label: 'Auditor Portal', path: '/auditor/dashboard' },
  { label: 'Patient Portal', path: '/patient/dashboard' },
  { label: 'Admin Portal', path: '/admin/dashboard' },
];

const ROLE_DASHBOARDS = {
  admin: '/admin/dashboard',
  doctor: '/doctor/dashboard',
  nurse: '/nurse/dashboard',
  pharmacist: '/pharmacist/dashboard',
  lab_scientist: '/lab/dashboard',
  lab: '/lab/dashboard',
  auditor: '/auditor/dashboard',
  patient: '/patient/dashboard',
};

const dashboardForRole = (role) => ROLE_DASHBOARDS[(role || '').toLowerCase()] || '/login';

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, errorMessage: error?.message || 'Unexpected render error' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-100 p-6">
          <div className="max-w-lg w-full rounded-2xl bg-white border border-red-200 p-6 shadow-sm">
            <h2 className="text-lg font-extrabold text-red-700">Portal Render Error</h2>
            <p className="text-xs text-slate-600 mt-2 font-mono bg-slate-50 p-3 rounded-xl border border-slate-200">
              {this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, errorMessage: '' });
                window.location.href = '/';
              }}
              className="mt-4 rounded-xl bg-[#1D5CE5] px-4 py-2 text-xs font-bold text-white"
            >
              Back to Landing Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function FullWebsiteShell({ children, onLogout }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const usesNurseTheme = [
    '/admin/dashboard',
    '/patient/dashboard',
    '/doctor/dashboard',
    '/login',
    '/register',
  ].includes(location.pathname);
  const isLandingPage = location.pathname === '/';

  return (
    <div className={`min-h-screen flex flex-col bg-[#F4F7FA] ${usesNurseTheme ? 'hc-reference-theme' : ''}`}>
      <div className="bg-[#1C0D36] text-white px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs border-b border-white/10">
        <div className="flex items-center gap-2 font-bold">
          <span className="inline-block h-2 w-2 rounded-full bg-emerald-400" />
          <span>HealthConnect · Full Multi-Portal Suite</span>
          <span className="hidden sm:inline text-purple-200/80 font-normal">
            · HL7 FHIR R4 · HIPAA 2026
          </span>
        </div>

        {!isLandingPage && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSwitcherOpen((prev) => !prev)}
              className="rounded-lg bg-white/10 hover:bg-white/20 px-3 py-1 font-semibold transition"
            >
              {switcherOpen ? 'Hide All Portals' : 'Switch Portal'}
            </button>
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 px-3 py-1 font-semibold transition"
              >
                Sign Out
              </button>
            )}
          </div>
        )}
      </div>

      {!isLandingPage && switcherOpen && (
        <div className="bg-[#27144A] text-white px-4 py-2.5 flex flex-wrap gap-1.5 border-b border-white/10">
          {PORTAL_LINKS.map((item) => {
            const active = location.pathname === item.path;
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => {
                  navigate(item.path);
                  setSwitcherOpen(false);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  active
                    ? 'bg-[#1D5CE5] text-white'
                    : 'bg-white/5 text-purple-100 hover:bg-white/15'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      )}

      <div className="flex-1 min-h-0">{children}</div>
    </div>
  );
}

const AuthLoading = () => (
  <div className="min-h-screen flex items-center justify-center bg-[#F4F7FA] text-sm font-semibold text-slate-600">
    Loading your secure portal...
  </div>
);

const ProtectedRoute = ({ allowedRoles, children }) => {
  const { user, loading } = useAuth();

  if (loading) return <AuthLoading />;
  if (!user) return <Navigate to="/login" replace />;

  const currentRole = (user.role || '').toLowerCase();
  const normalizedAllowed = allowedRoles.map((r) => r.toLowerCase());
  if (!normalizedAllowed.includes(currentRole)) {
    return <Navigate to={dashboardForRole(currentRole)} replace />;
  }

  return children;
};

const PatientPage = ({ children }) => (
  <div className="h-screen overflow-hidden bg-[#F4F7FA] flex flex-col">
    <TopHeader portalTitle="HealthConnect" roleLabel="Patient" />
    <div className="flex flex-1 min-h-0 overflow-hidden">
      <Sidebar activeRole="patient" />
      <main className="min-w-0 flex-1 min-h-0 overflow-y-auto">{children}</main>
    </div>
  </div>
);

function AppContent() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    if (logout) logout();
    navigate('/login', { replace: true });
  };

  return (
    <FullWebsiteShell onLogout={handleLogout}>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/kiosk" element={<NurseDashboard defaultTab="kiosk" onLogout={handleLogout} />} />

        {/* Admin */}
        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminExactDashboard onLogout={handleLogout} />
            </ProtectedRoute>
          }
        />
        <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />

        {/* Doctor / Physician */}
        <Route
          path="/doctor/dashboard"
          element={
            <ProtectedRoute allowedRoles={['doctor', 'admin']}>
              <DoctorExactDashboard onLogout={handleLogout} />
            </ProtectedRoute>
          }
        />
        <Route path="/doctor" element={<Navigate to="/doctor/dashboard" replace />} />
        <Route
          path="/doctor/profile"
          element={
            <ProtectedRoute allowedRoles={['doctor', 'admin']}>
              <DoctorProfile />
            </ProtectedRoute>
          }
        />

        {/* Triage Nurse */}
        <Route
          path="/nurse/dashboard"
          element={
            <ProtectedRoute allowedRoles={['nurse', 'admin']}>
              <NurseDashboard onLogout={handleLogout} />
            </ProtectedRoute>
          }
        />
        <Route path="/nurse" element={<Navigate to="/nurse/dashboard" replace />} />

        {/* Pharmacist */}
        <Route
          path="/pharmacist/dashboard"
          element={
            <ProtectedRoute allowedRoles={['pharmacist', 'admin']}>
              <PharmacistDashboard onLogout={handleLogout} />
            </ProtectedRoute>
          }
        />
        <Route path="/pharmacist" element={<Navigate to="/pharmacist/dashboard" replace />} />

        {/* Medical Laboratory Scientist */}
        <Route
          path="/lab/dashboard"
          element={
            <ProtectedRoute allowedRoles={['lab_scientist', 'lab', 'admin']}>
              <LabDashboard onLogout={handleLogout} />
            </ProtectedRoute>
          }
        />
        <Route path="/lab" element={<Navigate to="/lab/dashboard" replace />} />

        {/* Compliance Auditor */}
        <Route
          path="/auditor/dashboard"
          element={
            <ProtectedRoute allowedRoles={['auditor', 'admin']}>
              <AuditorDashboard onLogout={handleLogout} />
            </ProtectedRoute>
          }
        />
        <Route path="/auditor" element={<Navigate to="/auditor/dashboard" replace />} />

        {/* Patient */}
        <Route
          path="/patient/dashboard"
          element={
            <ProtectedRoute allowedRoles={['patient', 'admin']}>
              <PatientExactDashboard onLogout={handleLogout} />
            </ProtectedRoute>
          }
        />
        <Route path="/patient" element={<Navigate to="/patient/dashboard" replace />} />
        <Route
          path="/patient/find-doctors"
          element={
            <ProtectedRoute allowedRoles={['patient', 'admin']}>
              <FindDoctors />
            </ProtectedRoute>
          }
        />
        <Route
          path="/patient/appointments"
          element={
            <ProtectedRoute allowedRoles={['patient', 'admin']}>
              <PatientPage><Appointments /></PatientPage>
            </ProtectedRoute>
          }
        />
        <Route
          path="/patient/prescriptions"
          element={
            <ProtectedRoute allowedRoles={['patient', 'admin']}>
              <PatientPage><PatientPrescriptions /></PatientPage>
            </ProtectedRoute>
          }
        />
        <Route
          path="/patient/records"
          element={
            <ProtectedRoute allowedRoles={['patient', 'admin']}>
              <PatientPage><PatientRecords /></PatientPage>
            </ProtectedRoute>
          }
        />
        <Route
          path="/patient/checkout"
          element={
            <ProtectedRoute allowedRoles={['patient', 'admin']}>
              <Checkout />
            </ProtectedRoute>
          }
        />
        <Route
          path="/patient/checkout/:appointmentId"
          element={
            <ProtectedRoute allowedRoles={['patient', 'admin']}>
              <Checkout />
            </ProtectedRoute>
          }
        />

        {/* Consultation Room */}
        <Route
          path="/consultation/:appointmentId"
          element={
            <ProtectedRoute allowedRoles={['patient', 'doctor', 'nurse', 'admin']}>
              <ConsultationRoom />
            </ProtectedRoute>
          }
        />
        <Route
          path="/consultation"
          element={
            <ProtectedRoute allowedRoles={['patient', 'doctor', 'nurse', 'admin']}>
              <ConsultationRoom />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </FullWebsiteShell>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <LanguageProvider>
          <BrowserRouter>
            <AppContent />
          </BrowserRouter>
        </LanguageProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;