import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BadgeCheck, Check, CreditCard, DollarSign, Eye, FileSearch, ScrollText, ShieldCheck, X } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { errText, fmtWhen, humanize, nameOf, pickList, saveBlob, sendFlexible } from '../lib/flex';
import PortalShell from '../components/PortalShell';
import LiveNumber from '../components/fx/LiveNumber';
import { Btn, C, Card, Chip, Empty, Input, Notice, Pretty, Reveal, SectionHead, SERIF, Spinner } from '../components/ui/kit';
import { EASE } from '../lib/fx';

const TABS = [
  { id: 'kyc', label: 'Doctor KYC and certificates', short: 'KYC', icon: BadgeCheck, heading: 'Doctor verification', subtitle: 'Review each state license certificate. Approving a state lets patients there book that doctor.' },
  { id: 'insurance', label: 'Patient insurance queue', short: 'Insurance', icon: CreditCard, heading: 'Insurance queue', subtitle: 'Check uploaded insurance cards and approve or reject them.' },
  { id: 'revenue', label: 'Revenue and commissions', short: 'Revenue', icon: DollarSign, heading: 'Revenue', subtitle: 'Platform revenue, commissions, and recent transactions.' },
  { id: 'audit', label: 'HIPAA audit ledger', short: 'Audit', icon: ScrollText, heading: 'HIPAA audit ledger', subtitle: 'A tamper-evident SHA-256 log of every access to patient data.' },
];

/* -------------------------------------------------------------- helpers */

const MONEY = /usd|amount|fee|commission|revenue|price|payout|gross|net|total_paid/i;
const NOT_MONEY = /count|number|visits|appointments|rate|pct|percent|_id$|^id$/i;
const usd = (v, cents) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents ? v / 100 : v);
const statusTone = (s) => (/approv|verif|valid|ok|active/i.test(s) && !/pending|unverif/i.test(s) ? 'glacier' : /reject|denied|invalid/i.test(s) ? 'coral' : 'lemon');

function cell(k, v) {
  if (v == null || v === '') return '-';
  if (typeof v === 'boolean') return v ? 'Yes' : 'No';
  if (typeof v === 'number' && MONEY.test(k) && !NOT_MONEY.test(k)) return usd(v, /cents/i.test(k));
  if (typeof v === 'string' && /hash|sha|signature/i.test(k)) return v.length > 18 ? `${v.slice(0, 10)}...${v.slice(-6)}` : v;
  if (typeof v === 'string' && /\d{4}-\d{2}-\d{2}/.test(v) && !Number.isNaN(Date.parse(v))) return fmtWhen(v);
  if (typeof v === 'object') return JSON.stringify(v).slice(0, 60);
  return String(v);
}

