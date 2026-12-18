import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useAuth } from '../context/AuthContext';
import useCoverage from '../lib/useCoverage';
import { usePrefersReducedMotion } from '../lib/fx';
import SmoothScroll, { useSmoothScroll } from '../components/fx/SmoothScroll';
import Preloader from '../components/fx/Preloader';
import Cursor from '../components/fx/Cursor';
import ScrollProgress from '../components/fx/ScrollProgress';
import Nav from '../components/landing/Nav';
import Menu from '../components/landing/Menu';
import SectionDots from '../components/landing/SectionDots';
import Hero from '../components/landing/Hero';
import Marquee from '../components/landing/Marquee';
import Statement from '../components/landing/Statement';
import Coverage from '../components/landing/Coverage';
import Pricing from '../components/landing/Pricing';
import AiCare from '../components/landing/AiCare';
import Safety from '../components/landing/Safety';
import Journey from '../components/landing/Journey';
import { Closing, Footer } from '../components/landing/Closing';

// The preloader plays on each full page load, not when navigating back to "/" inside the app.
let PRELOADED = false;

const SECTION_IDS = ['top', 'coverage', 'pricing', 'ai-care', 'safety', 'journey', 'join'];

function Body({ ready, finish, menuOpen, setMenuOpen }) {
  const { user, meta, portalPathForRole } = useAuth();
  const { scrollTo } = useSmoothScroll();
  const [active, setActive] = useState(null);
  const coverage = useCoverage(meta?.us_states);
  const portalPath = user ? portalPathForRole(user.role) : null;

  const go = useCallback((id) => scrollTo(id === 'top' ? 0 : `#${id}`), [scrollTo]);

  useEffect(() => {
    const els = SECTION_IDS.map((id) => document.getElementById(id)).filter(Boolean);
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(e.target.id === 'top' ? null : e.target.id);
        });
      },
      { rootMargin: '-45% 0px -50% 0px' }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const refresh = () => ScrollTrigger.refresh();
    window.addEventListener('load', refresh);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
    return () => window.removeEventListener('load', refresh);
  }, []);

  return (
    <div className="relative min-h-screen overflow-x-clip bg-navy font-body text-frost" style={{ backgroundColor: '#0C1B48', color: '#EEF4FC' }}>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[300] focus:rounded-full focus:bg-lemon focus:px-4 focus:py-2 focus:text-navy">
        Skip to content
      </a>
      <AnimatePresence>{!ready && <Preloader key="preloader" onFinish={finish} />}</AnimatePresence>
      <ScrollProgress />
      <Cursor />
      <Nav ready={ready} active={active} user={user} portalPath={portalPath} menuOpen={menuOpen} onMenu={() => setMenuOpen((v) => !v)} onNavigate={go} />
      <Menu open={menuOpen} onClose={() => setMenuOpen(false)} onNavigate={go} user={user} portalPath={portalPath} />
      <SectionDots active={active} onNavigate={go} ready={ready} />

      <main id="main">
        <Hero ready={ready} coverage={coverage} user={user} portalPath={portalPath} onNavigate={go} />
        <Marquee items={meta?.allowed_conditions} />
        <Statement />
        <Coverage coverage={coverage} states={meta?.us_states} />
        <Pricing meta={meta} />
        <AiCare />
        <Safety meta={meta} />
        <Journey />
        <Closing user={user} portalPath={portalPath} />
      </main>
      <Footer onNavigate={go} />
    </div>
  );
}

export default function LandingPage() {
  const reduced = usePrefersReducedMotion();
  const [ready, setReady] = useState(() => reduced || PRELOADED);
  const [menuOpen, setMenuOpen] = useState(false);
  const finish = useCallback(() => setReady(true), []);

  useEffect(() => {
    document.title = 'US Telemedicine | A doctor licensed in your state, on your screen';
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    if (!ready) return undefined;
    PRELOADED = true;
    const t = setTimeout(() => ScrollTrigger.refresh(), 700);
    return () => clearTimeout(t);
  }, [ready]);

  return (
    <SmoothScroll locked={!ready || menuOpen}>
      <Body ready={ready} finish={finish} menuOpen={menuOpen} setMenuOpen={setMenuOpen} />
    </SmoothScroll>
  );
}