import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Activity, AlertTriangle, CalendarClock, Check, ChevronDown, CreditCard, Download, FileText, HeartPulse, Languages, Paperclip, Pill, Search, Send, Stethoscope, Upload, User, Video, ShieldCheck, Clock, MapPin } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { errText, fmtWhen, humanize, nameOf, pickList, saveBlob, sendFlexible } from '../lib/flex';
import PortalShell from '../components/PortalShell';
import LiveNumber from '../components/fx/LiveNumber';
import { Btn, C, Card, Chip, Empty, Field, Input, Notice, Pretty, Reveal, SectionHead, Seg, SERIF, Select, Spinner, Textarea } from '../components/ui/kit';
import { EASE } from '../lib/fx';

const TABS = [
  { id: 'book', label: 'Find doctors and book', short: 'Book', icon: Stethoscope, heading: 'Find a doctor', subtitle: 'Choose your state first. You will only see doctors licensed where you are right now.' },
  { id: 'visits', label: 'My visits, video and eRx', short: 'Visits', icon: Video, heading: 'My visits', subtitle: 'Check in to the waiting room, join your video visit, message your doctor, and download prescriptions.' },
  { id: 'labs', label: 'Labs and day-3 vitals', short: 'Labs', icon: Activity, heading: 'Labs and vitals', subtitle: 'Log how you feel and get lab reports explained in plain language.' },
  { id: 'profile', label: 'Profile, pharmacy and ID', short: 'Profile', icon: User, heading: 'Your profile', subtitle: 'Keep your details, preferred pharmacy, insurance card, and photo ID up to date.' },
];

const dId = (d) => (d && (d.doctor_id ?? d.id ?? d.user_id));
const initials = (s) => String(s).replace(/^Dr\.?\s*/i, '').split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

/* ---------------------------------------------------------------- BOOK */

function normSlots(list, tz) {
  return list
    .map((s) => {
      const v = typeof s === 'string' ? s : (s && (s.start ?? s.start_time ?? s.slot_start ?? s.starts_at ?? s.datetime ?? s.iso ?? s.time)) || '';
      if (!v) return null;
      const d = new Date(v);
      if (Number.isNaN(d.getTime())) return { value: v, day: 'Available', time: String((s && s.label) || v) };
      const f = (o) => new Intl.DateTimeFormat('en-US', { timeZone: tz, ...o }).format(d);
      return { value: v, day: f({ weekday: 'short', month: 'short', day: 'numeric' }), time: f({ hour: 'numeric', minute: '2-digit' }) };
    })
    .filter(Boolean);
}

