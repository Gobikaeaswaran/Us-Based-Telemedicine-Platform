import React, { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';

function Word({ w, i, n, progress }) {
  const start = i / n;
  const end = Math.min(1, start + 2.2 / n);
  const opacity = useTransform(progress, [start, end], [0.14, 1]);
  return (
    <span className="mr-[0.24em] inline-block">
      <motion.span style={{ opacity }} className="inline-block">
        {w}
      </motion.span>
    </span>
  );
}

const TEXT =
  'Pick your state. Pick a time. A doctor licensed where you live joins you by video, or by message in your own language, and signs your prescription themselves.';

export default function Statement() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.85', 'end 0.45'] });
  const words = TEXT.split(' ');
  return (
    <section className="relative bg-navy px-6 pb-44 pt-24 text-frost lg:px-12">
      <div aria-hidden="true" className="pointer-events-none absolute -right-[10%] top-0 h-[60vmax] w-[60vmax]" style={{ background: 'radial-gradient(closest-side, rgba(30,79,168,0.35), transparent 70%)' }} />
      <p
        ref={ref}
        aria-label={TEXT}
        className="relative mx-auto max-w-[1180px] font-display font-soft text-[clamp(2rem,4.8vw,4.6rem)] font-light leading-[1.1] tracking-[-0.025em]"
      >
        {words.map((w, i) => (
          <Word key={i} w={w} i={i} n={words.length} progress={scrollYProgress} />
        ))}
      </p>
    </section>
  );
}