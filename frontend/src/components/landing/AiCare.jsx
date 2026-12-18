import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Lock, Sparkles } from 'lucide-react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Sheet from './Sheet';
import { EASE, usePrefersReducedMotion } from '../../lib/fx';

gsap.registerPlugin(ScrollTrigger);

const shell = 'w-full max-w-xl rounded-[2rem] border border-frost/15 bg-navy-700/60 p-6 backdrop-blur-xl';

function ScribeVisual() {
  const rows = [
    ['S', 'Sore throat and cough for three days. No fever.'],
    ['O', 'Video exam: comfortable, voice slightly hoarse.'],
    ['A', 'Likely viral upper respiratory infection.'],
    ['P', 'Fluids and rest. Message back if symptoms last past day five.'],
  ];
  return (
    <div className={shell}>
      <div className="mb-5 flex items-center justify-between text-sm">
        <span className="inline-flex items-center gap-2 text-glacier">
          <Sparkles className="h-4 w-4" /> Drafting from the visit
        </span>
        <span className="rounded-full bg-lemon/15 px-3 py-1 text-lemon">Example</span>
      </div>
      <div className="space-y-3">
        {rows.map(([k, t], i) => (
          <div key={k} className="flex gap-4">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-frost/10 font-display text-lg">{k}</span>
            <motion.p
              initial={{ clipPath: 'inset(0 100% 0 0)' }}
              whileInView={{ clipPath: 'inset(0 0% 0 0)' }}
              viewport={{ once: true, amount: 0.6 }}
              transition={{ duration: 1.1, ease: EASE, delay: 0.25 + i * 0.5 }}
              className="pt-1 text-[0.95rem] leading-snug text-frost/85"
            >
              {t}
            </motion.p>
          </div>
        ))}
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <span className="rounded-md bg-lemon/15 px-2.5 py-1 text-sm font-semibold text-lemon">ICD-10 J06.9</span>
        <span className="text-sm text-frost/60">Acute upper respiratory infection</span>
        <span className="ml-auto rounded-full bg-glacier px-4 py-1.5 text-sm font-semibold text-navy">Doctor reviews and signs</span>
      </div>
    </div>
  );
}

const HELLOS = ['Hello', 'Hola', '\u4F60\u597D', 'Kumusta', 'Xin ch\u00E0o'];

function BridgeVisual() {
  const reduced = usePrefersReducedMotion();
  const [i, setI] = useState(0);
  useEffect(() => {
    if (reduced) return undefined;
    const t = setInterval(() => setI((v) => (v + 1) % HELLOS.length), 1800);
    return () => clearInterval(t);
  }, [reduced]);
  return (
    <div className={shell}>
      <div className="flex h-16 items-center overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.span
            key={i}
            initial={{ y: 28, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -28, opacity: 0 }}
            transition={{ duration: 0.4, ease: EASE }}
            className="font-display text-5xl font-light italic"
          >
            {HELLOS[i]}
          </motion.span>
        </AnimatePresence>
      </div>
      <div className="mt-4 space-y-3 text-[0.95rem]">
        <div className="max-w-[85%] rounded-2xl rounded-bl-md bg-frost/10 px-4 py-3">Me duele la garganta desde hace tres d&iacute;as.</div>
        <div className="mx-auto flex items-center gap-2 rounded-full border border-glacier/40 px-4 py-2 text-sm text-glacier">
          <Sparkles className="h-4 w-4 shrink-0" /> English brief for your doctor: sore throat, 3 days
        </div>
        <div className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-glacier px-4 py-3 text-navy">
          L&iacute;quidos tibios y descanso. Av&iacute;seme si empieza la fiebre.
          <span className="mt-1 block text-xs opacity-60">Doctor replied in the chat. You read it in Spanish.</span>
        </div>
      </div>
    </div>
  );
}