function SlotPicker({ slots, value, onChange, loading }) {
  const days = useMemo(() => {
    const m = new Map();
    slots.forEach((s) => { if (!m.has(s.day)) m.set(s.day, []); m.get(s.day).push(s); });
    return [...m.entries()];
  }, [slots]);
  const [day, setDay] = useState(null);
  if (loading) return <div className="grid grid-cols-3 gap-2">{[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="h-10 animate-pulse rounded-xl bg-[#0C1B48]/10" />)}</div>;
  if (!days.length) return <Notice tone="info">No open times for this doctor in your time zone right now. Try another doctor or check back soon.</Notice>;
  const cur = days.find(([d]) => d === day) || days[0];
  return (
    <div>
      <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
        {days.map(([d]) => (
          <button key={d} type="button" onClick={() => setDay(d)} className="shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition-colors" style={{ backgroundColor: cur[0] === d ? C.navy : '#fff', color: cur[0] === d ? C.frost : C.navy, borderColor: cur[0] === d ? C.navy : 'rgba(12,27,72,0.15)' }}>{d}</button>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {cur[1].map((s, i) => {
          const on = value === s.value;
          return (
            <motion.button key={s.value} type="button" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03, duration: 0.4, ease: EASE }} whileHover={{ y: -2 }} whileTap={{ scale: 0.95 }} onClick={() => onChange(s.value)} aria-pressed={on} className="rounded-xl border px-2 py-2.5 text-sm font-semibold transition-colors" style={{ backgroundColor: on ? C.lemon : '#fff', borderColor: on ? C.lemon : 'rgba(12,27,72,0.15)', color: C.navy }}>{s.time}</motion.button>
          );
        })}
      </div>
    </div>
  );
}

function BookTab({ onBooked }) {
  const { meta, setRedFlagAlert } = useAuth();
  const states = meta.us_states;
  const tzs = meta.us_timezones;
  const [stateCode, setStateCode] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [language, setLanguage] = useState('');
  const [tz, setTz] = useState(() => {
    try { const z = Intl.DateTimeFormat().resolvedOptions().timeZone; return tzs.includes(z) ? z : tzs[0]; } catch { return tzs[0]; }
  });
  const [all, setAll] = useState([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const [doc, setDoc] = useState(null);
  const [vt, setVt] = useState('live_video');
  const [slots, setSlots] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slot, setSlot] = useState('');
  const [form, setForm] = useState({ condition: meta.allowed_conditions[0] || '', chief_complaint: '', language: 'English', payment_method: 'stripe_card' });
  const [busy, setBusy] = useState(false);
  const [bookErr, setBookErr] = useState('');
  const [done, setDone] = useState(null);

  useEffect(() => {
    apiFetch('/patients/me').then((d) => {
      const p = (d && (d.patient || d.profile)) || d || {};
      const st = p.state || p.state_code || p.home_state;
      if (st) setStateCode((s) => s || st);
      const lg = p.preferred_language || p.language;
      if (lg && meta.supported_languages.includes(lg)) setForm((f) => ({ ...f, language: lg }));
    }).catch(() => {});
  }, [meta.supported_languages]);

  useEffect(() => {
    setDoc(null);
    if (!stateCode) { setAll([]); return undefined; }
    let live = true;
    setLoading(true);
    setErr('');
    apiFetch(`/doctors/discover?state=${stateCode}`)
      .then((d) => { if (live) setAll(pickList(d)); })
      .catch((e) => { if (live) { setErr(errText(e)); setAll([]); } })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [stateCode]);

  const specialties = useMemo(() => [...new Set(all.map((d) => d.specialty).filter(Boolean))], [all]);
  const shown = useMemo(
    () => all.filter((d) =>
      (!specialty || String(d.specialty || '').toLowerCase() === specialty.toLowerCase()) &&
      (!language || !Array.isArray(d.languages_spoken ?? d.languages) || (d.languages_spoken ?? d.languages).some((l) => String(l).toLowerCase() === language.toLowerCase()))
    ),
    [all, specialty, language]
  );

  useEffect(() => {
    setSlot('');
    setSlots([]);
    if (!doc || vt !== 'live_video') return undefined;
    let live = true;
    setSlotsLoading(true);
    apiFetch(`/doctors/${dId(doc)}/available-slots?patient_timezone=${encodeURIComponent(tz)}`)
      .then((d) => { if (live) setSlots(normSlots(pickList(d, ['slots', 'available_slots']), tz)); })
      .catch(() => { if (live) setSlots([]); })
      .finally(() => { if (live) setSlotsLoading(false); });
    return () => { live = false; };
  }, [doc, vt, stateCode, tz]);

  const live$ = doc ? (doc.live_video_fee_usd ?? doc.video_fee_usd ?? doc.live_fee_usd ?? meta.default_live_video_fee_usd) : meta.default_live_video_fee_usd;
  const async$ = doc ? (doc.async_express_fee_usd ?? doc.async_fee_usd ?? doc.express_fee_usd ?? meta.default_async_express_fee_usd) : meta.default_async_express_fee_usd;
  const price = vt === 'live_video' ? live$ : async$;

  const submit = async (e) => {
    e.preventDefault();
    setBookErr('');
    if (vt === 'live_video' && !slot) { setBookErr('Choose a time slot first.'); return; }
    if (form.chief_complaint.trim().length < 3) { setBookErr('Tell your doctor briefly what is wrong.'); return; }
    setBusy(true);
    try {
      const body = {
        doctor_id: dId(doc),
        visit_type: vt,
        patient_physical_state: stateCode,
        patient_timezone: tz,
        scheduled_start_utc: vt === 'live_video' ? slot : null,
        condition_category: form.condition,
        chief_complaint: form.chief_complaint.trim(),
        preferred_language: form.language,
        payment_method: form.payment_method,
      };
      const res = await apiFetch('/appointments', { method: 'POST', body: JSON.stringify(body) });
      const a = (res && (res.appointment || res)) || {};
      setDone({ id: a.appointment_id ?? a.id ?? (res && res.appointment_id), at: slot });
    } catch (err2) {
      if (err2 && err2.detail && err2.detail.red_flag) {
        setRedFlagAlert(err2.detail.red_flag);
        setBookErr('Booking stopped: what you described matched emergency signs.');
      } else {
        setBookErr(errText(err2));
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
      <div className="space-y-5">
        <Card>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Your state (required)" className="sm:col-span-2">
              <Select value={stateCode} onChange={(e) => setStateCode(e.target.value)}>
                <option value="">Select the state you are in</option>
                {states.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}
              </Select>
            </Field>
            <Field label="Specialty"><Select value={specialty} onChange={(e) => setSpecialty(e.target.value)} disabled={!specialties.length}><option value="">Any specialty</option>{specialties.map((s) => <option key={s}>{s}</option>)}</Select></Field>
            <Field label="Language"><Select value={language} onChange={(e) => setLanguage(e.target.value)}><option value="">Any language</option>{meta.supported_languages.map((l) => <option key={l}>{l}</option>)}</Select></Field>
            <Field label="Show times in" className="sm:col-span-2"><Select value={tz} onChange={(e) => setTz(e.target.value)}>{tzs.map((z) => <option key={z}>{z}</option>)}</Select></Field>
          </div>
        </Card>

        {!stateCode ? <Empty icon={MapPin} title="Pick your state to begin" body="Doctors must be licensed in the state where you are during the visit." /> : null}
        {stateCode && loading ? <Spinner label="Finding doctors" /> : null}
        <Notice tone="error">{err}</Notice>
        {stateCode && !loading && !err && !shown.length ? <Empty icon={Search} title="No doctors match yet" body="Try another language or specialty, or check back as more doctors are verified." /> : null}

        <div className="space-y-3">
          {shown.map((d, i) => {
            const on = doc && dId(doc) === dId(d);
            const nm = nameOf(d);
            const langs = Array.isArray(d.languages) ? d.languages : [];
            return (
              <motion.button
                key={dId(d) ?? i}
                type="button"
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i, 8) * 0.06, duration: 0.6, ease: EASE }}
                whileHover={{ y: -4 }}
                onClick={() => { setDoc(d); setDone(null); setBookErr(''); }}
                aria-pressed={on}
                className="flex w-full items-center gap-4 rounded-[1.5rem] border p-4 text-left transition-colors sm:p-5"
                style={{ backgroundColor: on ? C.navy : '#fff', color: on ? C.frost : C.navy, borderColor: on ? C.navy : 'rgba(12,27,72,0.1)', boxShadow: on ? '0 24px 50px -28px rgba(12,27,72,0.7)' : '0 14px 40px -30px rgba(12,27,72,0.35)' }}
              >
                <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl text-lg font-semibold" style={{ background: 'linear-gradient(135deg,#62A7EA,#F2EA1E)', color: C.navy, fontFamily: SERIF }}>{initials(nm)}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[1.1rem]" style={{ fontFamily: SERIF }}>{nm}</span>
                  <span className="block truncate text-sm opacity-65">{d.specialty || 'General care'}</span>
                  <span className="mt-2 flex flex-wrap gap-1.5">
                    {langs.slice(0, 4).map((l) => <Chip key={l} tone={on ? 'onDark' : 'soft'}>{l}</Chip>)}
                    <Chip tone={on ? 'onDark' : 'glacier'}><ShieldCheck className="h-3 w-3" /> Licensed in {stateCode}</Chip>
                  </span>
                </span>
                <span className="hidden text-right sm:block"><span className="block text-xs opacity-60">from</span><span className="block text-2xl" style={{ fontFamily: SERIF }}>${d.async_express_fee_usd ?? d.async_fee_usd ?? meta.default_async_express_fee_usd}</span></span>
              </motion.button>
            );
          })}
        </div>
      </div>

      <div className="lg:sticky lg:top-8 lg:self-start">
        <AnimatePresence mode="wait">
          {done ? (
            <motion.div key="done" initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6, ease: EASE }} className="rounded-[1.75rem] p-8" style={{ backgroundColor: C.navy, color: C.frost }}>
              <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', delay: 0.2 }} className="grid h-14 w-14 place-items-center rounded-full" style={{ backgroundColor: C.lemon, color: C.navy }}><Check className="h-7 w-7" strokeWidth={3} /></motion.div>
              <h3 className="mt-5 text-[2rem] font-light leading-tight" style={{ fontFamily: SERIF }}>You are booked.</h3>
              <p className="mt-3 text-[0.95rem] leading-relaxed opacity-75">{vt === 'live_video' && done.at ? `Your visit with ${nameOf(doc)} is on ${fmtWhen(done.at, tz)}.` : `Your express consult with ${nameOf(doc)} has started. Message them from My visits.`}</p>
              <Btn variant="lemon" size="lg" className="mt-6" onClick={() => onBooked(done.id)}>Go to my visits</Btn>
            </motion.div>
          ) : !doc ? (
            <motion.div key="none" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <Empty icon={CalendarClock} title="Pick a doctor" body="Your visit type, time, and payment appear here." />
            </motion.div>
          ) : (
            <motion.form key={String(dId(doc))} onSubmit={submit} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.5, ease: EASE }}>
              <Card className="space-y-5">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0C1B48]/45">Booking with</p>
                  <p className="text-[1.5rem] font-light leading-tight" style={{ fontFamily: SERIF }}>{nameOf(doc)}</p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {[['live_video', 'Live HD video', live$, Video], ['async_express', 'Async express, no video', async$, Languages]].map(([v, label, fee, Ico]) => {
                    const on = vt === v;
                    return (
                      <motion.button key={v} type="button" whileHover={{ y: -3 }} whileTap={{ scale: 0.97 }} onClick={() => setVt(v)} aria-pressed={on} className="rounded-2xl border p-4 text-left transition-colors" style={{ backgroundColor: on ? C.lemon : '#fff', borderColor: on ? C.lemon : 'rgba(12,27,72,0.15)' }}>
                        <Ico className="h-5 w-5" />
                        <span className="mt-3 block text-sm font-semibold leading-tight">{label}</span>
                        <span className="mt-1 block text-[1.8rem] font-light leading-none" style={{ fontFamily: SERIF }}>${fee}</span>
                      </motion.button>
                    );
                  })}
                </div>

                {vt === 'live_video' ? (
                  <div><span className="mb-2 block text-[0.78rem] font-semibold tracking-wide text-[#0C1B48]/70">Pick a time ({tz.replace('America/', '').replace('Pacific/', '').replace('_', ' ')})</span><SlotPicker slots={slots} value={slot} onChange={setSlot} loading={slotsLoading} /></div>
                ) : (
                  <Notice tone="info">No appointment time needed. Write in your language and your doctor replies in the chat.</Notice>
                )}

                <Field label="Condition"><Select value={form.condition} onChange={(e) => setForm({ ...form, condition: e.target.value })}>{meta.allowed_conditions.map((c) => <option key={c}>{c}</option>)}</Select></Field>
                <Field label="What is the main problem?" hint="Emergency signs stop the booking and point you to 911 or 988."><Textarea value={form.chief_complaint} onChange={(e) => setForm({ ...form, chief_complaint: e.target.value })} required placeholder="Sore throat since Monday, no fever" /></Field>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Visit language"><Select value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value })}>{meta.supported_languages.map((l) => <option key={l}>{l}</option>)}</Select></Field>
                  <Field label="Payment"><Select value={form.payment_method} onChange={(e) => setForm({ ...form, payment_method: e.target.value })}><option value="stripe_card">Credit or debit card</option><option value="hsa_fsa">HSA / FSA</option><option value="insurance_copay">Insurance copay</option></Select></Field>
                </div>

                <Notice tone="error">{bookErr}</Notice>
                <div className="flex items-center justify-between rounded-2xl bg-[#0C1B48]/5 px-4 py-3">
                  <span className="text-sm text-[#0C1B48]/65">Total today</span>
                  <span className="text-[1.8rem] font-light" style={{ fontFamily: SERIF }}>$<LiveNumber value={Number(price) || 0} /></span>
                </div>
                <Btn type="submit" variant="primary" size="lg" loading={busy} className="w-full">{vt === 'live_video' ? 'Confirm and book' : 'Start express consult'}</Btn>
              </Card>
            </motion.form>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------- VISITS */

function WaitingRoom({ id }) {
  const { meta } = useAuth();
  const [st, setSt] = useState(null);
  const [err, setErr] = useState('');
  const [target, setTarget] = useState(null);
  const [now, setNow] = useState(Date.now());
  const [phys, setPhys] = useState('');
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [joining, setJoining] = useState(false);

  const load = useCallback(async () => {
    try {
      const d = await apiFetch(`/appointments/${id}/waiting-room/status`);
      setSt(d);
      const secs = d && (d.seconds_remaining ?? d.remaining_seconds ?? d.checkin_seconds_remaining ?? (d.minutes_remaining != null ? d.minutes_remaining * 60 : null));
      if (secs != null) setTarget(Date.now() + secs * 1000);
      else if (d && (d.checkin_deadline || d.deadline)) { const t = Date.parse(d.checkin_deadline || d.deadline); if (!Number.isNaN(t)) setTarget(t); }
      setErr('');
    } catch (e) { setErr(errText(e)); }
  }, [id]);

  useEffect(() => { load(); const t = setInterval(load, 20000); return () => clearInterval(t); }, [load]);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);

  const status = String((st && (st.status ?? st.state)) || '').toLowerCase();
  const noShow = !!st && (st.no_show === true || status.includes('no_show') || status.includes('no-show'));
  const unlocked = !!st && (st.can_join === true || st.join_unlocked === true || st.video_unlocked === true || st.unlocked === true || st.video_room_unlocked === true);
  const checkedIn = !!st && (st.checked_in === true || status.includes('checked'));
  const secs = target ? Math.max(0, Math.round((target - now) / 1000)) : 900;
  const expired = !!target && secs === 0;
  useEffect(() => { if (expired && !noShow) load(); }, [expired, noShow, load]);

  const checkIn = async () => {
    setBusy(true); setErr('');
    try {
      const fd = new FormData();
      fd.append('confirmed_physical_state', phys);
      await apiFetch(`/appointments/${id}/waiting-room/check-in`, { method: 'POST', body: fd });
      await load();
    } catch (e) { setErr(errText(e)); } finally { setBusy(false); }
  };

  const join = async () => {
    setJoining(true); setErr('');
    try {
      const d = await apiFetch(`/appointments/${id}/video-room`);
      const url = d && (d.video_room_url ?? d.url ?? d.join_url ?? d.room_url);
      if (url) window.open(url, '_blank', 'noopener'); else setErr('The video room link is not available yet.');
    } catch (e) { setErr(errText(e)); } finally { setJoining(false); }
  };

  if (!st && !err) return <Spinner label="Opening the waiting room" />;
  const R = 54; const circ = 2 * Math.PI * R;
  const waived = !!st && (st.medicaid_waiver || st.medicaid_no_show_waiver || st.no_show_fee_waived || st.medicaid_no_show_exempt || st.waived);

  if (noShow) {
    return (
      <div className="space-y-3">
        <Notice tone="error"><strong>Marked as a no-show.</strong> The 15-minute check-in window ended before you confirmed.</Notice>
        <div className="flex flex-wrap gap-2">
          <Chip tone="coral">insurance_claim_eligible = {String(st && st.insurance_claim_eligible === undefined ? false : st.insurance_claim_eligible)}</Chip>
          {waived ? <Chip tone="glacier"><Check className="h-3 w-3" /> Medicaid $0 no-show waiver applied</Chip> : null}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-5">
        <div className="relative h-32 w-32 shrink-0">
          <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden="true">
            <circle cx="60" cy="60" r={R} fill="none" stroke="rgba(12,27,72,0.1)" strokeWidth="7" />
            <circle cx="60" cy="60" r={R} fill="none" stroke={secs <= 120 ? C.coral : C.glacier} strokeWidth="7" strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={circ * (1 - Math.min(1, secs / 900))} style={{ transition: 'stroke-dashoffset 1s linear' }} />
          </svg>
          <div className="absolute inset-0 grid place-items-center text-center">
            <span><span className="block text-[1.9rem] font-light leading-none tabular-nums" style={{ fontFamily: SERIF }}>{String(Math.floor(secs / 60)).padStart(2, '0')}:{String(secs % 60).padStart(2, '0')}</span><span className="text-[0.65rem] uppercase tracking-wider text-[#0C1B48]/50">to check in</span></span>
          </div>
        </div>
        <div className="min-w-0 flex-1">
          {checkedIn ? <Chip tone="glacier"><Check className="h-3 w-3" /> You are checked in</Chip> : <Chip tone="lemon"><Clock className="h-3 w-3" /> Check in within 15 minutes</Chip>}
          <p className="mt-2 text-sm text-[#0C1B48]/65">{unlocked ? 'Your doctor is ready. Join when you are.' : checkedIn ? 'Waiting for your doctor to open the room.' : 'Confirm where you are physically so your doctor is licensed to treat you.'}</p>
        </div>
      </div>

      {!checkedIn ? (
        <div className="space-y-3 rounded-2xl bg-[#0C1B48]/5 p-4">
          <Field label="I am physically in this state right now"><Select value={phys} onChange={(e) => setPhys(e.target.value)}><option value="">Select state</option>{meta.us_states.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}</Select></Field>
          <label className="flex cursor-pointer items-start gap-3 text-sm"><input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} className="mt-1 h-4 w-4 accent-[#0C1B48]" /> I confirm I am in the state selected above and ready for my visit.</label>
          <Btn variant="primary" loading={busy} disabled={!phys || !ok} onClick={checkIn}>Check in to waiting room</Btn>
        </div>
      ) : null}

      {unlocked ? (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <Btn variant="lemon" size="lg" loading={joining} onClick={join}><Video className="h-5 w-5" /> Join video visit</Btn>
          {st && st.insurance_claim_eligible === false ? <p className="mt-2 text-xs text-[#0C1B48]/55">insurance_claim_eligible = false</p> : null}
        </motion.div>
      ) : null}
      <Notice tone="error">{err}</Notice>
    </div>
  );
}

