import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { NAV_LINKS } from './Nav';
import { EASE, EASE_IO } from '../../lib/fx';

const NAVY = '#0C1B48';
const GLACIER = '#62A7EA';
const LEMON = '#F2EA1E';
const FROST = '#EEF4FC';
const SERIF = '"Fraunces Variable", Fraunces, Georgia, "Times New Roman", serif';

const CLIP_OPEN = 'circle(150% at 92% 4%)';
const CLIP_SHUT = 'circle(0% at 92% 4%)';

function AccountLink({ to, label, onClose }) {
  const [on, setOn] = useState(false);
  return (
    <Link
      to={to}
      onClick={onClose}
      onPointerEnter={() => setOn(true)}
      onPointerLeave={() => setOn(false)}
      onFocus={() => setOn(true)}
      onBlur={() => setOn(false)}
      style={{
        backgroundColor: on ? LEMON : 'rgba(98,167,234,0.12)',
        borderColor: on ? LEMON : 'rgba(98,167,234,0.55)',
        color: on ? NAVY : FROST,
        transition: 'background-color .35s, color .35s, border-color .35s',
      }}
      className="group flex items-center justify-between rounded-2xl border px-6 py-5 text-lg font-medium"
    >
      {label}
      <ArrowUpRight
        className="h-5 w-5 transition-transform duration-500"
        style={{ transform: on ? 'rotate(45deg)' : 'rotate(0deg)', color: on ? NAVY : GLACIER }}
      />
    </Link>
  );
}

export default function Menu({ open, onClose, onNavigate, user, portalPath }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const links = [...NAV_LINKS, { id: 'join', label: 'For doctors' }];
  const account = user
    ? [{ to: portalPath, label: 'Open my portal' }]
    : [
        { to: '/auth', label: 'Sign in' },
        { to: '/auth?tab=register_patient', label: 'Book as a patient' },
        { to: '/auth?tab=register_doctor', label: 'Join as a doctor' },
      ];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="menu"
          role="dialog"
          aria-modal="true"
          aria-label="Site menu"
          data-lenis-prevent
          className="fixed inset-0 z-[85] overflow-y-auto"
          style={{ backgroundColor: NAVY, color: FROST }}
          initial={{ clipPath: CLIP_SHUT }}
          animate={{ clipPath: CLIP_OPEN, transition: { duration: 0.9, ease: EASE_IO } }}
          exit={{ clipPath: CLIP_SHUT, transition: { duration: 0.7, ease: EASE_IO } }}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(55% 50% at 88% 8%, rgba(98,167,234,0.42), transparent 70%), radial-gradient(50% 45% at 6% 100%, rgba(242,234,30,0.2), transparent 70%)',
            }}
          />
          <div className="lp-grain pointer-events-none absolute inset-0" aria-hidden="true" />

          <div className="relative mx-auto grid min-h-full max-w-[1480px] gap-12 px-6 pb-12 pt-32 lg:grid-cols-[1.5fr_1fr] lg:px-12">
            <ul className="flex flex-col justify-center">
              {links.map((l, i) => (
                <li key={l.id} className="overflow-hidden" style={{ borderBottom: '1px solid rgba(98,167,234,0.22)' }}>
                  <motion.button
                    type="button"
                    initial={{ y: '110%' }}
                    animate={{ y: 0, transition: { duration: 0.9, ease: EASE, delay: 0.35 + i * 0.07 } }}
                    exit={{ y: '110%', transition: { duration: 0.35 } }}
                    whileHover={{ x: 18, color: LEMON, transition: { duration: 0.25 } }}
                    onClick={() => {
                      onClose();
                      setTimeout(() => onNavigate(l.id), 420);
                    }}
                    style={{
                      color: FROST,
                      fontFamily: SERIF,
                      fontWeight: 300,
                      fontSize: 'clamp(2.4rem, 7vw, 6rem)',
                      lineHeight: 1.08,
                      letterSpacing: '-0.03em',
                    }}
                    className="flex w-full items-baseline gap-5 py-2 text-left"
                  >
                    <span style={{ color: GLACIER, fontFamily: 'inherit', fontSize: '0.9rem', letterSpacing: 0, fontWeight: 500 }} aria-hidden="true">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    {l.label}
                  </motion.button>
                </li>
              ))}
            </ul>

            <motion.div
              className="flex flex-col justify-end gap-3 lg:pb-6"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0, transition: { duration: 0.9, ease: EASE, delay: 0.7 } }}
              exit={{ opacity: 0, transition: { duration: 0.2 } }}
            >
              <p className="mb-2 text-sm font-medium" style={{ color: GLACIER }}>
                Your account
              </p>
              {account.map((a) => (
                <AccountLink key={a.to} to={a.to} label={a.label} onClose={onClose} />
              ))}
              <Link
                to="/auth?role=admin"
                onClick={onClose}
                style={{ color: 'rgba(238,244,252,0.7)' }}
                className="mt-4 text-sm underline underline-offset-4 transition-opacity hover:opacity-100"
              >
                Staff console
              </Link>
              <p className="mt-6 max-w-sm text-sm leading-relaxed" style={{ color: 'rgba(238,244,252,0.6)' }}>
                Not for emergencies. Call 911 for a medical emergency, or call or text 988 for crisis support.
              </p>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}