function RxVisual() {
  return (
    <div className={shell}>
      <div className="mb-4 flex items-center justify-between text-sm">
        <span className="inline-flex items-center gap-2 text-lemon">
          <Lock className="h-4 w-4" /> Draft Rx, visible to doctors only
        </span>
        <span className="rounded-full bg-frost/10 px-3 py-1 text-frost/60">Example</span>
      </div>
      <div className="rounded-2xl bg-frost/5 p-4">
        <p className="font-display text-xl">Amoxicillin 500 mg capsule</p>
        <motion.p
          initial={{ opacity: 0, y: 8 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.8 }}
          transition={{ duration: 0.7, ease: EASE, delay: 0.5 }}
          className="mt-3 rounded-xl bg-coral/20 px-3 py-2 text-sm text-coral-400"
        >
          Stopped: penicillin allergy on file
        </motion.p>
      </div>
      <ul className="mt-4 space-y-2 text-sm">
        {['Interaction check: no conflicts with active medications', 'Generic option flagged to lower the cost'].map((t, i) => (
          <motion.li
            key={t}
            initial={{ opacity: 0, x: -14 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.8 }}
            transition={{ duration: 0.6, ease: EASE, delay: 0.9 + i * 0.25 }}
            className="rounded-xl bg-glacier/10 px-3 py-2 text-glacier"
          >
            {t}
          </motion.li>
        ))}
      </ul>
      <p className="mt-4 text-xs text-frost/50">Every draft is logged for audit, including Texas SB 1188.</p>
    </div>
  );
}

function RecoveryVisual() {
  return (
    <div className={shell}>
      <div className="flex items-center justify-between text-sm">
        <span className="text-frost/70">Day 3 check-in: temperature</span>
        <span className="rounded-full bg-coral/20 px-3 py-1 text-coral-400">Flagged for your doctor</span>
      </div>
      <svg viewBox="0 0 400 160" className="mt-4 h-40 w-full overflow-visible" aria-hidden="true">
        <defs>
          <linearGradient id="rv" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#62A7EA" stopOpacity="0.35" />
            <stop offset="1" stopColor="#62A7EA" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d="M10 120 L70 110 L130 118 L190 96 L250 72 L310 44 L370 30 L370 160 L10 160 Z" fill="url(#rv)" />
        <motion.path
          d="M10 120 L70 110 L130 118 L190 96 L250 72 L310 44 L370 30"
          fill="none"
          stroke="#62A7EA"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true, amount: 0.6 }}
          transition={{ duration: 1.8, ease: EASE }}
        />
        <motion.circle
          cx="310"
          cy="44"
          fill="#FF5E4D"
          animate={{ r: [5, 18], opacity: [0.7, 0] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: 'easeOut' }}
        />
        <circle cx="310" cy="44" r="5" fill="#FF5E4D" />
      </svg>
      <div className="mt-4 rounded-2xl bg-frost/5 p-4 text-sm leading-relaxed text-frost/80">
        <p className="font-semibold text-frost">Lab explainer</p>
        Upload a lab PDF and get a plain-language summary in your language, plus questions to ask your doctor.
      </div>
    </div>
  );
}

const PANELS = [
  { id: 'scribe', label: 'AI medical scribe', title: 'A scribe that writes the note while you talk.', body: 'The visit becomes a SOAP note with ICD-10 codes, drafted for the doctor to review, edit, and sign. Your doctor looks at you, not at a keyboard.', Visual: ScribeVisual },
  { id: 'bridge', label: 'Bilingual express bridge', title: 'Say it in your language. The doctor gets it in English.', body: 'Write to your doctor in English, Spanish, Mandarin, Tagalog, or Vietnamese. They read a clear English brief and reply, and you read the answer in your language.', Visual: BridgeVisual },
  { id: 'rx', label: 'Doctor-only draft Rx', title: 'Drafts that check allergies before a doctor ever sees them.', body: 'The draft prescription is hidden from patients. It is screened for allergies and interactions, offers a lower-cost generic, and waits for the doctor to approve and sign.', Visual: RxVisual },
  { id: 'recovery', label: 'Day-3 recovery loop', title: 'A check-in on day three, so small problems stay small.', body: 'Log blood pressure, temperature, glucose, and pain. Anything worrying is flagged for your doctor. Upload a lab report and get it explained in plain language.', Visual: RecoveryVisual },
];

