import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useMotionValueEvent, useScroll } from 'framer-motion';
import Logo from '../fx/Logo';
import RollButton from '../fx/Button';
import { EASE } from '../../lib/fx';

export const NAV_LINKS = [
  { id: 'coverage', label: 'Coverage' },
  { id: 'pricing', label: 'Pricing' },
  { id: 'ai-care', label: 'AI-assisted care' },
  { id: 'safety', label: 'Safety' },
  { id: 'journey', label: 'How it works' },
];

const FROST = '#EEF4FC';
const LEMON = '#F2EA1E';
const CORAL = '#FF7A6B';

export default function Nav({ ready, active, user, portalPath, menuOpen, onMenu, onNavigate }) {
  const { scrollY } = useScroll();
  const [hidden, setHidden] = useState(false);
  const [solid, setSolid] = useState(false);
  const [hover, setHover] = useState(null);

  useMotionValueEvent(scrollY, 'change', (y) => {
    const prev = scrollY.getPrevious() ?? 0;
    const d = y - prev;
    setSolid(y > 40);
    if (Math.abs(d) > 4) setHidden(d > 0 && y > 240);
  });

  const hide = hidden && !menuOpen;
  const barStyle =
    solid || menuOpen
      ? { backgroundColor: 'rgba(12,27,72,0.82)', borderColor: 'rgba(98,167,234,0.35)', backdropFilter: 'blur(18px)', WebkitBackdropFilter: 'blur(18px)' }
      : { backgroundColor: 'transparent', borderColor: 'transparent' };

  return (
    <motion.header
      initial={{ y: -100, opacity: 0 }}
      animate={ready ? { y: hide ? -120 : 0, opacity: 1 } : { y: -100, opacity: 0 }}
      transition={{ duration: 0.8, ease: EASE, delay: ready && !hide ? 0.5 : 0 }}
      className="fixed inset-x-0 top-0 z-[90] px-3 pt-3 sm:px-6"
    >
      <div
        style={barStyle}
        className="mx-auto flex max-w-[1480px] items-center justify-between rounded-full border px-4 py-2.5 transition-all duration-500 sm:px-6"
      >
        <button type="button" onClick={() => onNavigate('top')} aria-label="US Telemedicine, back to top" data-cursor="Top">
          <Logo />
        </button>

        <nav className="hidden lg:block" aria-label="Sections" onPointerLeave={() => setHover(null)}>
          <ul className="flex items-center gap-1">
            {NAV_LINKS.map((l) => {
              const on = (hover ?? active) === l.id;
              return (
                <li key={l.id}>
                  <button
                    type="button"
                    onPointerEnter={() => setHover(l.id)}
                    onFocus={() => setHover(l.id)}
                    onBlur={() => setHover(null)}
                    onClick={() => onNavigate(l.id)}
                    style={{ color: on ? FROST : 'rgba(238,244,252,0.78)' }}
                    className="relative z-10 rounded-full px-4 py-2 text-sm transition-colors"
                  >
                    {on && (
                      <motion.span
                        layoutId="nav-pill"
                        style={{ backgroundColor: 'rgba(98,167,234,0.22)' }}
                        className="absolute inset-0 -z-10 rounded-full"
                        transition={{ type: 'spring', stiffness: 380, damping: 34 }}
                      />
                    )}
                    {l.label}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => onNavigate('safety')}
            style={{ color: CORAL, borderColor: 'rgba(255,94,77,0.45)', backgroundColor: 'rgba(255,94,77,0.12)' }}
            className="hidden items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold sm:inline-flex"
            data-cursor="Safety"
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-pulse-ring rounded-full" style={{ backgroundColor: '#FF5E4D' }} />
              <span className="relative inline-flex h-2 w-2 rounded-full" style={{ backgroundColor: '#FF5E4D' }} />
            </span>
            911 &middot; 988
          </button>
          {user ? (
            <RollButton to={portalPath} size="sm" variant="lemon" className="hidden sm:inline-flex">
              Open my portal
            </RollButton>
          ) : (
            <>
              <Link to="/auth" style={{ color: 'rgba(238,244,252,0.85)' }} className="hidden px-3 py-2 text-sm transition-opacity hover:opacity-70 md:inline-block">
                Sign in
              </Link>
              <RollButton to="/auth?tab=register_patient" size="sm" variant="lemon" className="hidden sm:inline-flex">
                Book a visit
              </RollButton>
            </>
          )}
          <button
            type="button"
            onClick={onMenu}
            aria-expanded={menuOpen}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            style={{ backgroundColor: menuOpen ? LEMON : 'rgba(98,167,234,0.18)', border: '1px solid rgba(98,167,234,0.6)' }}
            className="relative h-11 w-11 rounded-full transition-colors duration-300"
            data-cursor={menuOpen ? 'Close' : 'Menu'}
          >
            <span
              className="absolute left-1/2 top-1/2 h-[2px] w-5 rounded-full transition-transform duration-500"
              style={{
                backgroundColor: menuOpen ? '#0C1B48' : FROST,
                transitionTimingFunction: 'cubic-bezier(0.16,1,0.3,1)',
                transform: `translate(-50%, ${menuOpen ? 0 : -4}px) rotate(${menuOpen ? 45 : 0}deg)`,
              }}
            />
            <span
              className="absolute left-1/2 top-1/2 h-[2px] w-5 rounded-full transition-transform duration-500"
              style={{
                backgroundColor: menuOpen ? '#0C1B48' : FROST,
                transitionTimingFunction: 'cubic-bezier(0.16,1,0.3,1)',
                transform: `translate(-50%, ${menuOpen ? 0 : 4}px) rotate(${menuOpen ? -45 : 0}deg)`,
              }}
            />
          </button>
        </div>
      </div>
    </motion.header>
  );
}