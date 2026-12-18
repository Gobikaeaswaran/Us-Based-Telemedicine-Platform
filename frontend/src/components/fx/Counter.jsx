import React, { useEffect, useRef } from 'react';
import { animate, motion, useInView, useMotionValue, useTransform } from 'framer-motion';
import { EASE, usePrefersReducedMotion } from '../../lib/fx';

export default function Counter({ to, prefix = '', suffix = '', duration = 1.8, className = '' }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-10% 0px' });
  const reduced = usePrefersReducedMotion();
  const mv = useMotionValue(0);
  const text = useTransform(mv, (v) => `${prefix}${Math.round(v)}${suffix}`);
  useEffect(() => {
    if (!inView) return undefined;
    if (reduced) {
      mv.set(to);
      return undefined;
    }
    const c = animate(mv, to, { duration, ease: EASE });
    return () => c.stop();
  }, [inView, reduced, to, duration, mv]);
  return (
    <motion.span ref={ref} className={className}>
      {text}
    </motion.span>
  );
}