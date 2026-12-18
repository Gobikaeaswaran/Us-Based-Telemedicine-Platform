import React from 'react';
import { motion, useScroll, useSpring, useTransform, useVelocity } from 'framer-motion';

function Cross() {
  return (
    <svg viewBox="0 0 24 24" className="h-[0.7em] w-[0.7em] shrink-0" aria-hidden="true">
      <path d="M9 2h6v7h7v6h-7v7H9v-7H2V9h7z" fill="currentColor" />
    </svg>
  );
}

function Row({ items, reverse, tone }) {
  const list = [...items, ...items];
  return (
    <div className={`flex w-max whitespace-nowrap ${reverse ? 'animate-marquee-rev' : 'animate-marquee'} ${tone}`} aria-hidden="true">
      {list.map((t, i) => (
        <span key={i} className="flex items-center gap-8 pr-8 font-display text-[clamp(2.2rem,5vw,4.4rem)] font-light italic leading-none tracking-[-0.02em]">
          {t}
          <Cross />
        </span>
      ))}
    </div>
  );
}

export default function Marquee({ items }) {
  const list = items && items.length ? items : ['Cold & Flu', 'Allergies & Sinus', 'Skin Rashes', 'UTI', 'Refills', 'GI Care', 'Pink Eye'];
  const { scrollY } = useScroll();
  const velocity = useVelocity(scrollY);
  const smooth = useSpring(velocity, { stiffness: 120, damping: 40 });
  const skew = useTransform(smooth, [-2500, 0, 2500], [7, 0, -7]);

  return (
    <div className="relative z-30 -mt-28 overflow-hidden pb-24 pt-16" role="note" aria-label={`Conditions treated: ${list.join(', ')}`}>
      <motion.div style={{ skewX: skew }} className="-mx-[8%] w-[116%] -rotate-[1.8deg] bg-lemon py-5 text-navy shadow-amber">
        <Row items={list} tone="" />
      </motion.div>
      <motion.div style={{ skewX: skew }} className="-mx-[8%] -mt-4 w-[116%] rotate-[1.8deg] bg-glacier py-5 text-navy">
        <Row items={[...list].reverse()} reverse tone="" />
      </motion.div>
    </div>
  );
}