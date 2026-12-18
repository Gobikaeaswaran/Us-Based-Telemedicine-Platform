import React, { useRef } from 'react';
import { motion, useMotionTemplate, useMotionValue, useScroll, useSpring, useTransform } from 'framer-motion';
import { Check, Lock, Sparkles } from 'lucide-react';
import SplitText from '../fx/SplitText';
import RollButton from '../fx/Button';
import LiveNumber from '../fx/LiveNumber';
import { EASE, EASE_IO, useFinePointer } from '../../lib/fx';

const ECG =
  'M0 100 H260 L284 100 L304 62 L326 142 L352 14 L384 186 L410 100 H520 L540 88 L560 100 H700 L716 100 L732 70 L752 130 L774 100 H1200';

function Depth({ mx, my, depth, float = 10, delay = 0, className = '', children }) {
  const x = useTransform(mx, (v) => v * depth);
  const y = useTransform(my, (v) => v * depth);
  return (
    <motion.div style={{ x, y }} className={className}>
      <motion.div animate={{ y: [0, -float, 0] }} transition={{ duration: 7 + delay, repeat: Infinity, ease: 'easeInOut' }}>
        {children}
      </motion.div>
    </motion.div>
  );
}

function GlassCard({ children, className = '' }) {
  return (
    <div className={`rounded-3xl border border-frost/15 bg-navy-700/50 p-5 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.85)] backdrop-blur-xl ${className}`}>
      {children}
    </div>
  );
}

function Entrance({ ready, delay, children, className = '' }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 70, rotate: 3, filter: 'blur(12px)' }}
      animate={ready ? { opacity: 1, y: 0, rotate: 0, filter: 'blur(0px)' } : {}}
      transition={{ duration: 1.2, ease: EASE, delay }}
    >
      {children}
    </motion.div>
  );
}

function HeroCards({ ready, mx, my }) {
  const scribe = ['Sore throat, 3 days', 'Voice slightly hoarse', 'Viral URI likely'];
  const guards = ['Allergy check', 'Interaction check', 'Generic option'];
  return (
    <div className="relative mx-auto h-[27rem] w-full max-w-[30rem]">
      <Entrance ready={ready} delay={1.5} className="absolute right-0 top-0 z-10 w-[62%]">
        <Depth mx={mx} my={my} depth={-16} float={8} delay={1}>
          <GlassCard>
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 text-glacier">
                <Sparkles className="h-3.5 w-3.5" /> AI scribe
              </span>
              <span className="rounded-full bg-frost/10 px-2 py-0.5 text-frost/60">Example</span>
            </div>
            <div className="mt-3 space-y-2">
              {scribe.map((t, i) => (
                <motion.p
                  key={t}
                  className="text-sm text-frost/85"
                  animate={{ clipPath: ['inset(0 100% 0 0)', 'inset(0 0% 0 0)', 'inset(0 0% 0 0)', 'inset(0 100% 0 0)'] }}
                  transition={{ duration: 7, times: [0, 0.2, 0.85, 1], repeat: Infinity, delay: 2.6 + i * 0.5, ease: 'easeInOut' }}
                >
                  {t}
                </motion.p>
              ))}
            </div>
            <span className="mt-3 inline-block rounded-md bg-lemon/15 px-2 py-1 text-xs font-semibold text-lemon">ICD-10 J06.9</span>
          </GlassCard>
        </Depth>
      </Entrance>

      <Entrance ready={ready} delay={1.3} className="absolute left-0 top-[7rem] z-20 w-[82%]">
        <Depth mx={mx} my={my} depth={-30} float={12} delay={0}>
          <GlassCard>
            <div className="flex items-center gap-4">
              <div className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-glacier to-lemon font-display text-xl font-semibold text-navy">HB</div>
              <div>
                <p className="font-display text-lg leading-tight text-frost">Dr. Hannah Brooks, MD</p>
                <p className="text-sm text-frost/60">Licensed in 6 states</p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2 text-xs">
              <span className="rounded-full bg-glacier/15 px-3 py-1 text-glacier">License verified</span>
              <span className="rounded-full bg-frost/10 px-3 py-1 text-frost/80">Live video</span>
              <span className="rounded-full bg-frost/10 px-3 py-1 text-frost/80">Async express</span>
            </div>
          </GlassCard>
        </Depth>
      </Entrance>

      <Entrance ready={ready} delay={1.7} className="absolute right-[2%] top-[17rem] z-30 w-[70%]">
        <Depth mx={mx} my={my} depth={-46} float={9} delay={2}>
          <GlassCard className="!bg-navy-800/70">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 text-lemon">
                <Lock className="h-3.5 w-3.5" /> Draft Rx, doctor only
              </span>
            </div>
            <ul className="mt-3 space-y-1.5">
              {guards.map((g, i) => (
                <motion.li
                  key={g}
                  className="flex items-center gap-2 text-sm text-frost/85"
                  initial={{ opacity: 0.25 }}
                  animate={{ opacity: [0.25, 1, 1, 0.25] }}
                  transition={{ duration: 6, times: [0, 0.15, 0.85, 1], repeat: Infinity, delay: 3 + i * 0.6 }}
                >
                  <span className="grid h-4 w-4 place-items-center rounded-full bg-glacier text-navy">
                    <Check className="h-3 w-3" strokeWidth={3} />
                  </span>
                  {g}
                </motion.li>
              ))}
            </ul>
          </GlassCard>
        </Depth>
      </Entrance>
    </div>
  );
}