function RxList({ id }) {
  const [rx, setRx] = useState(null);
  const [err, setErr] = useState('');
  const [busyId, setBusyId] = useState(null);
  useEffect(() => { apiFetch(`/appointments/${id}/prescriptions`).then((d) => setRx(pickList(d, ['prescriptions']))).catch((e) => { setErr(errText(e)); setRx([]); }); }, [id]);
  const pdf = async (r) => {
    const rid = r.id ?? r.rx_id ?? r.prescription_id;
    setBusyId(rid); setErr('');
    try { saveBlob(await apiFetch(`/appointments/${id}/prescriptions/${rid}/pdf`, { responseType: 'blob' }), `eRx-${rid}.pdf`); } catch (e) { setErr(errText(e)); } finally { setBusyId(null); }
  };
  if (rx == null) return <Spinner label="Loading prescriptions" />;
  return (
    <div className="space-y-3">
      <Notice tone="error">{err}</Notice>
      {!rx.length ? <Empty icon={Pill} title="No signed prescriptions yet" body="They appear here after your doctor reviews and signs them." /> : null}
      {rx.map((r, i) => {
        const rid = r.id ?? r.rx_id ?? r.prescription_id ?? i;
        return (
          <div key={rid} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#0C1B48]/10 bg-white p-4">
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#F2EA1E]/60"><Pill className="h-5 w-5" /></span>
              <div className="min-w-0">
                <p className="truncate font-semibold">{r.medication ?? r.drug_name ?? r.medication_name ?? r.name ?? 'Prescription'}</p>
                <p className="truncate text-sm text-[#0C1B48]/60">{r.sig ?? r.directions ?? r.instructions ?? r.dosage ?? ''}</p>
              </div>
            </div>
            <div className="flex items-center gap-2"><Chip tone="glacier"><ShieldCheck className="h-3 w-3" /> {r.status || 'Signed'}</Chip><Btn size="sm" variant="ghost" loading={busyId === rid} onClick={() => pdf(r)}><Download className="h-4 w-4" /> eRx PDF</Btn></div>
          </div>
        );
      })}
    </div>
  );
}

