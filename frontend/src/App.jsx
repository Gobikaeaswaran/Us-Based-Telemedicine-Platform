import React, { useEffect, useRef } from 'react';
import '@fontsource-variable/fraunces/full.css';
import '@fontsource-variable/fraunces/full-italic.css';
import '@fontsource-variable/instrument-sans/index.css';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion, useAnimationControls } from 'framer-motion';
import { AuthProvider, useAuth } from './context/AuthContext';
import HipaaIdleGuard from './components/HipaaIdleGuard';
import RedFlagModal from './components/RedFlagModal';
import LandingPage from './pages/LandingPage';
import AuthPage from './pages/AuthPage';
import PatientPortal from './pages/PatientPortal';
import DoctorPortal from './pages/DoctorPortal';
import AdminConsole from './pages/AdminConsole';

function ProtectedRoute({ allowedRoles, children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen bg-[#0C1B48] flex items-center justify-center font-mono text-xs uppercase tracking-[0.2em] text-[#EEF4FC]/70">
        Verifying HIPAA Session...
      </div>
    );
  }
  if (!user) return <Navigate to="/auth" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }
  return children;
}

/** A dark curtain that sweeps up over the viewport on every in-app route change. */
function RouteCurtain() {
  const { pathname } = useLocation();
  const controls = useAnimationControls();
  const prev = useRef(pathname);

  useEffect(() => {
    if (prev.current === pathname) return undefined;
    prev.current = pathname;
    let alive = true;
    (async () => {
      controls.set({ scaleY: 0, originY: 1 });
      await controls.start({ scaleY: 1, transition: { duration: 0.5, ease: [0.76, 0, 0.24, 1] } });
      if (!alive) return;
      controls.set({ originY: 0 });
      await controls.start({ scaleY: 0, transition: { duration: 0.7, delay: 0.08, ease: [0.76, 0, 0.24, 1] } });
    })();
    return () => {
      alive = false;
    };
  }, [pathname, controls]);

  return (
    <motion.div
      aria-hidden="true"
      initial={{ scaleY: 0, originY: 1 }}
      animate={controls}
      className="pointer-events-none fixed inset-0 z-[9999] bg-navy-950"
    />
  );
}

function AnimatedRoutes() {
  const location = useLocation();
  return (
    <>
      <RouteCurtain />
      <AnimatePresence mode="wait">
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { duration: 0.35 } }}
          exit={{ opacity: 0.99, transition: { duration: 0.5 } }}
        >
          <Routes location={location}>
            <Route path="/" element={<LandingPage />} />
            <Route path="/auth" element={<AuthPage />} />
            <Route
              path="/patient"
              element={
                <ProtectedRoute allowedRoles={['patient']}>
                  <PatientPortal />
                </ProtectedRoute>
              }
            />
            <Route
              path="/doctor"
              element={
                <ProtectedRoute allowedRoles={['doctor']}>
                  <DoctorPortal />
                </ProtectedRoute>
              }
            />
            <Route
              path="/internal-admin"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminConsole />
                </ProtectedRoute>
              }
            />
            <Route path="/admin" element={<Navigate to="/internal-admin" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </motion.div>
      </AnimatePresence>
    </>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <BrowserRouter>
          <HipaaIdleGuard />
          <RedFlagModal />
          <AnimatedRoutes />
        </BrowserRouter>
      </AuthProvider>
    </MotionConfig>
  );
}