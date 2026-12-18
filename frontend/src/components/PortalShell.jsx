import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Home, LogOut, PhoneCall, Timer } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { PulseMark } from './fx/Logo';
import ScrollProgress from './fx/ScrollProgress';
import SplitText from './fx/SplitText';
import { C, SERIF, SANS } from './ui/kit';
import { EASE } from '../lib/fx';

const ROLE = { patient: 'Patient portal', doctor: 'Doctor workspace', admin: 'Staff console' };
const mmss = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

function Icon({ icon, className }) {
  if (!icon) return null;
  if (React.isValidElement(icon)) return icon;
  if (typeof icon === 'function' || (typeof icon === 'object' && icon.$$typeof)) {
    const I = icon;
    return <I className={className} />;
  }
  return null;
}

export default function PortalShell(props) {
  const { children } = props;
  const { user, logout, meta } = useAuth();
  const navigate = useNavigate();

  const rawTabs = props.tabs || props.items || props.navItems || props.navigation || [];
  const tabs = rawTabs.map((t) =>
    typeof t === 'string' ? { id: t, label: t } : { ...t, id: t.id ?? t.key ?? t.value, label: t.label ?? t.name ?? t.title }
  );
  const active = props.active ?? props.activeTab ?? props.tab ?? props.currentTab ?? (tabs[0] && tabs[0].id);
  const onChange = props.onChange || props.onTabChange || props.setActiveTab || props.setTab || props.onSelect || (() => {});
  const role = props.role || (user && user.role) || 'patient';
  const current = tabs.find((t) => t.id === active);
  const title = props.title || (current && (current.heading || current.label)) || '';
  const subtitle = props.subtitle ?? (current && current.subtitle);
  const max = Math.round((meta?.hipaa_idle_timeout_minutes ?? 15) * 60);

  const [remaining, setRemaining] = useState(null);
  useEffect(() => {
    const on = (e) => setRemaining(e.detail && e.detail.remainingSeconds != null ? e.detail.remainingSeconds : null);
    window.addEventListener('hipaa-idle-tick', on);
    return () => window.removeEventListener('hipaa-idle-tick', on);
  }, []);

  const shown = remaining == null ? max : remaining;
  const low = shown <= 120;
  const displayName = (user && (user.full_name || user.name || [user.first_name, user.last_name].filter(Boolean).join(' '))) || (user && user.email) || 'Signed in';

  const out = async () => {
    await logout('user_logout');
    navigate('/', { replace: true });
  };

  return (
    <div className="relative min-h-screen overflow-x-clip lg:grid lg:grid-cols-[18.5rem_1fr]" style={{ backgroundColor: C.frost, color: C.navy, fontFamily: SANS }}>
      <ScrollProgress />

      {/* Sidebar (desktop) */}
      <aside className="relative hidden overflow-hidden lg:flex lg:h-screen lg:flex-col lg:justify-between lg:p-6 lg:sticky lg:top-0" style={{ backgroundColor: C.navy, color: C.frost }}>
        <motion.div aria-hidden="true" className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full" style={{ background: 'radial-gradient(closest-side, rgba(98,167,234,0.45), transparent 70%)' }} animate={{ x: [0, 40, 0], y: [0, 30, 0] }} transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }} />
        <motion.div aria-hidden="true" className="pointer-events-none absolute -bottom-32 -right-24 h-80 w-80 rounded-full" style={{ background: 'radial-gradient(closest-side, rgba(242,234,30,0.22), transparent 70%)' }} animate={{ x: [0, -30, 0], y: [0, -40, 0] }} transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }} />

        <div className="relative">
          <Link to="/" className="inline-flex items-center gap-3" aria-label="US Telemedicine home">
            <PulseMark className="h-9 w-9" />
            <span className="text-[1.2rem] tracking-[-0.02em]" style={{ fontFamily: SERIF }}>US Telemedicine</span>
          </Link>
          <p className="mt-8 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.glacier }}>{ROLE[role] || 'Portal'}</p>

          <nav className="mt-3 space-y-1.5" aria-label="Portal sections">
            {tabs.map((t, i) => {
              const on = t.id === active;
              return (
                <motion.button
                  key={t.id}
                  type="button"
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.6, ease: EASE, delay: 0.1 + i * 0.07 }}
                  onClick={() => onChange(t.id)}
                  aria-current={on ? 'page' : undefined}
                  className="relative flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-[0.92rem] font-medium transition-colors"
                  style={{ color: on ? C.navy : 'rgba(238,244,252,0.8)' }}
                >
                  {on ? <motion.span layoutId="portal-nav" className="absolute inset-0 rounded-2xl" style={{ backgroundColor: C.lemon }} transition={{ type: 'spring', stiffness: 380, damping: 34 }} /> : null}
                  <span className="relative z-10 flex w-full items-center gap-3">
                    <Icon icon={t.icon} className="h-[1.1rem] w-[1.1rem] shrink-0" />
                    <span className="flex-1">{t.label}</span>
                    {t.badge ? <span className="rounded-full px-2 py-0.5 text-xs font-semibold" style={{ backgroundColor: on ? C.navy : C.glacier, color: on ? C.frost : C.navy }}>{t.badge}</span> : null}
                  </span>
                </motion.button>
              );
            })}
          </nav>
        </div>

        <div className="relative space-y-4">
          <div className="rounded-2xl p-4" style={{ backgroundColor: 'rgba(238,244,252,0.07)', border: '1px solid rgba(98,167,234,0.3)' }}>
            <div className="flex items-center justify-between text-xs" style={{ color: 'rgba(238,244,252,0.7)' }}>
              <span className="inline-flex items-center gap-1.5"><Timer className="h-3.5 w-3.5" /> HIPAA session</span>
              <button type="button" onClick={() => window.dispatchEvent(new Event('hipaa-demo-warning'))} className="underline underline-offset-2 transition-opacity hover:opacity-70">Preview warning</button>
            </div>
            <p className="mt-2 text-[2rem] font-light leading-none tabular-nums" style={{ fontFamily: SERIF, color: low ? C.coral : C.lemon }}>{mmss(shown)}</p>
            <div className="mt-3 h-1 overflow-hidden rounded-full" style={{ backgroundColor: 'rgba(238,244,252,0.12)' }}>
              <div className="h-full rounded-full transition-all duration-1000 ease-linear" style={{ width: `${Math.max(0, Math.min(100, (shown / max) * 100))}%`, backgroundColor: low ? C.coral : C.glacier }} />
            </div>
            <p className="mt-2 text-[0.7rem]" style={{ color: 'rgba(238,244,252,0.55)' }}>Signs you out after {Math.round(max / 60)} idle minutes</p>
          </div>

          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-semibold" style={{ backgroundColor: C.glacier, color: C.navy }}>{String(displayName).trim().charAt(0).toUpperCase()}</div>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{displayName}</p>
              {user && user.email ? <p className="truncate text-xs" style={{ color: 'rgba(238,244,252,0.55)' }}>{user.email}</p> : null}
            </div>
          </div>
          <div className="flex gap-2">
            <Link to="/" className="flex flex-1 items-center justify-center gap-2 rounded-full py-2.5 text-sm transition-colors hover:bg-[#EEF4FC]/10" style={{ border: '1px solid rgba(238,244,252,0.2)' }}><Home className="h-4 w-4" /> Home</Link>
            <button type="button" onClick={out} className="flex flex-1 items-center justify-center gap-2 rounded-full py-2.5 text-sm font-semibold transition-colors hover:bg-[#F7F17A]" style={{ backgroundColor: C.lemon, color: C.navy }}><LogOut className="h-4 w-4" /> Sign out</button>
          </div>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-40 flex items-center justify-between px-4 py-3 lg:hidden" style={{ backgroundColor: 'rgba(12,27,72,0.94)', color: C.frost, backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)' }}>
        <Link to="/" className="inline-flex items-center gap-2"><PulseMark className="h-8 w-8" /><span className="text-base" style={{ fontFamily: SERIF }}>US Telemedicine</span></Link>
        <div className="flex items-center gap-2">
          <span className="rounded-full px-3 py-1 text-xs font-semibold tabular-nums" style={{ backgroundColor: 'rgba(238,244,252,0.1)', color: low ? C.coral : C.lemon }}>{mmss(shown)}</span>
          <button type="button" onClick={out} aria-label="Sign out" className="grid h-9 w-9 place-items-center rounded-full" style={{ backgroundColor: C.lemon, color: C.navy }}><LogOut className="h-4 w-4" /></button>
        </div>
      </header>

      {/* Main */}
      <div className="relative min-w-0">
        <motion.div aria-hidden="true" className="pointer-events-none absolute -right-40 -top-40 h-[34rem] w-[34rem] rounded-full" style={{ background: 'radial-gradient(closest-side, rgba(98,167,234,0.3), transparent 70%)' }} animate={{ x: [0, -50, 0], y: [0, 40, 0] }} transition={{ duration: 20, repeat: Infinity, ease: 'easeInOut' }} />
        <motion.div aria-hidden="true" className="pointer-events-none absolute -left-32 top-[40%] h-[26rem] w-[26rem] rounded-full" style={{ background: 'radial-gradient(closest-side, rgba(242,234,30,0.16), transparent 70%)' }} animate={{ x: [0, 40, 0], y: [0, -30, 0] }} transition={{ duration: 26, repeat: Infinity, ease: 'easeInOut' }} />

        <main className="relative px-4 pb-32 pt-8 sm:px-8 lg:px-12 lg:pb-16 lg:pt-12">
          <div className="mx-auto max-w-[1180px]">
            <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
              <div>
                <h1 className="text-[clamp(2rem,4.6vw,3.6rem)] font-light leading-[1.02] tracking-[-0.03em]" style={{ fontFamily: SERIF }}>
                  <SplitText key={title} text={title} by="word" play />
                </h1>
                {subtitle ? <motion.p key={`s-${title}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: EASE, delay: 0.3 }} className="mt-3 max-w-2xl text-[1.02rem] leading-relaxed" style={{ color: 'rgba(12,27,72,0.65)' }}>{subtitle}</motion.p> : null}
              </div>
              <a href="tel:911" className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold" style={{ backgroundColor: 'rgba(255,94,77,0.12)', color: '#C23B2B', border: '1px solid rgba(255,94,77,0.4)' }}>
                <PhoneCall className="h-3.5 w-3.5" /> Emergency? 911 &middot; 988
              </a>
            </div>

            <AnimatePresence mode="wait">
              <motion.div key={String(active)} initial={{ opacity: 0, y: 26 }} animate={{ opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE } }} exit={{ opacity: 0, y: -14, transition: { duration: 0.2 } }}>
                {children}
              </motion.div>
            </AnimatePresence>
          </div>
        </main>
      </div>

      {/* Mobile bottom nav */}
      {tabs.length > 0 && (
        <nav className="fixed inset-x-0 bottom-0 z-40 flex justify-around px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 lg:hidden" style={{ backgroundColor: 'rgba(12,27,72,0.96)', backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)' }} aria-label="Portal sections">
          {tabs.map((t) => {
            const on = t.id === active;
            return (
              <button key={t.id} type="button" onClick={() => onChange(t.id)} aria-current={on ? 'page' : undefined} className="relative flex min-w-0 flex-1 flex-col items-center gap-1 rounded-2xl px-1 py-2 text-[0.65rem] font-medium" style={{ color: on ? C.lemon : 'rgba(238,244,252,0.65)' }}>
                {on ? <motion.span layoutId="portal-mobile" className="absolute -top-2 h-1 w-8 rounded-full" style={{ backgroundColor: C.lemon }} /> : null}
                <Icon icon={t.icon} className="h-5 w-5" />
                <span className="w-full truncate text-center">{t.short || t.label}</span>
              </button>
            );
          })}
        </nav>
      )}
    </div>
  );
}