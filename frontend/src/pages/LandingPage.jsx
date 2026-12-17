import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  HeartPulse,
  Menu,
  Search,
  ShieldCheck,
  Stethoscope,
  UserRound,
  Video,
  X,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import {
  CARE_SERVICES,
  FAQ_ITEMS,
  PLATFORM_EXPERIENCE,
  SPECIALTIES,
  WHY_CHOOSE,
  WORKFLOW_STEPS,
} from '../data/landingContent';
import LandingFooter from '../components/landing/LandingFooter';

const HERO_DOCTOR_IMAGE =
  'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=1400&q=85';
const CONSULTATION_IMAGE =
  'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=700&q=85';

const DASHBOARD_PREVIEWS = [
  {
    id: 'patient',
    label: 'Patient',
    icon: UserRound,
    title: 'Patient care overview',
    modules: ['Appointments', 'Medical records', 'Prescriptions', 'Care team'],
  },
  {
    id: 'doctor',
    label: 'Doctor',
    icon: Stethoscope,
    title: 'Doctor workspace',
    modules: ['Appointment schedule', 'Patient records', 'Consultation room', 'Prescriptions'],
  },
  {
    id: 'nurse',
    label: 'Nurse',
    icon: HeartPulse,
    title: 'Nursing care workspace',
    modules: ['Care coordination', 'Patient monitoring', 'Visit information', 'Team updates'],
  },
  {
    id: 'lab',
    label: 'Laboratory',
    icon: Activity,
    title: 'Laboratory workspace',
    modules: ['Lab requests', 'Report management', 'Results', 'Patient records'],
  },
];

const LandingPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState(0);
  const [previewRole, setPreviewRole] = useState('patient');
  const [activeSection, setActiveSection] = useState('home');
  const pendingSectionRef = useRef(null);
  const scrollSpyIdleTimerRef = useRef(null);

  useEffect(() => {
    const revealTargets = Array.from(document.querySelectorAll('.landing-reveal'));
    if (!('IntersectionObserver' in window)) {
      revealTargets.forEach((element) => element.classList.add('landing-visible'));
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('landing-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    revealTargets.forEach((element) => observer.observe(element));

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const sectionIds = ['home', 'specialties', 'services', 'how-it-works', 'about', 'contact'];
    let animationFrame;

    const getCurrentSection = () => {
      const header = document.querySelector('header');
      const navigationBar = header?.firstElementChild;
      const headerOffset =
        (navigationBar?.getBoundingClientRect().height || 68)
        + (parseFloat(header ? window.getComputedStyle(header).paddingTop : '0') || 0);
      const activationPoint = window.scrollY + headerOffset + 16;
      let currentSection = sectionIds[0];

      sectionIds.forEach((sectionId) => {
        const section = document.getElementById(sectionId);
        if (section && section.getBoundingClientRect().top + window.scrollY <= activationPoint) {
          currentSection = sectionId;
        }
      });

      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
        currentSection = sectionIds[sectionIds.length - 1];
      }

      return currentSection;
    };

    const updateCurrentSection = () => {
      if (pendingSectionRef.current) {
        if (getCurrentSection() === pendingSectionRef.current) {
          pendingSectionRef.current = null;
          window.clearTimeout(scrollSpyIdleTimerRef.current);
        } else {
          window.clearTimeout(scrollSpyIdleTimerRef.current);
          scrollSpyIdleTimerRef.current = window.setTimeout(() => {
            pendingSectionRef.current = null;
            setActiveSection(getCurrentSection());
          }, 250);
          return;
        }
      }

      setActiveSection(getCurrentSection());
    };

    const handleScroll = () => {
      if (pendingSectionRef.current) {
        updateCurrentSection();
        return;
      }

      window.cancelAnimationFrame(animationFrame);
      animationFrame = window.requestAnimationFrame(updateCurrentSection);
    };

    setActiveSection(getCurrentSection());
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll);

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
      window.cancelAnimationFrame(animationFrame);
      window.clearTimeout(scrollSpyIdleTimerRef.current);
    };
  }, []);

  const specialtyCards = SPECIALTIES;

  const dashboardPreview = DASHBOARD_PREVIEWS.find((preview) => preview.id === previewRole)
    || DASHBOARD_PREVIEWS[0];
  const [featuredService, ...supportingServices] = CARE_SERVICES;

  const findCare = (term = query) => {
    sessionStorage.setItem('telemed_search_term', term.trim());
    if (user) {
      navigate('/patient/find-doctors');
    } else {
      navigate('/login', { state: { from: '/patient/find-doctors' } });
    }
  };

  const handleSectionNavigation = (sectionId) => {
    setActiveSection(sectionId);
    setMenuOpen(false);
    pendingSectionRef.current = sectionId;
    window.clearTimeout(scrollSpyIdleTimerRef.current);
  };

  const navLinkClass = (sectionId) =>
    `text-sm font-semibold transition-colors duration-200 hover:text-[#1D5CE5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D5CE5] focus-visible:ring-offset-4 rounded-sm ${
      activeSection === sectionId ? 'text-[#1D5CE5]' : 'text-slate-600'
    }`;

  const mobileNavLinkClass = (sectionId) =>
    `block rounded-lg px-3 py-2 text-sm font-semibold transition-colors duration-200 hover:text-[#1D5CE5] ${
      activeSection === sectionId ? 'text-[#1D5CE5]' : 'text-slate-700'
    }`;

  return (
    <div className="min-h-screen bg-white font-sans text-slate-900 antialiased">
      <div className="bg-[#1C0D36] text-[11px] text-slate-200">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2 sm:px-6 lg:px-8">
          <span className="inline-flex items-center gap-2 font-semibold">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            Healthcare access, designed around you
          </span>
          <span className="hidden text-slate-300 sm:inline">
            For emergencies, call 911 · Mental health crisis support: call or text 988
          </span>
        </div>
      </div>

      <header className="sticky top-0 z-40 px-4 pt-3 backdrop-blur sm:px-6 lg:px-8">
        <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between rounded-2xl border border-slate-200/80 bg-white/95 px-4 shadow-lg shadow-slate-900/5 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5" aria-label="TeleMedCare home">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1D5CE5] text-white shadow-sm">
              <Activity className="h-5 w-5 stroke-[2.5]" />
            </span>
            <span className="text-xl font-black tracking-tight text-slate-900">
              TeleMed<span className="text-[#1D5CE5]">Care</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-4 xl:flex" aria-label="Main navigation">
            <a href="#home" onClick={() => handleSectionNavigation('home')} aria-current={activeSection === 'home' ? 'location' : undefined} className={navLinkClass('home')}>Home</a>
            <a href="#specialties" onClick={() => handleSectionNavigation('specialties')} aria-current={activeSection === 'specialties' ? 'location' : undefined} className={navLinkClass('specialties')}>Specialties</a>
            <a href="#services" onClick={() => handleSectionNavigation('services')} aria-current={activeSection === 'services' ? 'location' : undefined} className={navLinkClass('services')}>Services</a>
            <a href="#how-it-works" onClick={() => handleSectionNavigation('how-it-works')} aria-current={activeSection === 'how-it-works' ? 'location' : undefined} className={navLinkClass('how-it-works')}>How It Works</a>
            <a href="#about" onClick={() => handleSectionNavigation('about')} aria-current={activeSection === 'about' ? 'location' : undefined} className={navLinkClass('about')}>About Us</a>
            <a href="#contact" onClick={() => handleSectionNavigation('contact')} aria-current={activeSection === 'contact' ? 'location' : undefined} className={navLinkClass('contact')}>Contact</a>
          </nav>

          <div className="hidden items-center gap-2.5 sm:flex">
            <Link
              to="/login"
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-[#1D5CE5]"
            >
              Login
            </Link>
            <Link
              to="/register"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1D5CE5] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#1749B8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D5CE5] focus-visible:ring-offset-2"
            >
              Get Started <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>

          <button
            type="button"
            className="rounded-lg p-2 text-slate-700 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D5CE5] xl:hidden"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {menuOpen && (
          <nav className="mx-auto mt-2 max-w-7xl space-y-1 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl xl:hidden" aria-label="Mobile navigation">
            <a href="#home" onClick={() => handleSectionNavigation('home')} aria-current={activeSection === 'home' ? 'location' : undefined} className={mobileNavLinkClass('home')}>Home</a>
            <a href="#specialties" onClick={() => handleSectionNavigation('specialties')} aria-current={activeSection === 'specialties' ? 'location' : undefined} className={mobileNavLinkClass('specialties')}>Specialties</a>
            <a href="#services" onClick={() => handleSectionNavigation('services')} aria-current={activeSection === 'services' ? 'location' : undefined} className={mobileNavLinkClass('services')}>Services</a>
            <a href="#how-it-works" onClick={() => handleSectionNavigation('how-it-works')} aria-current={activeSection === 'how-it-works' ? 'location' : undefined} className={mobileNavLinkClass('how-it-works')}>How It Works</a>
            <a href="#about" onClick={() => handleSectionNavigation('about')} aria-current={activeSection === 'about' ? 'location' : undefined} className={mobileNavLinkClass('about')}>About Us</a>
            <a href="#contact" onClick={() => handleSectionNavigation('contact')} aria-current={activeSection === 'contact' ? 'location' : undefined} className={mobileNavLinkClass('contact')}>Contact</a>
            <div className="flex gap-2 pt-2 sm:hidden">
              <Link to="/login" onClick={() => setMenuOpen(false)} className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-center text-sm font-bold text-slate-700">Login</Link>
              <Link to="/register" onClick={() => setMenuOpen(false)} className="flex-1 rounded-xl bg-[#1D5CE5] px-4 py-2.5 text-center text-sm font-bold text-white">Get Started</Link>
            </div>
          </nav>
        )}
      </header>

      <main>
        <section id="home" className="relative -mt-[84px] min-h-[680px] overflow-hidden bg-[#1C0D36] pb-14 pt-28 text-white sm:pb-20 sm:pt-36 lg:flex lg:items-center lg:pb-24 lg:pt-36">
          <img
            src={HERO_DOCTOR_IMAGE}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover"
          />
          <video
            aria-hidden="true"
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            poster={HERO_DOCTOR_IMAGE}
            className="landing-hero-video pointer-events-none absolute inset-0 h-full w-full object-cover"
          >
            <source src="/media/telehealth-consultation.mp4" type="video/mp4" />
          </video>
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[#1C0D36]/70" />
          <div className="pointer-events-none absolute -right-36 -top-32 h-96 w-96 rounded-full bg-blue-500/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-36 left-1/4 h-80 w-80 rounded-full bg-emerald-400/15 blur-3xl" />
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_68%_45%,rgba(29,92,229,0.2),transparent_42%)]" />
          <div className="relative mx-auto grid w-full max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
            <div className="landing-fade-up">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-bold text-blue-100 shadow-sm backdrop-blur">
                <HeartPulse className="h-4 w-4 text-emerald-300" />
                Connected care, centered on you
              </div>
              <h1 className="max-w-2xl text-4xl font-black leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-[58px]">
                Healthcare,{' '}
                <span className="bg-gradient-to-r from-blue-300 to-emerald-300 bg-clip-text text-transparent">Reimagined Around You.</span>
              </h1>
              <p className="mt-5 max-w-xl text-base leading-7 text-slate-300 sm:text-lg">
                Discover a more connected healthcare experience. Access trusted medical professionals, convenient virtual consultations, and personalized care through one seamless digital platform.
              </p>

              <div className="mt-7 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => findCare('')}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1D5CE5] px-5 py-3.5 text-sm font-bold text-white shadow-md shadow-blue-600/20 transition hover:-translate-y-0.5 hover:bg-[#1749B8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#1C0D36]"
                >
                  Book an Appointment <ArrowRight className="h-4 w-4" />
                </button>
                <a
                  href="#services"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3.5 text-sm font-bold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#1C0D36]"
                >
                  Explore Our Services <ArrowRight className="h-4 w-4" />
                </a>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-semibold text-blue-100">
                <a href="#brand-intro" className="inline-flex items-center gap-1.5 transition hover:text-white">
                  Discover More <ArrowUpRight className="h-4 w-4" />
                </a>
              </div>

              <form
                onSubmit={(event) => { event.preventDefault(); findCare(); }}
                className="mt-7 flex max-w-xl flex-col gap-2 rounded-2xl border border-white/15 bg-white p-2 shadow-2xl shadow-black/20 sm:flex-row"
              >
                <label className="flex min-w-0 flex-1 items-center gap-3 px-3">
                  <Search className="h-5 w-5 shrink-0 text-[#1D5CE5]" />
                  <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Doctor or specialty"
                    aria-label="Search doctors or specialties"
                    className="w-full border-0 py-2.5 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:ring-0"
                  />
                </label>
                <button type="submit" className="rounded-xl bg-[#1D5CE5] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#1749B8]">
                  Search care
                </button>
              </form>

              <div className="mt-5 flex flex-wrap items-center gap-2">
                <span className="mr-1 text-xs font-semibold text-blue-100/80">Popular:</span>
                {specialtyCards.slice(0, 4).map(({ name }) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => findCare(name)}
                    className="rounded-full border border-white/20 bg-white/5 px-3 py-1 text-xs font-semibold text-blue-100 transition hover:border-blue-300 hover:bg-white/10 hover:text-white"
                  >
                    {name}
                  </button>
                ))}
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-[560px] landing-fade-up landing-fade-up-delay">
              <div className="relative h-[390px] overflow-hidden rounded-[32px] bg-[#1C0D36] shadow-2xl shadow-slate-900/20 sm:h-[480px]">
                <img
                  src={HERO_DOCTOR_IMAGE}
                  alt="Healthcare professional ready to provide care"
                  className="h-full w-full object-cover object-[center_30%]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#1C0D36]/65 via-transparent to-[#1C0D36]/10" />
                <div className="absolute left-5 top-5 inline-flex items-center gap-2 rounded-full border border-white/40 bg-white/90 px-3.5 py-2 text-xs font-bold text-slate-800 shadow-lg backdrop-blur sm:left-7 sm:top-7">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  Your care, connected
                </div>
                <div className="landing-float absolute bottom-5 left-5 right-5 rounded-2xl border border-white/40 bg-white/95 p-4 shadow-xl backdrop-blur sm:bottom-7 sm:left-7 sm:right-7 sm:p-5">
                  <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#1D5CE5]">
                      <Video className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-sm font-extrabold text-slate-900">Online care, made simple</p>
                      <p className="mt-0.5 text-xs text-slate-500">Explore clinicians and services from wherever you are.</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="landing-float landing-float-delay absolute -bottom-7 -left-4 hidden w-52 overflow-hidden rounded-2xl border-4 border-white bg-white shadow-xl sm:block lg:-left-8">
                <img
                  src={CONSULTATION_IMAGE}
                  alt="Doctor speaking with a patient during a consultation"
                  loading="lazy"
                  className="h-36 w-full object-cover"
                />
                <div className="flex items-center gap-2 px-3 py-2.5 text-xs font-bold text-slate-700">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  Care from home
                </div>
              </div>
              <div className="absolute -right-2 top-1/2 hidden -translate-y-1/2 rounded-2xl border border-white bg-white p-3.5 shadow-xl sm:block lg:-right-6">
                <div className="flex items-center gap-2">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                    <ShieldCheck className="h-5 w-5" />
                  </span>
                  <span className="text-xs font-bold text-slate-700">Patient-first tools</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="brand-intro" className="landing-reveal relative overflow-hidden py-20 sm:py-24">
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:px-8">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#1D5CE5]">Care, thoughtfully connected</p>
              <h2 className="mt-3 max-w-2xl text-3xl font-black leading-tight tracking-tight text-slate-900 sm:text-4xl">
                Care That Connects. Technology That Empowers.
              </h2>
              <p className="mt-4 max-w-xl text-base leading-7 text-slate-600">
                TeleMedCare brings provider discovery, virtual care, and patient tools into one considered digital experience.
              </p>
              <div className="mt-8 grid gap-x-8 gap-y-5 sm:grid-cols-2">
                {[
                  { title: 'Connected Healthcare', icon: HeartPulse },
                  { title: 'Convenient Virtual Care', icon: Video },
                  { title: 'Digital Medical Records', icon: ShieldCheck },
                  { title: 'Patient-Focused Experience', icon: UserRound },
                ].map(({ title, icon: Icon }) => (
                  <div key={title} className="flex items-center gap-3 border-b border-slate-200 pb-4">
                    <Icon className="h-5 w-5 shrink-0 text-[#1D5CE5]" />
                    <span className="text-sm font-bold text-slate-800">{title}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="landing-image-zoom relative overflow-hidden rounded-[28px] bg-[#1C0D36] shadow-xl shadow-slate-900/10">
              <img src={CONSULTATION_IMAGE} alt="A doctor and patient connecting during a healthcare consultation" loading="lazy" className="h-[320px] w-full object-cover sm:h-[390px]" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#1C0D36]/65 via-transparent to-transparent" />
              <p className="absolute bottom-5 left-5 text-sm font-bold text-white sm:bottom-7 sm:left-7">
                A more connected way to navigate care
              </p>
            </div>
          </div>
        </section>

        <section id="specialties" className="landing-reveal mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#1D5CE5]">Medical specialties</p>
              <h2 className="mt-2 text-3xl font-black tracking-tight text-slate-900">Explore care by specialty</h2>
              <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">
                Browse common areas of care and continue to the clinician directory.
              </p>
            </div>
            <button type="button" onClick={() => findCare('')} className="inline-flex items-center gap-1 text-sm font-bold text-[#1D5CE5] hover:text-[#1749B8]">
              Find a doctor <ArrowRight className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {specialtyCards.map(({ name, detail, icon: Icon }) => (
              <button
                type="button"
                key={name}
                onClick={() => findCare(name)}
                className="group rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition duration-200 hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D5CE5]"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-[#1D5CE5] transition group-hover:bg-[#1D5CE5] group-hover:text-white">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="mt-4 block font-extrabold text-slate-900">{name}</span>
                <span className="mt-1 block text-sm leading-5 text-slate-500">{detail}</span>
              </button>
            ))}
          </div>
        </section>

        <section id="services" className="landing-reveal bg-[#F4F7FA] py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#1D5CE5]">Healthcare services</p>
              <h2 className="mt-2 text-3xl font-black tracking-tight text-slate-900">Support for your care journey</h2>
              <p className="mt-3 text-sm leading-6 text-slate-600">
                Explore the tools available through the TeleMedCare patient and care-team portals.
              </p>
            </div>
            <div className="mt-10 grid items-start gap-8 lg:grid-cols-[1.05fr_0.95fr]">
              <article className="group overflow-hidden rounded-[26px] border border-slate-200 bg-white shadow-sm transition hover:shadow-xl hover:shadow-slate-900/10">
                <div className="landing-image-zoom relative overflow-hidden bg-[#1C0D36]">
                  <img src={CONSULTATION_IMAGE} alt="Virtual doctor consultation" loading="lazy" className="h-[260px] w-full object-cover transition sm:h-[310px]" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#1C0D36]/65 via-transparent to-transparent" />
                  <span className="absolute bottom-5 left-5 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-white">
                    <span className="h-2 w-2 rounded-full bg-emerald-300" />
                    Featured service
                  </span>
                </div>
                <div className="p-6 sm:p-8">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-[#1D5CE5]">
                    <featuredService.icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 text-xl font-black text-slate-900">{featuredService.title}</h3>
                  <p className="mt-2 max-w-lg text-sm leading-6 text-slate-600">{featuredService.detail}</p>
                  <button type="button" onClick={() => findCare('')} className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-[#1D5CE5] transition hover:gap-3">
                    Find a Doctor <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </article>
              <div className="grid gap-x-7 sm:grid-cols-2">
                {supportingServices.map(({ title, detail, icon: Icon }) => (
                  <article key={title} className="group border-b border-slate-200 py-5 first:pt-0 sm:first:pt-5">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#1D5CE5] shadow-sm ring-1 ring-slate-200 transition group-hover:bg-blue-50 group-hover:ring-blue-200">
                      <Icon className="h-5 w-5" />
                    </span>
                    <h3 className="mt-4 text-sm font-extrabold text-slate-900">{title}</h3>
                    <p className="mt-1.5 text-xs leading-5 text-slate-500">{detail}</p>
                    <a href="#platform-experience" className="mt-3 inline-flex items-center gap-1 text-[11px] font-bold text-[#1D5CE5] transition group-hover:gap-2">
                      Learn more <ArrowRight className="h-3 w-3" />
                    </a>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section id="how-it-works" className="landing-reveal overflow-hidden bg-[#1C0D36] py-16 text-white sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-300">How it works</p>
              <h2 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">Your Journey to Better Healthcare.</h2>
              <p className="mt-3 text-sm leading-6 text-slate-300">
                Move through the care journey at your pace, from account setup to the information shared after a visit.
              </p>
            </div>
            <div className="relative mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <div aria-hidden="true" className="pointer-events-none absolute left-[9%] right-[9%] top-[22px] hidden h-px bg-gradient-to-r from-blue-400/10 via-blue-300/80 to-emerald-300/10 lg:block" />
              {WORKFLOW_STEPS.map(({ step, title, description, icon: Icon }) => (
                <article key={step} className="relative z-10 rounded-2xl border border-white/10 bg-[#27144A]/80 p-5 backdrop-blur transition duration-200 hover:-translate-y-1 hover:border-blue-300/40 hover:bg-[#27144A]">
                  <div className="flex items-center justify-between">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#1D5CE5] text-white">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="text-sm font-black text-blue-200">{step}</span>
                  </div>
                  <h3 className="mt-5 font-extrabold text-white">{title}</h3>
                  <p className="mt-2 text-sm leading-5 text-slate-300">{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="landing-reveal overflow-hidden py-16 sm:py-20">
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
            <div className="relative min-h-[390px] overflow-hidden rounded-[30px] bg-[#1C0D36] shadow-2xl shadow-slate-900/15">
              <img src={CONSULTATION_IMAGE} alt="A clinician speaking with a patient during a consultation" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#1C0D36]/90 via-[#1C0D36]/15 to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 rounded-2xl border border-white/20 bg-[#1C0D36]/75 p-5 backdrop-blur-md sm:bottom-7 sm:left-7 sm:right-7">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-300">Care that stays connected</p>
                <p className="mt-2 max-w-sm text-xl font-extrabold leading-snug text-white">Explore care options and continue your journey in the patient portal.</p>
              </div>
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#1D5CE5]">Why choose TeleMedCare</p>
              <h2 className="mt-2 text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">Designed Around People. Built for Better Healthcare.</h2>
              <p className="mt-3 max-w-xl text-sm leading-6 text-slate-600">
                Find the tools and care information you need through one connected platform, with the details and availability provided by your care team.
              </p>
              <div className="mt-7 grid gap-4 sm:grid-cols-2">
                {WHY_CHOOSE.map(({ title, detail, icon: Icon }) => (
                  <article key={title} className="flex gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#1D5CE5]">
                      <Icon className="h-5 w-5" />
                    </span>
                    <div>
                      <h3 className="text-sm font-extrabold text-slate-900">{title}</h3>
                      <p className="mt-1 text-xs leading-5 text-slate-500">{detail}</p>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section id="platform-experience" className="landing-reveal overflow-hidden bg-[#1C0D36] py-16 text-white sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-10 grid gap-5 lg:grid-cols-[0.8fr_1.2fr] lg:items-end">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-300">Platform showcase</p>
                <h2 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">Connected care, across every role</h2>
              </div>
              <p className="max-w-2xl text-sm leading-6 text-slate-300">
                Explore illustrative previews inspired by the existing patient, doctor, nurse, and laboratory workspaces. These mockups contain no live or patient-specific data.
              </p>
            </div>

            <div className="grid items-start gap-8 xl:grid-cols-[0.72fr_1.28fr]">
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-1">
                {PLATFORM_EXPERIENCE.map(({ title, detail, icon: Icon }) => (
                  <article key={title} className="flex gap-4 border-l border-white/15 py-1 pl-4 transition hover:border-blue-300">
                    <Icon className="mt-1 h-5 w-5 shrink-0 text-blue-300" />
                    <div>
                      <h3 className="text-sm font-extrabold text-white">{title}</h3>
                      <p className="mt-1.5 text-xs leading-5 text-slate-300">{detail}</p>
                    </div>
                  </article>
                ))}
                <Link to="/login" className="mt-2 inline-flex items-center gap-2 text-sm font-bold text-blue-200 transition hover:text-white">
                  Patient Login <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              <div className="overflow-hidden rounded-[24px] border border-white/15 bg-white text-slate-900 shadow-2xl shadow-black/30">
                <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 sm:px-5">
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1D5CE5] text-white">
                      <Activity className="h-4 w-4" />
                    </span>
                    <span className="text-sm font-extrabold">TeleMedCare</span>
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wide text-slate-500 sm:text-xs">
                    Illustrative interface preview
                  </span>
                </div>
                <div role="tablist" aria-label="Dashboard preview role" className="flex gap-1 overflow-x-auto border-b border-slate-200 bg-slate-50 px-3 py-2 sm:px-4">
                  {DASHBOARD_PREVIEWS.map(({ id, label, icon: Icon }) => (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      aria-selected={previewRole === id}
                      onClick={() => setPreviewRole(id)}
                      className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold transition ${
                        previewRole === id
                          ? 'bg-white text-[#1D5CE5] shadow-sm ring-1 ring-slate-200'
                          : 'text-slate-500 hover:bg-white hover:text-slate-800'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      {label}
                    </button>
                  ))}
                </div>
                <div className="grid min-h-[300px] sm:grid-cols-[160px_1fr]">
                  <aside className="hidden border-r border-slate-200 bg-slate-50 p-4 sm:block">
                    <p className="mb-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">Workspace</p>
                    <ul className="space-y-2">
                      {dashboardPreview.modules.map((module, index) => (
                        <li key={module} className={`rounded-lg px-2.5 py-2 text-[11px] font-semibold ${index === 0 ? 'bg-blue-50 text-[#1D5CE5]' : 'text-slate-500'}`}>
                          {module}
                        </li>
                      ))}
                    </ul>
                  </aside>
                  <div className="p-4 sm:p-6">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#1D5CE5]">{dashboardPreview.label} portal preview</p>
                    <h3 className="mt-1 text-lg font-black text-slate-900">{dashboardPreview.title}</h3>
                    <p className="mt-1 text-xs text-slate-500">Example modules only · no personal information</p>
                    <div className="mt-5 grid gap-3 sm:grid-cols-2">
                      {dashboardPreview.modules.map((module, index) => (
                        <div key={module} className="flex min-h-[82px] items-center gap-3 border border-slate-200 bg-white p-3">
                          <span className={`flex h-9 w-9 shrink-0 items-center justify-center ${index % 2 === 0 ? 'bg-blue-50 text-[#1D5CE5]' : 'bg-emerald-50 text-emerald-700'}`}>
                            {index % 2 === 0 ? <CalendarDays className="h-4 w-4" /> : <ShieldCheck className="h-4 w-4" />}
                          </span>
                          <div>
                            <p className="text-xs font-extrabold text-slate-800">{module}</p>
                            <p className="mt-1 text-[10px] text-slate-500">Workspace module preview</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="landing-reveal bg-[#F4F7FA] py-16 sm:py-20">
          <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-[1fr_0.85fr] lg:items-center lg:px-8">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#1D5CE5]">Patient stories</p>
              <h2 className="mt-2 max-w-2xl text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">Every care story deserves to be told with permission.</h2>
            </div>
            <div className="border-l-2 border-[#1D5CE5] py-2 pl-5 sm:pl-7">
              <p className="text-sm leading-6 text-slate-600">
                We only publish genuine patient testimonials when they have been approved for sharing. No patient stories or ratings are currently configured for this page.
              </p>
            </div>
          </div>
        </section>

        <section id="about" className="landing-reveal mx-auto grid max-w-7xl items-center gap-8 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-20">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#1D5CE5]">About us</p>
            <h2 className="mt-2 text-3xl font-black tracking-tight text-slate-900">Care, connected around you</h2>
          </div>
          <div className="space-y-4 text-sm leading-6 text-slate-600">
            <p>
              TeleMedCare brings patient-facing tools and care-team workflows together, helping people explore clinician profiles, manage appointments, and access connected care information.
            </p>
            <p>
              Our goal is to make the digital steps around care easier to navigate while keeping your care team and your health journey at the center.
            </p>
          </div>
        </section>

        <section className="landing-reveal relative overflow-hidden bg-[#1C0D36] py-14 text-white sm:py-16">
          <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-32 h-80 w-80 rounded-full bg-blue-500/20 blur-3xl" />
          <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:px-6 lg:flex-row lg:items-center lg:px-8">
            <div className="max-w-2xl">
              <h2 className="text-3xl font-black tracking-tight sm:text-4xl">Your Health. Your Time. Your Care.</h2>
              <p className="mt-3 text-sm leading-6 text-slate-300 sm:text-base">
                Experience a more convenient and connected approach to healthcare.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link to="/register" className="inline-flex items-center gap-2 rounded-xl bg-[#1D5CE5] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#1749B8]">
                Get Started <ArrowRight className="h-4 w-4" />
              </Link>
              <button type="button" onClick={() => findCare('')} className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/20">
                Find a Doctor <Stethoscope className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>

        <section id="faq" className="landing-reveal mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#1D5CE5]">Questions and answers</p>
            <h2 className="mt-2 text-3xl font-black tracking-tight text-slate-900">Frequently asked questions</h2>
          </div>
          <div className="mt-8 space-y-3">
            {FAQ_ITEMS.map((item, index) => {
              const isOpen = openFaqIndex === index;
              return (
                <div key={item.question} className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? -1 : index)}
                    aria-expanded={isOpen}
                    aria-controls={`faq-answer-${index}`}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition hover:bg-slate-50"
                  >
                    <span className="text-sm font-bold text-slate-900">{item.question}</span>
                    <ChevronDown className={`h-4 w-4 shrink-0 text-slate-500 transition ${isOpen ? 'rotate-180' : ''}`} />
                  </button>
                  <div className={`grid transition-[grid-template-rows] duration-300 ease-out ${isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
                    <div className="overflow-hidden">
                      <p id={`faq-answer-${index}`} className="border-t border-slate-100 px-5 py-4 text-sm leading-6 text-slate-600">
                        {item.answer}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <LandingFooter onFindDoctors={() => findCare('')} />
    </div>
  );
};

export default LandingPage;