function Records({ id }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const go = async () => {
    setBusy(true); setErr(''); setMsg('');
    try {
      const d = await apiFetch(`/appointments/${id}/fhir-export`);
      saveBlob(new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' }), `fhir-r4-${id}.json`);
      setMsg(`Downloaded${d && Array.isArray(d.entry) ? ` (${d.entry.length} resources)` : ''}.`);
    } catch (e) { setErr(errText(e)); } finally { setBusy(false); }
  };
  return (
    <div className="space-y-3">
      <p className="text-sm text-[#0C1B48]/65">Download this visit as an HL7 FHIR R4 JSON file to share with another provider or app.</p>
      <Btn variant="primary" loading={busy} onClick={go}><FileText className="h-4 w-4" /> Export FHIR R4 JSON</Btn>
      <Notice tone="ok">{msg}</Notice>
      <Notice tone="error">{err}</Notice>
    </div>
  );
}

function Chat({ id }) {
  const { user, meta } = useAuth();
  const [msgs, setMsgs] = useState(null);
  const [text, setText] = useState('');
  const [lang, setLang] = useState('English');
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const box = useRef(null);
  const fileRef = useRef(null);

  const load = useCallback(async () => {
    try { setMsgs(pickList(await apiFetch(`/appointments/${id}/messages`), ['messages'])); } catch (e) { setErr(errText(e)); setMsgs((m) => m || []); }
  }, [id]);
  useEffect(() => { load(); const t = setInterval(load, 12000); return () => clearInterval(t); }, [load]);
  useEffect(() => { if (box.current) box.current.scrollTop = box.current.scrollHeight; }, [msgs && msgs.length]);

  const send = async (e) => {
    e.preventDefault();
    if (!text.trim() && !file) return;
    setBusy(true); setErr('');
    try {
      const fd = new FormData();
      fd.append('text', text.trim() || '(Photo attached)');
      if (lang) fd.append('language', lang);
      if (file) fd.append('photo', file);
      await apiFetch(`/appointments/${id}/messages`, { method: 'POST', body: fd });
      setText(''); setFile(null); if (fileRef.current) fileRef.current.value = '';
      await load();
    } catch (e2) { setErr(errText(e2)); } finally { setBusy(false); }
  };

  if (msgs == null) return <Spinner label="Opening chat" />;
  return (
    <div className="space-y-3">
      <div ref={box} className="max-h-[22rem] space-y-3 overflow-y-auto rounded-2xl bg-[#0C1B48]/5 p-4" data-lenis-prevent>
        {!msgs.length ? <p className="py-6 text-center text-sm text-[#0C1B48]/55">No messages yet. Write to your doctor in any of our five languages.</p> : null}
        {msgs.map((m, i) => {
          const mine = m.sender_role === 'patient' || m.role === 'patient' || m.from === 'patient' || m.is_mine === true || (m.sender_id != null && user && m.sender_id === user.id);
          const body = m.body ?? m.content ?? m.message ?? m.text;
          const tr = m.translated_body ?? m.translation ?? m.body_translated ?? m.text_translated;
          const en = m.english_brief ?? m.body_english;
          const att = m.attachment_url ?? m.photo_url ?? m.image_url ?? m.has_attachment;
          return (
            <motion.div key={m.id ?? i} initial={{ opacity: 0, y: 12, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.4, ease: EASE }} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
              <div className="max-w-[85%] rounded-2xl px-4 py-3 text-[0.93rem] leading-snug" style={{ backgroundColor: mine ? C.navy : '#fff', color: mine ? C.frost : C.navy, borderBottomRightRadius: mine ? 6 : undefined, borderBottomLeftRadius: mine ? undefined : 6 }}>
                <p>{body}</p>
                {tr ? <p className="mt-1.5 border-t pt-1.5 text-sm opacity-80" style={{ borderColor: 'rgba(98,167,234,0.4)' }}>{tr}</p> : null}
                {en ? <p className="mt-1.5 text-xs opacity-60">English brief: {en}</p> : null}
                {att ? <p className="mt-1.5 inline-flex items-center gap-1 text-xs opacity-70"><Paperclip className="h-3 w-3" /> Photo attached</p> : null}
                <p className="mt-1 text-[0.65rem] opacity-50">{fmtWhen(m.created_at ?? m.sent_at, undefined, { weekday: undefined })}</p>
              </div>
            </motion.div>
          );
        })}
      </div>
      <form onSubmit={send} className="space-y-2">
        <Textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Write to your doctor..." className="min-h-[5rem]" />
        <div className="flex flex-wrap items-center gap-2">
          <Select value={lang} onChange={(e) => setLang(e.target.value)} className="!w-auto !py-2 !text-sm" aria-label="Message language">{meta.supported_languages.map((l) => <option key={l}>{l}</option>)}</Select>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => setFile(e.target.files && e.target.files[0] ? e.target.files[0] : null)} />
          <Btn variant="ghost" size="sm" onClick={() => fileRef.current && fileRef.current.click()}><Paperclip className="h-4 w-4" /> {file ? file.name.slice(0, 18) : 'Add photo'}</Btn>
          <Btn type="submit" variant="primary" size="sm" loading={busy} className="ml-auto"><Send className="h-4 w-4" /> Send</Btn>
        </div>
      </form>
      <Notice tone="error">{err}</Notice>
    </div>
  );
}

