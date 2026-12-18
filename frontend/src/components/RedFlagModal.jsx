import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { HeartPulse, MessageSquare, PhoneCall, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { C, SERIF } from './ui/kit';
import { EASE } from '../lib/fx';

function Rings({ color }) {
  return (
    <>
      {[0, 1].map((i) => (
        <motion.span
          key={i}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[1.5rem]"
          style={{ border: `2px solid ${color}` }}
          initial={{ opacity: 0.6, scale: 1 }}
          animate={{ opacity: 0, scale: 1.22 }}
          transition={{ duration: 2.4, repeat: Infinity, ease: 'easeOut', delay: i * 1.1 }}
        />
      ))}
    </>
  );
}

export default function RedFlagModal() {
  const { redFlagAlert, setRedFlagAlert } = useAuth();
  const open = !!redFlagAlert;
  const a = redFlagAlert && typeof redFlagAlert === 'object' ? redFlagAlert : {};
  const headline = a.headline || a.title || 'This could be an emergency. Call 911 now.';
  const message =
    (typeof redFlagAlert === 'string' ? redFlagAlert : null) ||
    a.message || a.detail || a.body || a.reason ||
    'What you described can be a medical emergency. Call 911 or go to the nearest emergency room. If you are thinking about harming yourself, call or text 988.';
  const close = () => setRedFlagAlert(null);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setRedFlagAlert(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, setRedFlagAlert]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="redflag"
          className="fixed inset-0 z-[9600] grid place-items-center overflow-y-auto p-4"
          style={{ backgroundColor: 'rgba(6,13,42,0.88)', backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)' }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="rf-title"
            aria-describedby="rf-desc"
            initial={{ opacity: 0, y: 50, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.96 }}
            transition={{ duration: 0.6, ease: EASE }}
            className="relative my-8 w-full max-w-xl overflow-hidden rounded-[2rem] p-7 sm:p-9"
            style={{ backgroundColor: C.navy, color: C.frost, border: '1px solid rgba(255,94,77,0.55)' }}
          >
            <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ background: 'radial-gradient(70% 55% at 50% 0%, rgba(255,94,77,0.35), transparent 70%)' }} />
            <button type="button" onClick={close} aria-label="Close emergency notice" className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full transition-colors hover:bg-[#EEF4FC]/10" style={{ border: '1px solid rgba(238,244,252,0.25)' }}>
              <X className="h-4 w-4" />
            </button>
            <div className="relative">
              <motion.div animate={{ scale: [1, 1.1, 1] }} transition={{ duration: 1.4, repeat: Infinity }} className="grid h-14 w-14 place-items-center rounded-2xl" style={{ backgroundColor: C.coral, color: '#fff' }}>
                <HeartPulse className="h-7 w-7" />
              </motion.div>
              {a.demo ? <span className="mt-4 inline-block rounded-full px-3 py-1 text-xs font-semibold" style={{ backgroundColor: 'rgba(242,234,30,0.16)', color: C.lemon }}>Demo preview</span> : null}
              <h2 id="rf-title" className="mt-4 text-[clamp(1.8rem,4vw,2.5rem)] font-light leading-[1.08] tracking-[-0.02em]" style={{ fontFamily: SERIF }}>{headline}</h2>
              <p id="rf-desc" className="mt-4 text-[0.98rem] leading-relaxed" style={{ color: 'rgba(238,244,252,0.8)' }}>{message}</p>

              <div className="mt-7 grid gap-3 sm:grid-cols-2">
                <div className="relative">
                  <Rings color={C.coral} />
                  <a href="tel:911" autoFocus className="relative flex h-full flex-col justify-between rounded-[1.5rem] p-5 transition-transform hover:-translate-y-1" style={{ backgroundColor: C.coral, color: '#fff' }}>
                    <PhoneCall className="h-6 w-6" />
                    <span className="mt-6 block">
                      <span className="block text-[2.6rem] font-light leading-none" style={{ fontFamily: SERIF }}>911</span>
                      <span className="mt-1 block text-sm font-medium opacity-90">Medical emergency. Call now.</span>
                    </span>
                  </a>
                </div>
                <div className="relative">
                  <Rings color={C.glacier} />
                  <div className="relative flex h-full flex-col justify-between rounded-[1.5rem] p-5" style={{ backgroundColor: C.glacier, color: C.navy }}>
                    <MessageSquare className="h-6 w-6" />
                    <span className="mt-6 block">
                      <span className="block text-[2.6rem] font-light leading-none" style={{ fontFamily: SERIF }}>988</span>
                      <span className="mt-1 block text-sm font-medium">Suicide &amp; Crisis Lifeline</span>
                      <span className="mt-3 flex gap-2 text-sm font-semibold">
                        <a href="tel:988" className="rounded-full px-3 py-1.5 transition-colors hover:bg-[#F2EA1E]" style={{ backgroundColor: C.navy, color: C.frost }}>Call</a>
                        <a href="sms:988" className="rounded-full px-3 py-1.5 transition-colors hover:bg-[#F2EA1E]" style={{ backgroundColor: C.navy, color: C.frost }}>Text</a>
                      </span>
                    </span>
                  </div>
                </div>
              </div>

              <p className="mt-6 text-sm" style={{ color: 'rgba(238,244,252,0.6)' }}>
                Booking has been stopped. A video visit is not the right place for an emergency.
              </p>
              <button type="button" onClick={close} className="mt-5 text-sm underline underline-offset-4 transition-opacity hover:opacity-70" style={{ color: 'rgba(238,244,252,0.85)' }}>
                I understand, close this message
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}