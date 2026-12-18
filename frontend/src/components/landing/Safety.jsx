import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import Sheet from './Sheet';
import RollButton from '../fx/Button';
import Counter from '../fx/Counter';
import { useAuth } from '../../context/AuthContext';
import { EASE } from '../../lib/fx';

export function makeAlert(kind) {
  const crisis = kind === '988';
  const headline = crisis ? 'You are not alone. Call or text 988 now.' : 'This could be an emergency. Call 911 now.';
  const message = crisis
    ? 'If you are thinking about harming yourself, call or text 988, the Suicide & Crisis Lifeline, right now. If you are in immediate danger, call 911.'
    : 'What you described can be a medical emergency. Call 911 or go to the nearest emergency room. Do not wait for a video visit.';
  return {
    demo: true,
    severity: 'emergency',
    level: 'emergency',
    type: crisis ? 'suicide_crisis' : 'medical_emergency',
    category: crisis ? 'mental_health_crisis' : 'medical_emergency',
    code: kind,
    headline,
    title: headline,
    message,
    detail: message,
    body: message,
    emergency_number: '911',
    crisis_line: '988',
    hotline: crisis ? '988' : '911',
    hotlines: [
      { number: '911', label: 'Emergency services' },
      { number: '988', label: '988 Suicide & Crisis Lifeline' },
    ],
  };
}

const SAMPLES = [
  { id: 'chest', text: 'Crushing chest pain that spreads to my left arm', kind: '911' },
  { id: 'crisis', text: 'I do not want to be alive anymore', kind: '988' },
  { id: 'throat', text: 'Sore throat since Monday, no fever', kind: null },
];

function GateDemo() {
  const { setRedFlagAlert } = useAuth();
  const [typed, setTyped] = useState('');
  const [state, setState] = useState('idle');
  const timers = useRef([]);

  const clear = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  useEffect(() => clear, []);

  const run = (s) => {
    clear();
    setState('typing');
    setTyped('');
    for (let i = 0; i < s.text.length; i += 1) {
      timers.current.push(setTimeout(() => setTyped(s.text.slice(0, i + 1)), 26 * i));
    }
    timers.current.push(
      setTimeout(() => {
        if (s.kind) {
          setState('flag');
          setRedFlagAlert(makeAlert(s.kind));
        } else {
          setState('clear');
        }
      }, 26 * s.text.length + 500)
    );
  };

  return (
    <div className="rounded-[2rem] border border-frost/15 bg-navy-800/70 p-6 backdrop-blur-xl sm:p-8">
      <p className="text-sm text-frost/60">Chief complaint (try one)</p>
      <div className="mt-3 min-h-[5.5rem] rounded-2xl border border-frost/15 bg-navy-950/60 p-4 text-lg leading-snug" aria-live="polite">
        {typed || <span className="text-frost/35">Describe what is wrong...</span>}
        {state === 'typing' && <span className="ml-0.5 inline-block h-5 w-0.5 translate-y-1 animate-caret bg-lemon" />}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {SAMPLES.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => run(s)}
            className="rounded-full border border-frost/20 bg-frost/5 px-4 py-2 text-left text-sm transition-colors hover:border-lemon hover:text-lemon"
          >
            {s.text}
          </button>
        ))}
      </div>

      <div className="mt-5 min-h-[4.5rem]">
        <AnimatePresence mode="wait">
          {state === 'flag' && (
            <motion.div key="flag" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.4, ease: EASE }} className="flex items-start gap-3 rounded-2xl bg-coral/20 p-4 text-coral-400">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
              <p>Emergency signs found. Booking stops here and we point you to 911 or 988.</p>
            </motion.div>
          )}
          {state === 'clear' && (
            <motion.div key="clear" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.4, ease: EASE }} className="flex items-start gap-3 rounded-2xl bg-glacier/15 p-4 text-glacier">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
              <p>No emergency signs. You can continue to checkout.</p>
            </motion.div>
          )}
          {(state === 'idle' || state === 'typing') && (
            <motion.p key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-sm text-frost/45">
              The check runs before any payment or waiting room.
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      <div className="mt-4">
        <RollButton variant="glass" cursor="Preview" onClick={() => setRedFlagAlert(makeAlert('911'))}>
          Preview the 911 / 988 alert
        </RollButton>
      </div>
    </div>
  );
}

export default function Safety({ meta }) {
  const idle = meta?.hipaa_idle_timeout_minutes ?? 15;
  const stats = [
    { n: 51, label: 'jurisdictions: 50 states and D.C.' },
    { n: 5, label: 'patient languages' },
    { n: idle, label: 'minutes idle before automatic sign-out' },
    { n: 4, label: 'AI assistants, all reviewed by a doctor' },
  ];
  return (
    <Sheet id="safety" className="-mt-16 overflow-hidden bg-navy-900 px-6 pb-44 pt-28 text-frost lg:px-12">
      <div aria-hidden="true" className="pointer-events-none absolute -left-[15%] top-[10%] h-[60vmax] w-[60vmax] animate-drift-c rounded-full" style={{ background: 'radial-gradient(closest-side, rgba(255,94,77,0.2), transparent 70%)' }} />
      <div className="relative mx-auto max-w-[1480px]">
        <div className="grid items-center gap-14 lg:grid-cols-2">
          <div>
            <h2 className="font-display font-soft text-[clamp(2.4rem,5.2vw,5rem)] font-light leading-[1] tracking-[-0.03em]">
              If it sounds like an emergency, we stop and say so.
            </h2>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-frost/70">
              Before you can book, what you describe is checked for emergency signs. If something looks serious, you go straight to 911 or 988. No checkout, no waiting room.
            </p>
          </div>
          <GateDemo />
        </div>

        <dl className="mt-28 grid gap-x-8 gap-y-12 border-t border-frost/15 pt-14 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label}>
              <dt className="font-display text-[clamp(4rem,8vw,7rem)] font-light leading-[0.9] tracking-[-0.04em] text-lemon">
                <Counter to={s.n} />
              </dt>
              <dd className="mt-3 max-w-[14rem] text-frost/65">{s.label}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-12 max-w-2xl text-sm leading-relaxed text-frost/55">
          Every chart access is written to a tamper-evident SHA-256 audit ledger, and records export as HL7 FHIR R4.
        </p>
      </div>
    </Sheet>
  );
}