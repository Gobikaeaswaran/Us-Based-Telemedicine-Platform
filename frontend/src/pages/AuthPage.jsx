import React, { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, Check, Clock, Eye, EyeOff, KeyRound, ShieldCheck, Stethoscope, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch, clearSession, setSession } from '../lib/api';
import { errText, sendFlexible } from '../lib/flex';
import { Btn, C, Chip, Field, Input, Notice, SERIF, Select } from '../components/ui/kit';
import { PulseMark } from '../components/fx/Logo';
import { EASE } from '../lib/fx';

const TABS = [
  { value: 'login', label: 'Sign In' },
  { value: 'register_patient', label: 'New Patient' },
  { value: 'register_doctor', label: 'Doctor Signup' },
];

const DEMOS = [
  { label: 'Patient', sub: 'TX, Spanish, penicillin allergy', email: 'patient@ustelemed.com', password: 'Patient@123', Icon: User },
  { label: 'Medicaid patient', sub: 'CA, $0 no-show exempt', email: 'medicaid@ustelemed.com', password: 'Patient@123', Icon: User },
  { label: 'Dr. Hannah Brooks, MD', sub: '6 states, MFA', email: 'dr.brooks@ustelemed.com', password: 'Doctor@123', Icon: Stethoscope },
  { label: 'Dr. Marcus Chen, MD', sub: 'Pending KYC, MFA', email: 'dr.chen@ustelemed.com', password: 'Doctor@123', Icon: Clock },
  { label: 'Claire Vance, MHA', sub: 'Internal admin, MFA', email: 'admin@ustelemed.com', password: 'Admin@123', Icon: ShieldCheck, admin: true },
];

const tokenOf = (d) => (d && (d.access_token || d.token || d.jwt)) || null;
const mfaTokenOf = (d) =>
  d && (d.mfa_challenge_token || d.mfa_token || d.mfa_session_token || d.challenge_token || d.temp_token || d.pre_auth_token || d.session_token || d.mfa_challenge_id || d.challenge_id);
const needsMfa = (d) =>
  !!(d && (d.mfa_required || d.requires_mfa || d.mfa_needed || d.step === 'mfa' || d.status === 'mfa_required' || (mfaTokenOf(d) && !tokenOf(d))));
const splitName = (full) => {
  const parts = String(full).trim().split(/\s+/);
  return { first: parts[0] || '', last: parts.slice(1).join(' ') };
};

function Stage() {
  const lines = ['A doctor licensed in your state.', 'Your language, translated for your doctor.', 'Prescriptions signed by a human, always.'];
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((v) => (v + 1) % lines.length), 3600);
    return () => clearInterval(t);
  }, [lines.length]);
  return (
    <div className="relative hidden overflow-hidden p-12 lg:flex lg:flex-col lg:justify-between" style={{ backgroundColor: C.navy, color: C.frost }}>
      <motion.div aria-hidden="true" className="pointer-events-none absolute -left-32 -top-32 h-[34rem] w-[34rem] rounded-full" style={{ background: 'radial-gradient(closest-side, rgba(98,167,234,0.5), transparent 70%)' }} animate={{ x: [0, 70, 0], y: [0, 50, 0], scale: [1, 1.15, 1] }} transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }} />
      <motion.div aria-hidden="true" className="pointer-events-none absolute -bottom-40 -right-32 h-[32rem] w-[32rem] rounded-full" style={{ background: 'radial-gradient(closest-side, rgba(242,234,30,0.28), transparent 70%)' }} animate={{ x: [0, -60, 0], y: [0, -40, 0], scale: [1.1, 0.95, 1.1] }} transition={{ duration: 24, repeat: Infinity, ease: 'easeInOut' }} />
      <motion.div aria-hidden="true" className="pointer-events-none absolute right-[10%] top-[8%] h-64 w-64 rounded-full" style={{ background: 'radial-gradient(closest-side, rgba(30,79,168,0.7), transparent 70%)' }} animate={{ x: [0, -30, 0], y: [0, 30, 0] }} transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }} />

      <svg aria-hidden="true" viewBox="0 0 800 200" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 top-1/2 h-40 w-full -translate-y-1/2 overflow-visible">
        <motion.path
          d="M0 100 H220 L245 100 L262 62 L284 142 L310 14 L342 186 L368 100 H470 L490 88 L510 100 H800"
          fill="none" stroke="#A9CDF4" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"
          style={{ filter: 'drop-shadow(0 0 8px rgba(98,167,234,0.9))' }}
          animate={{ pathLength: [0, 1, 1], opacity: [0, 1, 0] }}
          transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut', times: [0, 0.6, 1] }}
        />
      </svg>

      <Link to="/" className="relative inline-flex items-center gap-3" aria-label="US Telemedicine home">
        <PulseMark className="h-10 w-10" />
        <span className="text-[1.3rem] tracking-[-0.02em]" style={{ fontFamily: SERIF }}>US Telemedicine</span>
      </Link>

      <div className="relative">
        <div className="h-[9.5rem] overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.h2
              key={i}
              initial={{ y: 60, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -40, opacity: 0 }}
              transition={{ duration: 0.8, ease: EASE }}
              className="text-[clamp(2.2rem,3.6vw,3.6rem)] font-light italic leading-[1.05] tracking-[-0.03em]"
              style={{ fontFamily: SERIF }}
            >
              {lines[i]}
            </motion.h2>
          </AnimatePresence>
        </div>
        <div className="mt-8 flex flex-wrap gap-2">
          {['HIPAA session protection', '50 states and D.C.', '5 languages'].map((t, k) => (
            <motion.span key={t} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 + k * 0.12, duration: 0.7, ease: EASE }} className="rounded-full px-4 py-1.5 text-sm" style={{ backgroundColor: 'rgba(238,244,252,0.08)', border: '1px solid rgba(98,167,234,0.35)' }}>
              {t}
            </motion.span>
          ))}
        </div>
      </div>
    </div>
  );
}