const apptId = (a) => a.appointment_id ?? a.id;
const apptWhen = (a) => a.scheduled_start ?? a.scheduled_at ?? a.start_time ?? a.starts_at ?? a.slot_start;
const apptType = (a) => String(a.visit_type ?? a.appointment_type ?? a.consult_type ?? a.type ?? '');
const statusTone = (s) => { const t = String(s || '').toLowerCase(); return t.includes('no_show') || t.includes('cancel') ? 'coral' : t.includes('complet') || t.includes('sign') ? 'glacier' : 'lemon'; };

function Visit({ a, open, onToggle }) {
  const id = apptId(a);
  const async_ = apptType(a).includes('async');
  const [sec, setSec] = useState(async_ ? 'chat' : 'room');
  const doc = a.doctor_name ?? (a.doctor && nameOf(a.doctor)) ?? 'Your doctor';
  const when = apptWhen(a);
  const opts = [...(async_ ? [] : [{ value: 'room', label: 'Waiting room' }]), { value: 'chat', label: 'Chat' }, { value: 'rx', label: 'Prescriptions' }, { value: 'records', label: 'Records' }];
  return (
    <Card className="!p-0 overflow-hidden">
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-center gap-4 p-5 text-left sm:p-6">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#62A7EA]/20 text-[#1E4FA8]">{async_ ? <Languages className="h-5 w-5" /> : <Video className="h-5 w-5" />}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[1.1rem]" style={{ fontFamily: SERIF }}>{doc}</span>
          <span className="block truncate text-sm text-[#0C1B48]/60">{when ? fmtWhen(when) : async_ ? 'Async express consult' : 'Scheduled visit'}{a.chief_complaint ? ` - ${a.chief_complaint}` : ''}</span>
        </span>
        <Chip tone={statusTone(a.status)}>{humanize(a.status || 'scheduled')}</Chip>
        <motion.span animate={{ rotate: open ? 180 : 0 }} className="text-[#0C1B48]/50"><ChevronDown className="h-5 w-5" /></motion.span>
      </button>
      <AnimatePresence initial={false}>
        {open ? (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.5, ease: EASE }} className="overflow-hidden">
            <div className="space-y-5 border-t border-[#0C1B48]/10 p-5 sm:p-6">
              <Seg id={`visit-${id}`} value={sec} onChange={setSec} options={opts} />
              {sec === 'room' ? <WaitingRoom id={id} /> : null}
              {sec === 'chat' ? <Chat id={id} /> : null}
              {sec === 'rx' ? <RxList id={id} /> : null}
              {sec === 'records' ? <Records id={id} /> : null}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </Card>
  );
}