export default function AiCare() {
  const sectionRef = useRef(null);
  const pinRef = useRef(null);
  const trackRef = useRef(null);
  const barRef = useRef(null);
  const labelRefs = useRef([]);

  useLayoutEffect(() => {
    const mm = gsap.matchMedia();
    mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
      const track = trackRef.current;
      const pin = pinRef.current;
      if (!track || !pin) return undefined;
      const dist = () => Math.max(0, track.scrollWidth - window.innerWidth);
      const tween = gsap.to(track, {
        x: () => -dist(),
        ease: 'none',
        scrollTrigger: {
          trigger: pin,
          start: 'top top',
          end: () => `+=${dist()}`,
          pin: true,
          scrub: 0.8,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            if (barRef.current) barRef.current.style.transform = `scaleX(${self.progress})`;
            const idx = Math.min(PANELS.length - 1, Math.max(0, Math.floor(self.progress * (PANELS.length + 0.4)) - 0));
            labelRefs.current.forEach((el, i) => {
              if (el) el.dataset.on = String(i === idx);
            });
          },
        },
      });
      gsap.utils.toArray('[data-hpar]', track).forEach((el) => {
        gsap.fromTo(
          el,
          { x: 90 },
          {
            x: -90,
            ease: 'none',
            scrollTrigger: { trigger: el.closest('[data-panel]'), containerAnimation: tween, start: 'left right', end: 'right left', scrub: true },
          }
        );
      });
      return undefined;
    }, sectionRef);
    return () => mm.revert();
  }, []);

  return (
    <Sheet id="ai-care" className="-mt-16 bg-navy-950 pb-20 text-frost">
      <div ref={sectionRef}>
        <div ref={pinRef} className="relative overflow-hidden lg:h-screen">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ background: 'radial-gradient(45% 55% at 20% 30%, rgba(30,79,168,0.35), transparent 70%), radial-gradient(40% 50% at 85% 80%, rgba(242,234,30,0.16), transparent 70%)' }} />
          <div ref={trackRef} className="relative flex flex-col gap-24 px-6 py-28 will-change-transform lg:h-full lg:flex-row lg:items-center lg:gap-0 lg:px-0 lg:py-0">
            <div data-panel className="flex flex-col justify-center lg:w-[62vw] lg:shrink-0 lg:px-[5vw]">
              <h2 className="font-display font-soft text-[clamp(2.6rem,6.2vw,6.4rem)] font-light leading-[0.98] tracking-[-0.035em]">
                Four quiet assistants. One doctor in charge.
              </h2>
              <p className="mt-8 max-w-lg text-lg leading-relaxed text-frost/70">
                The AI drafts, flags, and translates. Your doctor decides, and nothing reaches a prescription without their signature.
              </p>
              <p className="mt-10 hidden text-sm text-frost/50 lg:block">Keep scrolling, the story moves sideways.</p>
            </div>

            {PANELS.map(({ id, label, title, body, Visual }) => (
              <div key={id} data-panel className="grid items-center gap-10 lg:w-[82vw] lg:shrink-0 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14 lg:px-[4vw]">
                <div data-hpar>
                  <p className="text-sm text-glacier">{label}</p>
                  <h3 className="mt-4 font-display font-soft text-[clamp(2rem,3.6vw,3.6rem)] font-light leading-[1.04] tracking-[-0.03em]">{title}</h3>
                  <p className="mt-6 max-w-md leading-relaxed text-frost/70">{body}</p>
                </div>
                <div className="flex justify-center lg:justify-end">
                  <Visual />
                </div>
              </div>
            ))}
            <div className="hidden lg:block lg:w-[6vw] lg:shrink-0" aria-hidden="true" />
          </div>

          <div className="absolute inset-x-12 bottom-8 hidden lg:block" aria-hidden="true">
            <div className="h-px w-full bg-frost/15">
              <div ref={barRef} className="h-px origin-left scale-x-0 bg-lemon" />
            </div>
            <div className="mt-3 flex justify-between text-xs text-frost/40">
              {PANELS.map((p, i) => (
                <span key={p.id} ref={(el) => (labelRefs.current[i] = el)} className="transition-colors data-[on=true]:text-lemon">
                  {p.label}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </Sheet>
  );
}