function Table({ rows, label }) {
  if (!rows.length) return <Empty icon={FileSearch} title={`No ${label} yet`} body="Rows appear here as activity happens." />;
  const first = rows[0];
  const keys = Object.keys(first).filter((k) => typeof first[k] !== 'object' || first[k] == null);
  const cols = [...keys.filter((k) => !/hash|sha|signature/i.test(k)), ...keys.filter((k) => /hash|sha|signature/i.test(k))].slice(0, 9);
  return (
    <div className="overflow-x-auto rounded-3xl border border-[#0C1B48]/10 bg-white">
      <table className="w-full min-w-[40rem] text-left text-sm">
        <thead>
          <tr style={{ backgroundColor: C.navy, color: C.frost }}>{cols.map((k) => <th key={k} className="whitespace-nowrap px-4 py-3 text-xs font-semibold uppercase tracking-wider">{humanize(k)}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <motion.tr key={r.id ?? i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: Math.min(i, 14) * 0.03, duration: 0.4, ease: EASE }} className="border-t border-[#0C1B48]/8 transition-colors hover:bg-[#62A7EA]/10">
              {cols.map((k) => <td key={k} className={`whitespace-nowrap px-4 py-3 ${/hash|sha|signature/i.test(k) ? 'font-mono text-xs text-[#0C1B48]/70' : ''}`}>{cell(k, r[k])}</td>)}
            </motion.tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const reviewBodies = (decision, note) => [{
  decision: decision === 'approved' ? 'approved' : 'rejected',
  reason: note || null,
}];

function ReviewActions({ onReview, busy }) {
  const [mode, setMode] = useState(false);
  const [note, setNote] = useState('');
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <Btn size="sm" variant="glacier" loading={busy === 'approved'} onClick={() => onReview('approved', '')}><Check className="h-4 w-4" /> Approve</Btn>
        <Btn size="sm" variant="ghost" onClick={() => setMode((v) => !v)}><X className="h-4 w-4" /> Reject</Btn>
      </div>
      <AnimatePresence initial={false}>
        {mode ? (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="flex flex-wrap gap-2 pt-1">
              <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Reason for rejection" className="min-w-[12rem] flex-1 !py-2 !text-sm" />
              <Btn size="sm" variant="danger" loading={busy === 'rejected'} disabled={note.trim().length < 3} onClick={() => onReview('rejected', note.trim())}>Confirm reject</Btn>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

/* ------------------------------------------------------------------ KYC */

function LicenseRow({ l, onDone }) {
  const lid = l.id ?? l.license_id;
  const st = String(l.status ?? l.review_status ?? l.verification_status ?? 'pending');
  const [busy, setBusy] = useState(null);
  const [viewing, setViewing] = useState(false);
  const [err, setErr] = useState('');

  const view = async () => {
    setViewing(true); setErr('');
    try {
      const blob = await apiFetch(`/admin/licenses/${lid}/certificate`, { responseType: 'blob' });
      const url = URL.createObjectURL(blob);
      const w = window.open(url, '_blank', 'noopener');
      if (!w) saveBlob(blob, `license-${lid}-certificate`);
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (e) { setErr(errText(e)); } finally { setViewing(false); }
  };
  const review = async (decision, note) => {
    setBusy(decision); setErr('');
    try { await sendFlexible(`/admin/licenses/${lid}/review`, 'PUT', reviewBodies(decision, note)); onDone(); } catch (e) { setErr(errText(e)); } finally { setBusy(null); }
  };

  return (
    <div className="rounded-2xl border border-[#0C1B48]/10 bg-white p-4">
      <div className="flex flex-wrap items-center gap-4">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#0C1B48] text-sm font-semibold text-[#F2EA1E]">{l.state ?? l.state_code ?? l.jurisdiction}</span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">License {l.license_number ?? l.number ?? lid}</p>
          <p className="truncate text-sm text-[#0C1B48]/60">{l.expiration_date ?? l.expires_on ? `Expires ${String(l.expiration_date ?? l.expires_on).slice(0, 10)}` : 'No expiry on file'}</p>
        </div>
        <Chip tone={statusTone(st)}>{humanize(st)}</Chip>
        <Btn size="sm" variant="ghost" loading={viewing} onClick={view}><Eye className="h-4 w-4" /> View cert</Btn>
      </div>
      <div className="mt-3"><ReviewActions onReview={review} busy={busy} /></div>
      <div className="mt-2"><Notice tone="error">{err}</Notice></div>
    </div>
  );
}

function KycTab() {
  const [list, setList] = useState(null);
  const [err, setErr] = useState('');
  const load = useCallback(() => {
    apiFetch('/admin/doctors/kyc').then((d) => setList(pickList(d, ['doctors', 'kyc', 'items']))).catch((e) => { setErr(errText(e)); setList([]); });
  }, []);
  useEffect(() => { load(); }, [load]);
  if (list == null) return <Spinner label="Loading doctors" />;

  const licensesOf = (d) => d.licenses ?? d.state_licenses ?? d.medical_licenses ?? [];
  const pending = list.reduce((n, d) => n + licensesOf(d).filter((l) => /pending/i.test(String(l.status ?? l.review_status ?? 'pending'))).length, 0);

  return (
    <div className="space-y-6">
      <Notice tone="error">{err}</Notice>
      <div className="grid grid-cols-2 gap-3">
        {[['Doctors', list.length, C.navy, C.frost], ['Licenses awaiting review', pending, C.lemon, C.navy]].map(([k, v, bg, fg], i) => (
          <Reveal key={k} delay={i * 0.08}><div className="rounded-3xl p-5" style={{ backgroundColor: bg, color: fg }}><p className="text-4xl font-light leading-none sm:text-5xl" style={{ fontFamily: SERIF }}><LiveNumber value={v} /></p><p className="mt-2 text-xs font-semibold sm:text-sm">{k}</p></div></Reveal>
        ))}
      </div>
      {!list.length ? <Empty icon={BadgeCheck} title="No doctors to review" body="Doctor applications appear here after signup." /> : null}
      {list.map((d, i) => {
        const lics = licensesOf(d);
        const st = String(d.kyc_status ?? d.verification_status ?? d.status ?? 'pending');
        return (
          <Reveal key={d.doctor_id ?? d.id ?? i} delay={Math.min(i, 5) * 0.06}>
            <Card>
              <div className="mb-4 flex flex-wrap items-center gap-4">
                <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl text-lg font-semibold" style={{ background: 'linear-gradient(135deg,#62A7EA,#F2EA1E)', color: C.navy, fontFamily: SERIF }}>{String(nameOf(d)).replace(/^Dr\.?\s*/i, '').charAt(0).toUpperCase()}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[1.25rem]" style={{ fontFamily: SERIF }}>{nameOf(d)}</p>
                  <p className="truncate text-sm text-[#0C1B48]/60">{[d.email, d.npi ?? d.npi_number ? `NPI ${d.npi ?? d.npi_number}` : null, d.specialty].filter(Boolean).join(' - ')}</p>
                </div>
                <Chip tone={statusTone(st)}>{humanize(st)}</Chip>
              </div>
              {!lics.length ? <p className="text-sm text-[#0C1B48]/55">No state licenses uploaded yet.</p> : <div className="space-y-3">{lics.map((l, k) => <LicenseRow key={l.id ?? l.license_id ?? k} l={l} onDone={load} />)}</div>}
            </Card>
          </Reveal>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------ INSURANCE */

function InsuranceRow({ p, onDone }) {
  const pid = p.patient_id ?? p.id ?? p.user_id;
  const st = String(p.insurance_status ?? p.status ?? p.review_status ?? 'pending');
  const [busy, setBusy] = useState(null);
  const [err, setErr] = useState('');
  const review = async (decision, note) => {
    setBusy(decision); setErr('');
    try { await sendFlexible(`/admin/patients/${pid}/insurance/review`, 'PUT', reviewBodies(decision, note)); onDone(); } catch (e) { setErr(errText(e)); } finally { setBusy(null); }
  };
  const facts = Object.entries(p).filter(([k, v]) => !/(^id$|_id$|status|created|updated|password|token|^email$|name)/i.test(k) && (typeof v === 'string' || typeof v === 'number') && String(v).length < 40 && v !== '');
  return (
    <Card>
      <div className="flex flex-wrap items-center gap-4">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#62A7EA]/20 text-[#1E4FA8]"><ShieldCheck className="h-5 w-5" /></span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[1.15rem]" style={{ fontFamily: SERIF }}>{p.full_name ?? p.name ?? p.patient_name ?? `Patient ${pid}`}</p>
          <p className="truncate text-sm text-[#0C1B48]/60">{p.email ?? ''}</p>
        </div>
        <Chip tone={statusTone(st)}>{humanize(st)}</Chip>
      </div>
      {facts.length ? <div className="mt-3 flex flex-wrap gap-1.5">{facts.slice(0, 8).map(([k, v]) => <Chip key={k}>{humanize(k)}: {String(v)}</Chip>)}</div> : null}
      <div className="mt-4"><ReviewActions onReview={review} busy={busy} /></div>
      <div className="mt-2"><Notice tone="error">{err}</Notice></div>
    </Card>
  );
}

function InsuranceTab() {
  const [list, setList] = useState(null);
  const [err, setErr] = useState('');
  const load = useCallback(() => { apiFetch('/admin/patients/insurance').then((d) => setList(pickList(d, ['patients', 'queue', 'insurance']))).catch((e) => { setErr(errText(e)); setList([]); }); }, []);
  useEffect(() => { load(); }, [load]);
  if (list == null) return <Spinner label="Loading insurance queue" />;
  return (
    <div className="space-y-4">
      <Notice tone="error">{err}</Notice>
      {!list.length ? <Empty icon={CreditCard} title="Queue is empty" body="Insurance cards waiting for review show up here." /> : null}
      {list.map((p, i) => <Reveal key={p.patient_id ?? p.id ?? i} delay={Math.min(i, 5) * 0.06}><InsuranceRow p={p} onDone={load} /></Reveal>)}
    </div>
  );
}

/* -------------------------------------------------------------- REVENUE */

function RevenueTab() {
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { apiFetch('/admin/revenue/summary').then(setD).catch((e) => { setErr(errText(e)); setD({}); }); }, []);

  const { kpis, rows } = useMemo(() => {
    const k = [];
    let best = [];
    const visit = (obj, prefix, depth) => {
      Object.entries(obj || {}).forEach(([key, v]) => {
        const name = prefix ? `${prefix} ${key}` : key;
        if (typeof v === 'number' || (typeof v === 'string' && v.trim() !== '' && !Number.isNaN(Number(v)) && /\d/.test(v) && !/id$|date|time|npi/i.test(key))) k.push([name, Number(v)]);
        else if (Array.isArray(v)) { if (v.length && typeof v[0] === 'object' && v.length > best.length) best = v; }
        else if (v && typeof v === 'object' && depth < 1) visit(v, key, depth + 1);
      });
    };
    visit(d, '', 0);
    return { kpis: k.slice(0, 8), rows: best };
  }, [d]);

  if (d == null) return <Spinner label="Loading revenue" />;
  const palette = [[C.navy, C.frost], [C.glacier, C.navy], [C.lemon, C.navy], [C.azure, C.frost]];
  return (
    <div className="space-y-6">
      <Notice tone="error">{err}</Notice>
      {!kpis.length && !err ? <Empty icon={DollarSign} title="No revenue yet" body="Totals appear once visits are paid." /> : null}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis.map(([name, v], i) => {
          const money = MONEY.test(name) && !NOT_MONEY.test(name);
          const cents = /cents/i.test(name);
          const [bg, fg] = palette[i % palette.length];
          const val = cents ? v / 100 : v;
          return (
            <Reveal key={name} delay={i * 0.06}>
              <motion.div whileHover={{ y: -4 }} className="h-full rounded-3xl p-5" style={{ backgroundColor: bg, color: fg }}>
                <p className="text-[2rem] font-light leading-none sm:text-[2.6rem]" style={{ fontFamily: SERIF }}>{money ? '$' : ''}<LiveNumber value={Math.round(val)} /></p>
                <p className="mt-2 text-xs font-semibold sm:text-sm">{humanize(name.replace(/usd|cents/gi, '').trim() || name)}</p>
              </motion.div>
            </Reveal>
          );
        })}
      </div>
      <section>
        <SectionHead title="Transactions" sub="Most recent first." />
        <Table rows={rows} label="transactions" />
      </section>
    </div>
  );
}

/* ---------------------------------------------------------------- AUDIT */

function AuditTab() {
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState(null);
  const [vErr, setVErr] = useState('');
  useEffect(() => { apiFetch('/admin/audit-logs?limit=60').then((d) => setRows(pickList(d, ['logs', 'audit_logs', 'entries']))).catch((e) => { setErr(errText(e)); setRows([]); }); }, []);

  const verify = async () => {
    setBusy(true); setVErr(''); setRes(null);
    try { setRes(await apiFetch('/admin/audit-logs/verify')); } catch (e) { setVErr(errText(e)); } finally { setBusy(false); }
  };
  const flag = res && (res.valid ?? res.verified ?? res.ok ?? res.intact ?? res.chain_valid ?? res.is_valid ?? res.integrity_ok);
  const good = flag === true || /valid|ok|intact|verified/i.test(String(res && res.status));

  return (
    <div className="space-y-5">
      <Card dark>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em]" style={{ color: C.glacier }}><ShieldCheck className="h-4 w-4" /> Tamper-evident ledger</p>
            <p className="mt-2 max-w-xl text-sm" style={{ color: 'rgba(238,244,252,0.75)' }}>Each entry carries the SHA-256 hash of the one before it. Verify the whole chain in one click.</p>
          </div>
          <Btn variant="lemon" size="lg" loading={busy} onClick={verify}><ShieldCheck className="h-5 w-5" /> Verify integrity</Btn>
        </div>
        <AnimatePresence>
          {res ? (
            <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-5 rounded-2xl p-4" style={{ backgroundColor: good ? 'rgba(98,167,234,0.2)' : 'rgba(255,94,77,0.2)', border: `1px solid ${good ? 'rgba(98,167,234,0.6)' : 'rgba(255,94,77,0.6)'}` }}>
              <p className="inline-flex items-center gap-2 text-lg font-semibold">{good ? <Check className="h-5 w-5" style={{ color: C.lemon }} /> : <X className="h-5 w-5" style={{ color: C.coral }} />}{good ? 'Chain intact. No tampering found.' : 'Integrity check did not pass.'}</p>
              <div className="mt-3 text-sm" style={{ color: 'rgba(238,244,252,0.85)' }}><Pretty value={res} /></div>
            </motion.div>
          ) : null}
        </AnimatePresence>
        <div className="mt-3"><Notice tone="error">{vErr}</Notice></div>
      </Card>
      <Notice tone="error">{err}</Notice>
      {rows == null ? <Spinner label="Loading ledger" /> : <Table rows={rows} label="audit entries" />}
    </div>
  );
}

/* ----------------------------------------------------------------- PAGE */

export default function AdminConsole() {
  const [tab, setTab] = useState('kyc');
  const t = TABS.find((x) => x.id === tab) || TABS[0];
  useEffect(() => { document.title = 'Staff console | US Telemedicine'; }, []);
  return (
    <PortalShell role="admin" tabs={TABS} active={tab} onChange={setTab} title={t.heading} subtitle={t.subtitle}>
      {tab === 'kyc' && <KycTab />}
      {tab === 'insurance' && <InsuranceTab />}
      {tab === 'revenue' && <RevenueTab />}
      {tab === 'audit' && <AuditTab />}
    </PortalShell>
  );
}