function VisitsTab({ focus }) {
  const [list, setList] = useState(null);
  const [err, setErr] = useState('');
  const [openId, setOpenId] = useState(focus || null);
  useEffect(() => {
    apiFetch('/appointments').then((d) => {
      const l = pickList(d, ['appointments']);
      setList(l);
      if (!focus && l.length) setOpenId(apptId(l[0]));
    }).catch((e) => { setErr(errText(e)); setList([]); });
  }, [focus]);

  if (list == null) return <Spinner label="Loading your visits" />;
  const done = list.filter((a) => String(a.status).toLowerCase().includes('complet')).length;
  const kpis = [['Total visits', list.length], ['Completed', done], ['Upcoming', Math.max(0, list.filter((a) => !/complet|cancel|no_show/i.test(String(a.status))).length)]];
  return (
    <div className="space-y-6">
      <Notice tone="error">{err}</Notice>
      <div className="grid grid-cols-3 gap-3">
        {kpis.map(([k, v], i) => (
          <Reveal key={k} delay={i * 0.08}>
            <div className="rounded-3xl p-5" style={{ backgroundColor: i === 0 ? C.navy : i === 1 ? C.glacier : C.lemon, color: i === 0 ? C.frost : C.navy }}>
              <p className="text-4xl font-light leading-none sm:text-5xl" style={{ fontFamily: SERIF }}><LiveNumber value={v} /></p>
              <p className="mt-2 text-xs font-semibold sm:text-sm">{k}</p>
            </div>
          </Reveal>
        ))}
      </div>
      {!list.length ? <Empty icon={CalendarClock} title="No visits yet" body="Book your first visit from the Find a doctor tab." /> : null}
      <div className="space-y-3">
        {list.map((a, i) => (
          <Reveal key={apptId(a) ?? i} delay={Math.min(i, 6) * 0.05}>
            <Visit a={a} open={openId === apptId(a)} onToggle={() => setOpenId(openId === apptId(a) ? null : apptId(a))} />
          </Reveal>
        ))}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- LABS */

const SKIP = /^(id|user_id|patient_id|appointment_id|created_at|updated_at|recorded_at|logged_at|note|notes|doctor_flagged|day3_ai_assessment)$/i;

function VitalsCard() {
  const [f, setF] = useState({ sys: '', dia: '', temp: '', glucose: '', pain: 3, note: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [result, setResult] = useState(null);
  const [hist, setHist] = useState(null);
  const loadHist = useCallback(() => { apiFetch('/patients/me/vitals').then((d) => setHist(pickList(d, ['vitals']))).catch(() => setHist([])); }, []);
  useEffect(() => { loadHist(); }, [loadHist]);

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    if (!f.sys && !f.temp && !f.glucose) { setErr('Add at least a blood pressure, temperature, or glucose reading.'); return; }
    setBusy(true);
    try {
      const n = (v) => (v === '' ? undefined : Number(v));
      const body = {
        systolic_bp: n(f.sys) ?? null,
        diastolic_bp: n(f.dia) ?? null,
        temperature_f: n(f.temp) ?? null,
        blood_sugar_mg_dl: n(f.glucose) ?? null,
        pain_level_1_10: Number(f.pain),
        symptoms_note: f.note || '',
      };
      const res = await apiFetch('/patients/me/vitals', { method: 'POST', body: JSON.stringify(body) });
      setResult(res);
      setF({ sys: '', dia: '', temp: '', glucose: '', pain: 3, note: '' });
      loadHist();
    } catch (e2) { setErr(errText(e2)); } finally { setBusy(false); }
  };

  const v = (result && (result.vital || result.vitals || result)) || {};
  const flagged = v.doctor_flagged ?? (result && result.doctor_flagged);
  const ai = v.day3_ai_assessment ?? (result && result.day3_ai_assessment);
  const painColor = f.pain <= 3 ? C.glacier : f.pain <= 6 ? C.lemon : C.coral;

  return (
    <Card>
      <SectionHead title="Log today's vitals" sub="A quick check-in helps your doctor catch problems early." />
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="BP systolic"><Input type="number" inputMode="numeric" value={f.sys} onChange={(e) => setF({ ...f, sys: e.target.value })} placeholder="120" /></Field>
          <Field label="BP diastolic"><Input type="number" inputMode="numeric" value={f.dia} onChange={(e) => setF({ ...f, dia: e.target.value })} placeholder="80" /></Field>
          <Field label="Temperature (F)"><Input type="number" step="0.1" value={f.temp} onChange={(e) => setF({ ...f, temp: e.target.value })} placeholder="98.6" /></Field>
          <Field label="Glucose (mg/dL)"><Input type="number" value={f.glucose} onChange={(e) => setF({ ...f, glucose: e.target.value })} placeholder="100" /></Field>
        </div>
        <div>
          <div className="flex items-end justify-between"><span className="text-[0.78rem] font-semibold tracking-wide text-[#0C1B48]/70">Pain level</span><motion.span key={f.pain} initial={{ scale: 1.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-4xl font-light leading-none" style={{ fontFamily: SERIF, color: C.navy }}>{f.pain}<span className="text-base text-[#0C1B48]/40"> / 10</span></motion.span></div>
          <input type="range" min="1" max="10" value={f.pain} onChange={(e) => setF({ ...f, pain: Number(e.target.value) })} className="mt-3 h-2 w-full cursor-pointer appearance-none rounded-full" style={{ accentColor: painColor, background: `linear-gradient(90deg, ${C.glacier}, ${C.lemon}, ${C.coral})` }} aria-label="Pain level from 1 to 10" />
        </div>
        <Field label="Note (optional)"><Textarea value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} className="min-h-[4.5rem]" placeholder="How are you feeling?" /></Field>
        <Notice tone="error">{err}</Notice>
        <Btn type="submit" variant="primary" loading={busy} className="w-full"><HeartPulse className="h-4 w-4" /> Save vitals</Btn>
      </form>

      <AnimatePresence>
        {result ? (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-5 space-y-3">
            {flagged ? <Notice tone="error"><strong>Flagged for your doctor.</strong> One of your readings needs a closer look.</Notice> : <Notice tone="ok">Saved. Nothing worrying was flagged.</Notice>}
            {ai ? <div className="rounded-2xl bg-[#62A7EA]/15 p-4 text-sm"><p className="mb-2 inline-flex items-center gap-1.5 font-semibold text-[#1E4FA8]"><Activity className="h-4 w-4" /> Day-3 AI assessment</p><Pretty value={ai} /></div> : null}
          </motion.div>
        ) : null}
      </AnimatePresence>

      <div className="mt-6">
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#0C1B48]/45">Recent readings</p>
        {hist == null ? <Spinner /> : !hist.length ? <p className="text-sm text-[#0C1B48]/55">Nothing logged yet.</p> : (
          <ul className="space-y-2">
            {hist.slice(0, 6).map((h, i) => (
              <li key={h.id ?? i} className="rounded-2xl border border-[#0C1B48]/10 p-3 text-sm">
                <div className="flex items-center justify-between gap-2"><span className="text-xs text-[#0C1B48]/55">{fmtWhen(h.created_at ?? h.recorded_at ?? h.logged_at)}</span>{h.doctor_flagged ? <Chip tone="coral"><AlertTriangle className="h-3 w-3" /> Flagged</Chip> : null}</div>
                <div className="mt-2 flex flex-wrap gap-1.5">{Object.entries(h).filter(([k, val]) => !SKIP.test(k) && (typeof val === 'number' || (typeof val === 'string' && val.length < 14)) && val !== '').map(([k, val]) => <Chip key={k}>{humanize(k)}: {val}</Chip>)}</div>
                {h.note ? <p className="mt-2 text-[#0C1B48]/70">{h.note}</p> : null}
                {h.day3_ai_assessment ? <div className="mt-2 rounded-xl bg-[#62A7EA]/15 p-3"><Pretty value={h.day3_ai_assessment} /></div> : null}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}

function LabsCard() {
  const [title, setTitle] = useState('');
  const [file, setFile] = useState(null);
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [labs, setLabs] = useState(null);
  const ref = useRef(null);
  const load = useCallback(() => { apiFetch('/patients/me/labs').then((d) => setLabs(pickList(d, ['labs']))).catch(() => setLabs([])); }, []);
  useEffect(() => { load(); }, [load]);

  const upload = async () => {
    if (!file) return;
    setBusy(true); setErr('');
    try {
      const fd = new FormData();
      const labTitle = (title.trim() || file.name.replace(/\.pdf$/i, '') || 'Lab Report').slice(0, 120);
      fd.append('title', labTitle);
      fd.append('file', file);
      await apiFetch('/patients/me/labs', { method: 'POST', body: fd });
      setTitle(''); setFile(null); if (ref.current) ref.current.value = '';
      load();
    } catch (e) { setErr(errText(e)); } finally { setBusy(false); }
  };

  return (
    <Card>
      <SectionHead title="Lab explainer" sub="Upload a lab PDF and get a plain-language summary in your language, plus questions for your doctor." />
      <div className="mb-4">
        <Field label="Lab report title (optional)">
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Complete Blood Count (Quest)" />
        </Field>
      </div>
      <motion.div
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); if (e.dataTransfer.files[0]) setFile(e.dataTransfer.files[0]); }}
        animate={{ scale: drag ? 1.02 : 1 }}
        className="rounded-3xl border-2 border-dashed p-6 text-center transition-colors"
        style={{ borderColor: drag ? C.glacier : 'rgba(12,27,72,0.2)', backgroundColor: drag ? 'rgba(98,167,234,0.12)' : 'transparent' }}
      >
        <Upload className="mx-auto h-7 w-7 text-[#1E4FA8]" />
        <p className="mt-2 text-sm">{file ? <strong>{file.name}</strong> : 'Drop a lab PDF here, or'}</p>
        <input ref={ref} type="file" accept="application/pdf,.pdf" className="hidden" onChange={(e) => setFile(e.target.files && e.target.files[0] ? e.target.files[0] : null)} />
        <div className="mt-3 flex justify-center gap-2"><Btn size="sm" variant="ghost" onClick={() => ref.current && ref.current.click()}>Choose file</Btn><Btn size="sm" variant="primary" loading={busy} disabled={!file} onClick={upload}>Upload and explain</Btn></div>
      </motion.div>
      <div className="mt-3"><Notice tone="error">{err}</Notice></div>

      <div className="mt-6 space-y-3">
        {labs == null ? <Spinner /> : !labs.length ? <p className="text-sm text-[#0C1B48]/55">No lab reports yet.</p> : labs.map((l, i) => {
          const ex = l.ai_explainer ?? l.explainer ?? l.lab_explainer ?? l.explanation ?? l.ai_summary;
          const qs = l.doctor_questions ?? (ex && typeof ex === 'object' ? ex.doctor_questions : null);
          return (
            <motion.div key={l.id ?? i} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="rounded-2xl border border-[#0C1B48]/10 p-4 text-sm">
              <div className="flex items-center gap-2"><FileText className="h-4 w-4 text-[#1E4FA8]" /><span className="font-semibold">{l.filename ?? l.file_name ?? l.original_filename ?? l.title ?? 'Lab report'}</span><span className="ml-auto text-xs text-[#0C1B48]/50">{fmtWhen(l.created_at ?? l.uploaded_at)}</span></div>
              {ex ? <div className="mt-3 rounded-xl bg-[#62A7EA]/15 p-3"><Pretty value={ex} /></div> : <p className="mt-2 text-[#0C1B48]/55">Explanation is being prepared.</p>}
              {qs && !(ex && typeof ex === 'object' && ex.doctor_questions) ? <div className="mt-3 rounded-xl bg-[#F2EA1E]/30 p-3"><p className="mb-1 text-xs font-semibold uppercase tracking-wider">Ask your doctor</p><Pretty value={qs} /></div> : null}
            </motion.div>
          );
        })}
      </div>
    </Card>
  );
}

function LabsTab() {
  return <div className="grid gap-6 xl:grid-cols-2"><Reveal><VitalsCard /></Reveal><Reveal delay={0.1}><LabsCard /></Reveal></div>;
}

/* ------------------------------------------------------------- PROFILE */

const READONLY = /(^id$|_id$|^email$|^role$|_at$|_url$|status|verified|path|filename|password|^mfa|^is_|^npi)/i;
const setIn = (obj, path, val) => {
  if (path.length === 1) return { ...obj, [path[0]]: val };
  return { ...obj, [path[0]]: setIn(obj[path[0]] || {}, path.slice(1), val) };
};

const EDITABLE_PATIENT_KEYS = [
  'date_of_birth', 'height_inches', 'weight_lbs', 'home_state', 'preferred_language',
  'insurance_plan_type', 'preferred_pharmacy_name', 'preferred_pharmacy_address',
  'preferred_pharmacy_ncpdp_id', 'allergies', 'current_medications',
];

function buildFields(p) {
  return EDITABLE_PATIENT_KEYS.map((k) => ({ path: [k], value: p[k] ?? '' }));
}

function UploadCard({ title, hint, endpoint, names, Ico, status, onDone }) {
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const ref = useRef(null);
  const go = async () => {
    setBusy(true); setErr(''); setMsg('');
    try {
      const fd = new FormData();
      fd.append((names && names[0]) || 'file', file);
      await apiFetch(endpoint, { method: 'POST', body: fd });
      setMsg('Uploaded. Our team will review it shortly.'); setFile(null); if (ref.current) ref.current.value = '';
      if (onDone) onDone();
    } catch (e) { setErr(errText(e)); } finally { setBusy(false); }
  };
  return (
    <Card hover>
      <div className="flex items-start gap-4">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#62A7EA]/20 text-[#1E4FA8]"><Ico className="h-5 w-5" /></span>
        <div className="min-w-0 flex-1"><p className="text-[1.15rem]" style={{ fontFamily: SERIF }}>{title}</p><p className="text-sm text-[#0C1B48]/60">{hint}</p>{status ? <div className="mt-2"><Chip tone={/approv|verif|true/i.test(String(status)) ? 'glacier' : /reject|false/i.test(String(status)) ? 'coral' : 'lemon'}>{humanize(String(status))}</Chip></div> : null}</div>
      </div>
      <input ref={ref} type="file" accept="image/*,.pdf" className="hidden" onChange={(e) => setFile(e.target.files && e.target.files[0] ? e.target.files[0] : null)} />
      <div className="mt-4 flex flex-wrap items-center gap-2"><Btn size="sm" variant="ghost" onClick={() => ref.current && ref.current.click()}><Upload className="h-4 w-4" /> {file ? file.name.slice(0, 22) : 'Choose file'}</Btn><Btn size="sm" variant="primary" loading={busy} disabled={!file} onClick={go}>Upload</Btn></div>
      <div className="mt-3 space-y-2"><Notice tone="ok">{msg}</Notice><Notice tone="error">{err}</Notice></div>
    </Card>
  );
}

function InsuranceUploadCard({ raw, status, onDone }) {
  const [planType, setPlanType] = useState(raw.insurance_plan_type || 'commercial');
  const [provider, setProvider] = useState(raw.insurance_provider || '');
  const [memberId, setMemberId] = useState(raw.insurance_member_id || raw.member_id || '');
  const [groupNum, setGroupNum] = useState(raw.insurance_group_number || raw.group_number || '');
  const [copay, setCopay] = useState(raw.copay_usd ?? 25);
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const ref = useRef(null);

  const go = async (e) => {
    e.preventDefault();
    if (!provider.trim() || !memberId.trim()) { setErr('Enter your insurance provider and member ID.'); return; }
    if (!file) { setErr('Choose an image or PDF of your insurance card.'); return; }
    setBusy(true); setErr(''); setMsg('');
    try {
      const fd = new FormData();
      fd.append('insurance_plan_type', planType);
      fd.append('insurance_provider', provider.trim());
      fd.append('member_id', memberId.trim());
      fd.append('group_number', groupNum.trim());
      fd.append('copay_usd', String(Number(copay) || 0));
      fd.append('file', file);
      await apiFetch('/patients/me/insurance-card', { method: 'POST', body: fd });
      setMsg('Insurance card uploaded for admin verification.');
      setFile(null);
      if (ref.current) ref.current.value = '';
      if (onDone) onDone();
    } catch (e2) { setErr(errText(e2)); } finally { setBusy(false); }
  };

  return (
    <Card hover>
      <div className="flex items-start gap-4">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#62A7EA]/20 text-[#1E4FA8]"><CreditCard className="h-5 w-5" /></span>
        <div className="min-w-0 flex-1">
          <p className="text-[1.15rem]" style={{ fontFamily: SERIF }}>US health insurance card</p>
          <p className="text-sm text-[#0C1B48]/60">Front and back in one image or PDF.</p>
          {status ? <div className="mt-2"><Chip tone={/approv|verif|true/i.test(String(status)) ? 'glacier' : /reject|false/i.test(String(status)) ? 'coral' : 'lemon'}>{humanize(String(status))}</Chip></div> : null}
        </div>
      </div>
      <form onSubmit={go} className="mt-4 space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Plan type">
            <Select value={planType} onChange={(e) => setPlanType(e.target.value)}>
              <option value="commercial">Commercial</option>
              <option value="medicaid">Medicaid</option>
              <option value="medicare">Medicare</option>
              <option value="self_pay">Self Pay</option>
            </Select>
          </Field>
          <Field label="Copay (USD)"><Input type="number" min="0" step="1" value={copay} onChange={(e) => setCopay(e.target.value)} /></Field>
          <Field label="Insurance provider"><Input value={provider} onChange={(e) => setProvider(e.target.value)} required placeholder="BlueCross BlueShield" /></Field>
          <Field label="Member ID"><Input value={memberId} onChange={(e) => setMemberId(e.target.value)} required placeholder="BCBS-TX-99102" /></Field>
          <Field label="Group number (optional)" className="sm:col-span-2"><Input value={groupNum} onChange={(e) => setGroupNum(e.target.value)} placeholder="GRP-4401" /></Field>
        </div>
        <input ref={ref} type="file" accept="image/*,.pdf" className="hidden" onChange={(e) => setFile(e.target.files && e.target.files[0] ? e.target.files[0] : null)} />
        <div className="flex flex-wrap items-center gap-2">
          <Btn type="button" size="sm" variant="ghost" onClick={() => ref.current && ref.current.click()}><Upload className="h-4 w-4" /> {file ? file.name.slice(0, 22) : 'Choose file'}</Btn>
          <Btn type="submit" size="sm" variant="primary" loading={busy} disabled={!file}>Upload insurance card</Btn>
        </div>
        <div className="space-y-2"><Notice tone="ok">{msg}</Notice><Notice tone="error">{err}</Notice></div>
      </form>
    </Card>
  );
}

function ProfileTab() {
  const { meta, user } = useAuth();
  const [raw, setRaw] = useState(null);
  const [fields, setFields] = useState([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const loadProfile = useCallback(() => {
    apiFetch('/patients/me').then((d) => { const p = (d && (d.patient || d.profile)) || d || {}; setRaw(p); setFields(buildFields(p)); }).catch((e) => { setErr(errText(e)); setRaw({}); setFields(buildFields({})); });
  }, []);
  useEffect(() => { loadProfile(); }, [loadProfile]);

  const upd = (i, v) => setFields((fs) => fs.map((f, k) => (k === i ? { ...f, value: v } : f)));
  const save = async (e) => {
    e.preventDefault(); setBusy(true); setErr(''); setMsg('');
    try {
      const body = {};
      fields.forEach((f) => {
        const k = f.path[0];
        const v = f.value;
        if (k === 'height_inches' || k === 'weight_lbs') {
          body[k] = v === '' || v == null ? null : Number(v);
        } else if (k === 'date_of_birth') {
          body[k] = v ? String(v).slice(0, 10) : null;
        } else {
          body[k] = v === '' ? null : v;
        }
      });
      await apiFetch('/patients/me', { method: 'PUT', body: JSON.stringify(body) });
      setMsg('Profile saved.');
      loadProfile();
    } catch (e2) { setErr(errText(e2)); } finally { setBusy(false); }
  };

  if (raw == null) return <Spinner label="Loading your profile" />;
  const statuses = Object.entries(raw).filter(([k, v]) => /status|verified/i.test(k) && (typeof v === 'string' || typeof v === 'boolean'));
  const statusOf = (re) => { const hit = statuses.find(([k]) => re.test(k)); return hit ? hit[1] : null; };

  const control = (f, i) => {
    const key = f.path.join('.');
    const last = f.path[f.path.length - 1];
    const label = humanize(f.path.join(' '));
    if (/(^|_)state(_code)?$/i.test(last)) return <Field key={key} label={label}><Select value={f.value} onChange={(e) => upd(i, e.target.value)}><option value="">Select state</option>{meta.us_states.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}</Select></Field>;
    if (/language/i.test(last)) return <Field key={key} label={label}><Select value={f.value} onChange={(e) => upd(i, e.target.value)}><option value="">Select language</option>{meta.supported_languages.map((l) => <option key={l}>{l}</option>)}</Select></Field>;
    if (last === 'insurance_plan_type') return <Field key={key} label={label}><Select value={f.value} onChange={(e) => upd(i, e.target.value)}><option value="commercial">Commercial</option><option value="medicaid">Medicaid</option><option value="medicare">Medicare</option><option value="self_pay">Self Pay</option></Select></Field>;
    if (last === 'height_inches' || last === 'weight_lbs') return <Field key={key} label={label}><Input type="number" step="0.1" value={f.value} onChange={(e) => upd(i, e.target.value)} /></Field>;
    if (last === 'date_of_birth') return <Field key={key} label={label}><Input type="date" value={f.value ? String(f.value).slice(0, 10) : ''} onChange={(e) => upd(i, e.target.value)} /></Field>;
    if (/allerg|medication/i.test(last)) return <Field key={key} label={label} className="sm:col-span-2"><Textarea value={f.value} onChange={(e) => upd(i, e.target.value)} className="min-h-[5rem]" /></Field>;
    return <Field key={key} label={label}><Input type="text" value={f.value} onChange={(e) => upd(i, e.target.value)} /></Field>;
  };

  return (
    <div className="space-y-6">
      <Card>
        <SectionHead title="Your details" sub={raw.email || (user && user.email) ? `Signed in as ${raw.email || user.email}` : undefined} right={<div className="flex flex-wrap gap-2">{statuses.map(([k, v]) => <Chip key={k} tone={/approv|verif|true/i.test(String(v)) ? 'glacier' : 'lemon'}>{humanize(k)}: {String(v)}</Chip>)}</div>} />
        <form onSubmit={save} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">{fields.map(control)}</div>
          <Notice tone="ok">{msg}</Notice>
          <Notice tone="error">{err}</Notice>
          <Btn type="submit" variant="primary" size="lg" loading={busy}>Save profile and pharmacy</Btn>
        </form>
      </Card>
      <div className="grid gap-6 md:grid-cols-2">
        <InsuranceUploadCard raw={raw} status={statusOf(/insurance/i)} onDone={loadProfile} />
        <UploadCard title="Photo ID" hint="A government-issued photo ID." endpoint="/patients/me/photo-id" names={['file']} Ico={ShieldCheck} status={statusOf(/photo|id_/i)} onDone={loadProfile} />
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- PAGE */

export default function PatientPortal() {
  const [tab, setTab] = useState('book');
  const [focus, setFocus] = useState(null);
  const t = TABS.find((x) => x.id === tab) || TABS[0];
  useEffect(() => { document.title = 'Patient portal | US Telemedicine'; }, []);
  return (
    <PortalShell role="patient" tabs={TABS} active={tab} onChange={setTab} title={t.heading} subtitle={t.subtitle}>
      {tab === 'book' && <BookTab onBooked={(id) => { setFocus(id || null); setTab('visits'); }} />}
      {tab === 'visits' && <VisitsTab focus={focus} />}
      {tab === 'labs' && <LabsTab />}
      {tab === 'profile' && <ProfileTab />}
    </PortalShell>
  );
}