function SignIn({ adminHint, onNotice }) {
  const { completeLogin, portalPathForRole } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [mfa, setMfa] = useState(null);
  const [code, setCode] = useState('');
  const [devCode, setDevCode] = useState('');

  const finish = async (token, userObj) => {
    if (!token) throw new Error('Sign-in worked but no session token came back.');
    let u = userObj;
    if (!u) {
      setSession(token, null);
      const me = await apiFetch('/auth/me');
      u = (me && me.user) || me;
    }
    completeLogin(token, u);
    navigate(portalPathForRole(u && u.role), { replace: true });
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    onNotice(null);
    setBusy(true);
    try {
      const data = await apiFetch('/auth/login', { method: 'POST', body: JSON.stringify({ email: email.trim(), password }) });
      if (needsMfa(data)) {
        const dev = String((data && (data.dev_totp_code ?? data.totp_dev_code ?? data.dev_code)) || '');
        setMfa({ token: mfaTokenOf(data), email: email.trim() });
        setDevCode(dev);
        setCode(dev);
      } else {
        await finish(tokenOf(data), data && data.user);
      }
    } catch (err) {
      clearSession();
      setError(errText(err));
    } finally {
      setBusy(false);
    }
  };

  const verify = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const t = mfa.token;
      const data = await sendFlexible('/auth/mfa/verify', 'POST', [
        { mfa_challenge_token: t, code }, { email: mfa.email, code, totp_code: code, otp: code, mfa_token: t, challenge_token: t, temp_token: t },
        { mfa_token: t, code },
        { email: mfa.email, code },
      ]);
      await finish(tokenOf(data), data && data.user);
    } catch (err) {
      clearSession();
      setError(errText(err));
    } finally {
      setBusy(false);
    }
  };

  if (mfa) {
    return (
      <motion.form key="mfa" onSubmit={verify} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.5, ease: EASE }} className="space-y-5">
        <button type="button" onClick={() => { setMfa(null); setCode(''); setError(''); }} className="inline-flex items-center gap-2 text-sm text-[#0C1B48]/60 transition-colors hover:text-[#0C1B48]"><ArrowLeft className="h-4 w-4" /> Back</button>
        <div>
          <div className="mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-[#62A7EA]/25 text-[#1E4FA8]"><KeyRound className="h-6 w-6" /></div>
          <h2 className="text-[1.9rem] font-light leading-tight tracking-[-0.02em]" style={{ fontFamily: SERIF }}>Two-step verification</h2>
          <p className="mt-2 text-sm text-[#0C1B48]/65">Enter the 6-digit code from your authenticator app for {mfa.email}.</p>
        </div>
        {devCode ? <Notice tone="warn">Local dev code: <strong className="tabular-nums">{devCode}</strong> (already filled in for you)</Notice> : null}
        <Field label="Authenticator code">
          <Input value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" autoFocus required maxLength={6} placeholder="000000" className="text-center text-[1.8rem] tracking-[0.5em] tabular-nums" />
        </Field>
        <Notice tone="error">{error}</Notice>
        <Btn type="submit" variant="primary" size="lg" loading={busy} disabled={code.length < 6} className="w-full">Verify and continue</Btn>
      </motion.form>
    );
  }

  return (
    <motion.div key="login" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.5, ease: EASE }} className="space-y-6">
      <form onSubmit={submit} className="space-y-4">
        {adminHint ? <Notice tone="info">Staff sign-in. Admin accounts use two-step verification.</Notice> : null}
        <Field label="Email"><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required placeholder="you@example.com" /></Field>
        <Field label="Password">
          <div className="relative">
            <Input type={show ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required placeholder="Your password" className="pr-12" />
            <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-2 text-[#0C1B48]/50 transition-colors hover:text-[#0C1B48]">{show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
          </div>
        </Field>
        <AnimatePresence>{error ? <motion.div key={error} animate={{ x: [0, -8, 8, -5, 5, 0] }} transition={{ duration: 0.4 }}><Notice tone="error">{error}</Notice></motion.div> : null}</AnimatePresence>
        <Btn type="submit" variant="primary" size="lg" loading={busy} className="w-full">Sign in</Btn>
      </form>

      {import.meta.env.DEV ? (
        <div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#0C1B48]/45">Local dev quick fill</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {DEMOS.map((d, i) => (
              <motion.button
                key={d.email}
                type="button"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 + i * 0.06, duration: 0.5, ease: EASE }}
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => { setEmail(d.email); setPassword(d.password); setError(''); }}
                className={`flex items-start gap-3 rounded-2xl border bg-white p-3 text-left transition-colors hover:border-[#62A7EA] ${d.admin && adminHint ? 'border-[#F2EA1E] ring-2 ring-[#F2EA1E]/60' : 'border-[#0C1B48]/10'} ${i === 4 ? 'sm:col-span-2' : ''}`}
              >
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#62A7EA]/20 text-[#1E4FA8]"><d.Icon className="h-4 w-4" /></span>
                <span className="min-w-0"><span className="block truncate text-sm font-semibold">{d.label}</span><span className="block truncate text-xs text-[#0C1B48]/55">{d.sub}</span></span>
              </motion.button>
            ))}
          </div>
        </div>
      ) : null}
    </motion.div>
  );
}

