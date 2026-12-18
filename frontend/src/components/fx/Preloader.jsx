import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { PulseMark } from './Logo';
import { EASE_IO } from '../../lib/fx';

const STATUS = ['Checking state licenses', 'Opening the waiting room', 'Securing your session'];
const ECG = 'M0 100 H300 L330 100 L350 60 L375 140 L400 20 L430 180 L455 100 H560 L580 90 L600 100 H700 L720 100 L735 70 L755 130 L780 100 H1200';

export default function Preloader({ onFinish }) {
  const [pct, setPct] = useState(0);

  useEffect(() => {
    let raf;
    let timer;
    const start = performance.now();
    const total = 2400;
    const tick = (now) => {
      const t = Math.min(1, (now - start) / total);
      setPct(Math.round((1 - Math.pow(1 - t, 3)) * 100));
      if (t < 1) raf = requestAnimationFrame(tick);
      else timer = setTimeout(onFinish, 380);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
    };
  }, [onFinish]);

  const status = STATUS[Math.min(STATUS.length - 1, Math.floor(pct / 34))];

  return (
    <motion.div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-[200] overflow-hidden bg-navy-950 text-frost"
      initial={{ clipPath: 'inset(0% 0% 0% 0%)' }}
      exit={{ clipPath: 'inset(0% 0% 100% 0%)', transition: { duration: 1.05, ease: EASE_IO } }}
    >
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{ background: 'radial-gradient(60% 50% at 50% 55%, rgba(47,111,196,0.28), transparent 70%)' }}
      />
      <motion.div
        className="absolute inset-0 flex flex-col justify-between p-6 sm:p-10"
        exit={{ y: -70, opacity: 0, transition: { duration: 0.7, ease: EASE_IO } }}
      >
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-3 font-display text-xl">
            <PulseMark className="h-8 w-8" /> US Telemedicine
          </span>
          <span className="text-sm text-frost/60">{status}</span>
        </div>

        <svg viewBox="0 0 1200 200" preserveAspectRatio="none" className="h-[22vh] w-full overflow-visible" aria-hidden="true">
          <motion.path
            d={ECG}
            fill="none"
            stroke="#A9CDF4"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
            style={{ filter: 'drop-shadow(0 0 10px rgba(98,167,234,0.9))' }}
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 2.3, ease: 'easeInOut' }}
          />
        </svg>

        <div className="flex items-end justify-between">
          <p className="max-w-[16rem] text-sm leading-relaxed text-frost/60">A doctor licensed in your state, on your screen.</p>
          <span className="font-display text-[clamp(5rem,18vw,15rem)] font-light leading-[0.8] tabular-nums tracking-[-0.04em] text-frost">
            {pct}
          </span>
        </div>
      </motion.div>
    </motion.div>
  );
}