export default function Hero({ ready, coverage, user, portalPath, onNavigate }) {
  const ref = useRef(null);
  const fine = useFinePointer();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });

  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const mx = useSpring(rx, { stiffness: 70, damping: 18 });
  const my = useSpring(ry, { stiffness: 70, damping: 18 });
  const lx = useMotionValue(50);
  const ly = useMotionValue(38);
  const spot = useMotionTemplate`radial-gradient(540px circle at ${lx}% ${ly}%, rgba(169,205,244,0.16), transparent 60%)`;

  const yText = useTransform(scrollYProgress, [0, 1], [0, -130]);
  const yCards = useTransform(scrollYProgress, [0, 1], [0, -280]);
  const yBlobA = useTransform(scrollYProgress, [0, 1], [0, 170]);
  const yBlobB = useTransform(scrollYProgress, [0, 1], [0, 300]);
  const yBlobC = useTransform(scrollYProgress, [0, 1], [0, 90]);
  const fade = useTransform(scrollYProgress, [0, 0.7], [1, 0]);

  const onMove = (e) => {
    const r = ref.current.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    rx.set((px - 0.5) * 2);
    ry.set((py - 0.5) * 2);
    lx.set(px * 100);
    ly.set(py * 100);
  };

  return (
    <section id="top" ref={ref} onPointerMove={fine ? onMove : undefined} className="relative isolate min-h-[100svh] overflow-hidden bg-navy text-frost" style={{ backgroundColor: '#0C1B48', color: '#EEF4FC' }}>
      {/* Layered atmosphere */}
      <div aria-hidden="true" className="absolute inset-0 -z-10">
        <motion.div
          className="absolute inset-0"
          initial={{ opacity: 0 }}
          animate={ready ? { opacity: 1 } : {}}
          transition={{ duration: 2, ease: 'easeOut' }}
        >
          <motion.div style={{ y: yBlobA }} className="absolute -left-[18%] -top-[22%] h-[80vmax] w-[80vmax]">
            <div className="h-full w-full animate-drift-a rounded-full" style={{ background: 'radial-gradient(closest-side, rgba(30,79,168,0.75), rgba(30,79,168,0) 70%)' }} />
          </motion.div>
          <motion.div style={{ y: yBlobB }} className="absolute -bottom-[30%] -right-[18%] h-[70vmax] w-[70vmax]">
            <div className="h-full w-full animate-drift-b rounded-full" style={{ background: 'radial-gradient(closest-side, rgba(242,234,30,0.22), rgba(242,234,30,0) 70%)' }} />
          </motion.div>
          <motion.div style={{ y: yBlobC }} className="absolute right-[5%] top-[6%] h-[48vmax] w-[48vmax]">
            <div className="h-full w-full animate-drift-c rounded-full" style={{ background: 'radial-gradient(closest-side, rgba(98,167,234,0.34), rgba(98,167,234,0) 70%)' }} />
          </motion.div>
          <div className="absolute -bottom-[20%] left-[8%] h-[40vmax] w-[40vmax]">
            <div className="h-full w-full animate-drift-b rounded-full" style={{ background: 'radial-gradient(closest-side, rgba(255,94,77,0.22), rgba(255,94,77,0) 70%)' }} />
          </div>
        </motion.div>
        <div className="absolute left-1/2 top-[-25%] h-[150%] w-[170%] -translate-x-1/2">
          <div
            className="h-full w-full origin-top animate-beam"
            style={{ background: 'conic-gradient(from 180deg at 50% 0%, transparent 0deg, transparent 152deg, rgba(169,205,244,0.17) 180deg, transparent 208deg, transparent 360deg)' }}
          />
        </div>
        <div className="lp-grid absolute inset-0" />
        <motion.div className="absolute inset-0" style={{ background: spot }} />
        <div className="lp-grain absolute inset-0" />
      </div>

      {/* ECG trace */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-[50%] -z-[5] h-[26vh] -translate-y-1/2">
        <svg viewBox="0 0 1200 200" preserveAspectRatio="none" className="h-full w-full overflow-visible">
          <motion.path
            d={ECG}
            fill="none"
            stroke="rgba(98,167,234,0.32)"
            strokeWidth="1.5"
            vectorEffect="non-scaling-stroke"
            initial={{ pathLength: 0 }}
            animate={ready ? { pathLength: 1 } : {}}
            transition={{ duration: 2.6, ease: EASE_IO, delay: 0.3 }}
          />
          {ready && (
            <path
              d={ECG}
              pathLength="1000"
              fill="none"
              stroke="#A9CDF4"
              strokeWidth="2.5"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
              className="animate-ecg-run"
              style={{ strokeDasharray: '90 910', animationDelay: '3s', filter: 'drop-shadow(0 0 8px rgba(98,167,234,0.9))' }}
            />
          )}
        </svg>
      </div>

      <div className="relative z-10 mx-auto flex min-h-[100svh] max-w-[1480px] flex-col justify-end px-6 pb-44 pt-36 lg:px-12">
        <motion.div style={{ y: yText, opacity: fade }}>
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={ready ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.9, ease: EASE, delay: 0.1 }}
            className="mb-8 inline-flex items-center gap-3 rounded-full border border-frost/15 bg-frost/5 py-2 pl-3 pr-5 text-sm backdrop-blur"
          >
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-pulse-ring rounded-full bg-glacier" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-glacier" />
            </span>
            <span className="tabular-nums text-frost/85" aria-live="polite">
              <LiveNumber value={coverage.total} className="font-semibold text-frost" /> verified doctors across{' '}
              {coverage.covered || 0} of {coverage.totalStates} jurisdictions
            </span>
          </motion.div>

          <h1 className="font-display font-soft text-[clamp(3.1rem,9vw,9.6rem)] font-[330] leading-[0.93] tracking-[-0.035em]">
            <span className="block">
              <SplitText text="A doctor licensed" play={ready} delay={0.15} />
            </span>
            <span className="block italic">
              <SplitText text="in your state," play={ready} delay={0.55} />
            </span>
            <span className="block">
              <SplitText text="on your screen." play={ready} delay={0.9} />
            </span>
          </h1>

          <div className="mt-12 grid items-start gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <SplitText
                as="p"
                by="word"
                text="Live video visits are $69. Bilingual no-video consults are $29. Every prescription is signed by the doctor who treated you."
                play={ready}
                delay={1.5}
                stagger={0.035}
                duration={0.9}
                className="max-w-xl text-lg leading-relaxed text-frost/75 sm:text-xl"
              />
              <motion.div
                initial={{ opacity: 0, y: 30, scale: 0.94 }}
                animate={ready ? { opacity: 1, y: 0, scale: 1 } : {}}
                transition={{ duration: 1, ease: EASE, delay: 2 }}
                className="mt-9 flex flex-wrap items-center gap-4"
              >
                {user ? (
                  <RollButton to={portalPath} variant="lemon" cursor="Go">
                    Open my portal
                  </RollButton>
                ) : (
                  <RollButton to="/auth?tab=register_patient" variant="lemon" cursor="Book">
                    Book a visit
                  </RollButton>
                )}
                <RollButton to="/auth?tab=register_doctor" variant="glass" cursor="Join">
                  Join as a doctor
                </RollButton>
              </motion.div>
              <motion.p
                initial={{ opacity: 0 }}
                animate={ready ? { opacity: 1 } : {}}
                transition={{ duration: 1, delay: 2.4 }}
                className="mt-6 text-sm text-frost/55"
              >
                Not for emergencies. Call 911, or call or text 988 for crisis support.{' '}
                <button type="button" onClick={() => onNavigate('safety')} className="underline underline-offset-4 hover:text-frost">
                  See how we handle them
                </button>
              </motion.p>
            </div>

            <motion.div style={{ y: yCards }} className="relative lg:col-span-4 lg:col-start-9 lg:-mt-[12rem] xl:-mt-[15rem] 2xl:-mt-[17rem]">
              <HeroCards ready={ready} mx={mx} my={my} />
            </motion.div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}