function RegisterPatient({ onDone }) {
  const { meta, completeLogin, portalPathForRole } = useAuth();
  const navigate = useNavigate();
  const [f, setF] = useState({ full_name: '', email: '', password: '', phone: '', state: '', language: 'English', dob: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (f.password.length < 8) { setError('Use a password with at least 8 characters.'); return; }
    if (!f.state) { setError('Choose the state where you live.'); return; }
    if (!f.phone.trim()) { setError('Enter your US phone number.'); return; }
    setBusy(true);
    try {
      const data = await apiFetch('/auth/register/patient', {
        method: 'POST',
        body: JSON.stringify({
          full_name: f.full_name.trim(),
          email: f.email.trim(),
          password: f.password,
          phone_us: f.phone.trim(),
          home_state: f.state,
          preferred_language: f.language,
          date_of_birth: f.dob || null,
        }),
      });
      const tok = tokenOf(data);
      if (tok && data.user) {
        completeLogin(tok, data.user);
        setSession(tok, data.user);
        navigate(portalPathForRole(data.user.role), { replace: true });
      } else {
        onDone(f.email.trim(), 'Account created. Sign in to book your first visit.');
      }
    } catch (err) {
      setError(errText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <motion.form key="rp" onSubmit={submit} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.5, ease: EASE }} className="space-y-4">
      <Field label="Full name"><Input value={f.full_name} onChange={set('full_name')} required autoComplete="name" placeholder="Maria Lopez" /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Email"><Input type="email" value={f.email} onChange={set('email')} required autoComplete="email" /></Field>
        <Field label="Password" hint="At least 8 characters"><Input type="password" value={f.password} onChange={set('password')} required autoComplete="new-password" /></Field>
        <Field label="State where you live"><Select value={f.state} onChange={set('state')} required><option value="">Select a state</option>{meta.us_states.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}</Select></Field>
        <Field label="Preferred language"><Select value={f.language} onChange={set('language')}>{meta.supported_languages.map((l) => <option key={l}>{l}</option>)}</Select></Field>
        <Field label="US phone"><Input type="tel" value={f.phone} onChange={set('phone')} required autoComplete="tel" placeholder="(512) 555-0199" /></Field>
        <Field label="Date of birth (optional)"><Input type="date" value={f.dob} onChange={set('dob')} /></Field>
      </div>
      <Notice tone="error">{error}</Notice>
      <Btn type="submit" variant="primary" size="lg" loading={busy} className="w-full">Create patient account</Btn>
    </motion.form>
  );
}

function RegisterDoctor({ onDone }) {
  const { meta } = useAuth();
  const [f, setF] = useState({ full_name: '', email: '', password: '', phone: '', npi: '', specialty: '', timezone: meta.us_timezones[0], live: meta.default_live_video_fee_usd, express: meta.default_async_express_fee_usd, languages: ['English'] });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));
  const toggle = (l) => setF((p) => ({ ...p, languages: p.languages.includes(l) ? p.languages.filter((x) => x !== l) : [...p.languages, l] }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!/^\d{10}$/.test(f.npi)) { setError('NPI must be exactly 10 digits.'); return; }
    if (f.password.length < 8) { setError('Use a password with at least 8 characters.'); return; }
    if (!f.phone.trim()) { setError('Enter your US phone number.'); return; }
    if (!f.languages.length) { setError('Pick at least one language you can treat in.'); return; }
    setBusy(true);
    try {
      await apiFetch('/auth/register/doctor', {
        method: 'POST',
        body: JSON.stringify({
          full_name: f.full_name.trim(),
          email: f.email.trim(),
          password: f.password,
          phone_us: f.phone.trim(),
          npi_number: f.npi,
          specialty: f.specialty || 'Family Medicine',
          timezone: f.timezone,
          languages_spoken: f.languages,
          live_video_fee_usd: Number(f.live),
          async_express_fee_usd: Number(f.express),
        }),
      });
      setPending(true);
    } catch (err) {
      setError(errText(err));
    } finally {
      setBusy(false);
    }
  };

  if (pending) {
    return (
      <motion.div key="pend" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6, ease: EASE }} className="rounded-[1.75rem] bg-[#0C1B48] p-8 text-[#EEF4FC]">
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', delay: 0.2 }} className="grid h-14 w-14 place-items-center rounded-full bg-[#F2EA1E] text-[#0C1B48]"><Check className="h-7 w-7" strokeWidth={3} /></motion.div>
        <h2 className="mt-5 text-[1.9rem] font-light leading-tight" style={{ fontFamily: SERIF }}>Application received</h2>
        <p className="mt-3 text-[0.95rem] leading-relaxed text-[#EEF4FC]/75">Your status is <strong className="text-[#F2EA1E]">Pending KYC</strong>. Sign in, add each state license with its certificate, and our team will verify them. Patients can book you in a state once it is approved.</p>
        <Btn variant="lemon" size="lg" className="mt-6" onClick={() => onDone(f.email.trim(), 'Doctor account created. Sign in to add your state licenses.')}>Go to sign in</Btn>
      </motion.div>
    );
  }

  return (
    <motion.form key="rd" onSubmit={submit} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.5, ease: EASE }} className="space-y-4">
      <Field label="Full name (with credentials)"><Input value={f.full_name} onChange={set('full_name')} required placeholder="Hannah Brooks, MD" /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Email"><Input type="email" value={f.email} onChange={set('email')} required autoComplete="email" /></Field>
        <Field label="Password" hint="At least 8 characters"><Input type="password" value={f.password} onChange={set('password')} required autoComplete="new-password" /></Field>
        <Field label="NPI number" hint="10 digits"><Input value={f.npi} onChange={(e) => setF((p) => ({ ...p, npi: e.target.value.replace(/\D/g, '').slice(0, 10) }))} inputMode="numeric" required placeholder="1234567890" className="tabular-nums" /></Field>
        <Field label="Specialty"><Input value={f.specialty} onChange={set('specialty')} list="specialty-list" placeholder="Family Medicine" /><datalist id="specialty-list">{['Family Medicine', 'Internal Medicine', 'Pediatrics', 'Dermatology', 'Urgent Care', 'Women\'s Health', 'Psychiatry'].map((s) => <option key={s} value={s} />)}</datalist></Field>
        <Field label="Live video fee (USD)"><Input type="number" min="0" step="1" value={f.live} onChange={set('live')} required /></Field>
        <Field label="Async express fee (USD)"><Input type="number" min="0" step="1" value={f.express} onChange={set('express')} required /></Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="US phone"><Input type="tel" value={f.phone} onChange={set('phone')} required autoComplete="tel" placeholder="(512) 555-0199" /></Field>
        <Field label="Time zone"><Select value={f.timezone} onChange={set('timezone')}>{meta.us_timezones.map((z) => <option key={z}>{z}</option>)}</Select></Field>
      </div>
      <div>
        <span className="mb-1.5 block text-[0.78rem] font-semibold tracking-wide text-[#0C1B48]/70">Languages you treat in</span>
        <div className="flex flex-wrap gap-2">
          {meta.supported_languages.map((l) => {
            const on = f.languages.includes(l);
            return (
              <motion.button key={l} type="button" whileTap={{ scale: 0.94 }} onClick={() => toggle(l)} aria-pressed={on} className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-medium transition-colors ${on ? 'border-[#0C1B48] bg-[#0C1B48] text-[#EEF4FC]' : 'border-[#0C1B48]/20 bg-white text-[#0C1B48]/75 hover:border-[#62A7EA]'}`}>
                {on ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : null}{l}
              </motion.button>
            );
          })}
        </div>
      </div>
      <Notice tone="error">{error}</Notice>
      <Btn type="submit" variant="primary" size="lg" loading={busy} className="w-full">Apply as a doctor</Btn>
    </motion.form>
  );
}

export default function AuthPage() {
  const { user, portalPathForRole } = useAuth();
  const [params] = useSearchParams();
  const asTab = (p) => (['register_patient', 'register_doctor'].includes(p) ? p : 'login');
  const [tab, setTab] = useState(asTab(params.get('tab')));
  const [notice, setNotice] = useState(null);
  const timeout = params.get('timeout') === '1';
  const adminHint = params.get('role') === 'admin';

  useEffect(() => { setTab(asTab(params.get('tab'))); }, [params]);
  useEffect(() => { document.title = 'Sign in | US Telemedicine'; }, []);

  if (user) return <Navigate to={portalPathForRole(user.role)} replace />;

  const heading = tab === 'login' ? (adminHint ? 'Staff sign in' : 'Welcome back') : tab === 'register_patient' ? 'Create your patient account' : 'Join as a doctor';

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]" style={{ backgroundColor: C.frost, color: C.navy }}>
      <Stage />
      <div className="relative flex items-start justify-center overflow-y-auto px-5 py-8 sm:px-10 lg:items-center lg:py-12">
        <motion.div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full" style={{ background: 'radial-gradient(closest-side, rgba(98,167,234,0.35), transparent 70%)' }} animate={{ x: [0, -30, 0], y: [0, 30, 0] }} transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }} />
        <div className="relative w-full max-w-lg">
          <div className="mb-8 flex items-center justify-between lg:hidden">
            <Link to="/" className="inline-flex items-center gap-2"><PulseMark className="h-9 w-9" /><span className="text-lg" style={{ fontFamily: SERIF }}>US Telemedicine</span></Link>
          </div>
          <div className="mb-6 hidden lg:block"><Link to="/" className="inline-flex items-center gap-2 text-sm text-[#0C1B48]/60 transition-colors hover:text-[#0C1B48]"><ArrowLeft className="h-4 w-4" /> Back to home</Link></div>

          {timeout ? <div className="mb-5"><Notice tone="warn"><strong>You were signed out.</strong> For HIPAA protection we end sessions after 15 minutes of inactivity. Sign in again to continue.</Notice></div> : null}
          {notice ? <div className="mb-5"><Notice tone="ok">{notice}</Notice></div> : null}

          <motion.h1 key={heading} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: EASE }} className="text-[clamp(2.1rem,4.4vw,3.2rem)] font-light leading-[1.02] tracking-[-0.03em]" style={{ fontFamily: SERIF }}>{heading}</motion.h1>

          <div className="mb-7 mt-6 inline-flex max-w-full overflow-x-auto rounded-full bg-[#0C1B48]/5 p-1" role="tablist">
            {TABS.map((t) => {
              const on = tab === t.value;
              return (
                <button key={t.value} type="button" role="tab" aria-selected={on} onClick={() => { setTab(t.value); setNotice(null); }} className="relative whitespace-nowrap rounded-full px-4 py-2.5 text-sm font-semibold transition-colors" style={{ color: on ? C.frost : 'rgba(12,27,72,0.7)' }}>
                  {on ? <motion.span layoutId="auth-tab" className="absolute inset-0 rounded-full" style={{ backgroundColor: C.navy }} transition={{ type: 'spring', stiffness: 400, damping: 32 }} /> : null}
                  <span className="relative">{t.label}</span>
                </button>
              );
            })}
          </div>

          <AnimatePresence mode="wait">
            {tab === 'login' && <SignIn key="login" adminHint={adminHint} onNotice={setNotice} />}
            {tab === 'register_patient' && <RegisterPatient key="rp" onDone={(email, msg) => { setTab('login'); setNotice(msg); }} />}
            {tab === 'register_doctor' && <RegisterDoctor key="rd" onDone={(email, msg) => { setTab('login'); setNotice(msg); }} />}
          </AnimatePresence>

          <p className="mt-8 text-xs leading-relaxed text-[#0C1B48]/50">Not for emergencies. Call 911, or call or text 988 for crisis support. Sessions end after 15 idle minutes to protect health information.</p>
        </div>
      </div>
    </div>
  );
}