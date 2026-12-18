import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { Btn, C, SERIF } from './ui/kit';
import { EASE } from '../lib/fx';

const mmss = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

export default function HipaaIdleGuard() {
  const { user, meta, logout } = useAuth();
  const navigate = useNavigate();
  const authed = !!user;
  const limit = Math.round((meta?.hipaa_idle_timeout_minutes ?? 15) * 60);
  const warnAt = Math.round((meta?.hipaa_warning_minute ?? 13) * 60);
  const span = Math.max(1, limit - warnAt);

  const last = useRef(Date.now());
  const warnRef = useRef(false);
  const outRef = useRef(false);
  const [warning, setWarning] = useState(false);
  const [remaining, setRemaining] = useState(limit);
  const [busy, setBusy] = useState(false);

  const setWarn = useCallback((v) => {
    warnRef.current = v;
    setWarning(v);
  }, []);

  useEffect(() => {
    if (!authed) {
      setWarn(false);
      outRef.current = false;
      return undefined;
    }
    last.current = Date.now();
    outRef.current = false;

    const tick = async () => {
      const idle = Math.floor((Date.now() - last.current) / 1000);
      const rem = Math.max(0, limit - idle);
      window.dispatchEvent(new CustomEvent('hipaa-idle-tick', { detail: { remainingSeconds: rem } }));
      if (idle >= warnAt && !warnRef.current) setWarn(true);
      if (warnRef.current) setRemaining(rem);
      if (rem <= 0 && !outRef.current) {
        outRef.current = true;
        setWarn(false);
        await logout('inactivity_timeout');
        navigate('/auth?timeout=1', { replace: true });
      }
    };
    const bump = () => {
      if (!warnRef.current) last.current = Date.now();
    };
    const demo = () => {
      last.current = Date.now() - warnAt * 1000;
      tick();
    };

    const evs = ['pointerdown', 'pointermove', 'keydown', 'scroll', 'wheel', 'touchstart'];
    evs.forEach((e) => window.addEventListener(e, bump, { passive: true }));
    window.addEventListener('hipaa-demo-warning', demo);
    const iv = setInterval(tick, 1000);
    tick();
    return () => {
      clearInterval(iv);
      evs.forEach((e) => window.removeEventListener(e, bump));
      window.removeEventListener('hipaa-demo-warning', demo);
    };
  }, [authed, limit, warnAt, logout, navigate, setWarn]);

  const stay = async () => {
    setBusy(true);
    try {
      await apiFetch('/auth/session/keepalive', { method: 'POST' });
    } catch {
      // keep the local session alive regardless
    }
    last.current = Date.now();
    setWarn(false);
    setBusy(false);
  };

  const signOutNow = async () => {
    outRef.current = true;
    setWarn(false);
    await logout('user_logout');
    navigate('/auth', { replace: true });
  };

  const R = 54;
  const circ = 2 * Math.PI * R;
  const frac = Math.min(1, remaining / span);

  return (
    <AnimatePresence>
      {authed && warning && (
        <motion.div
          key="idle"
          className="fixed inset-0 z-[9500] grid place-items-center p-4"
          style={{ backgroundColor: 'rgba(6,13,42,0.78)', backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)' }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="idle-title"
            aria-describedby="idle-desc"
            initial={{ opacity: 0, y: 40, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.96 }}
            transition={{ duration: 0.6, ease: EASE }}
            className="relative w-full max-w-md overflow-hidden rounded-[2rem] p-8 text-center"
            style={{ backgroundColor: C.navy, color: C.frost, border: '1px solid rgba(98,167,234,0.4)' }}
          >
            <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ background: 'radial-gradient(60% 50% at 50% 0%, rgba(98,167,234,0.35), transparent 70%)' }} />
            <div className="relative">
              <div className="relative mx-auto h-36 w-36">
                <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden="true">
                  <circle cx="60" cy="60" r={R} fill="none" stroke="rgba(238,244,252,0.12)" strokeWidth="6" />
                  <circle cx="60" cy="60" r={R} fill="none" stroke={remaining <= 30 ? C.coral : C.lemon} strokeWidth="6" strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={circ * (1 - frac)} style={{ transition: 'stroke-dashoffset 1s linear, stroke .4s' }} />
                </svg>
                <div className="absolute inset-0 grid place-items-center">
                  <span className="text-[2.2rem] font-light tabular-nums" style={{ fontFamily: SERIF }} aria-live="off">{mmss(remaining)}</span>
                </div>
              </div>
              <div className="mx-auto mt-5 inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold" style={{ backgroundColor: 'rgba(242,234,30,0.16)', color: C.lemon }}>
                <ShieldAlert className="h-3.5 w-3.5" /> HIPAA session protection
              </div>
              <h2 id="idle-title" className="mt-4 text-[1.9rem] font-light leading-tight tracking-[-0.02em]" style={{ fontFamily: SERIF }}>Still there?</h2>
              <p id="idle-desc" className="mt-3 text-[0.95rem] leading-relaxed" style={{ color: 'rgba(238,244,252,0.72)' }}>
                You have been inactive for a while. To protect patient records, we sign you out when the timer reaches zero.
              </p>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
                <Btn variant="lemon" size="lg" onClick={stay} loading={busy} autoFocus>Stay Logged In</Btn>
                <Btn variant="light" size="lg" onClick={signOutNow}>Sign out now</Btn>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}