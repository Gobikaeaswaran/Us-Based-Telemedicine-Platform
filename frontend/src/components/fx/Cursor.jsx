import React, { useEffect, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';
import { useFinePointer, usePrefersReducedMotion } from '../../lib/fx';

export default function Cursor() {
  const fine = useFinePointer();
  const reduced = usePrefersReducedMotion();
  const x = useMotionValue(-120);
  const y = useMotionValue(-120);
  const sx = useSpring(x, { stiffness: 260, damping: 28, mass: 0.5 });
  const sy = useSpring(y, { stiffness: 260, damping: 28, mass: 0.5 });
  const [hot, setHot] = useState(false);
  const [label, setLabel] = useState('');
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (!fine || reduced) return undefined;
    const move = (e) => {
      x.set(e.clientX);
      y.set(e.clientY);
      setShown(true);
    };
    const over = (e) => {
      const t = e.target && e.target.closest ? e.target.closest('[data-cursor], a, button, [role="button"]') : null;
      setHot(!!t);
      setLabel(t ? t.getAttribute('data-cursor') || '' : '');
    };
    const leave = () => setShown(false);
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerover', over, { passive: true });
    document.documentElement.addEventListener('pointerleave', leave);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerover', over);
      document.documentElement.removeEventListener('pointerleave', leave);
    };
  }, [fine, reduced, x, y]);

  if (!fine || reduced) return null;
  const size = label ? 92 : hot ? 56 : 30;

  return (
    <>
      <motion.div aria-hidden="true" style={{ x: sx, y: sy }} className="pointer-events-none fixed left-0 top-0 z-[95]">
        <motion.div
          animate={{ width: size, height: size, opacity: shown ? 1 : 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 24 }}
          className="-translate-x-1/2 -translate-y-1/2 grid place-items-center rounded-full border border-glacier/70 bg-glacier/10 text-[0.7rem] font-semibold text-glacier backdrop-blur-[2px]"
        >
          {label}
        </motion.div>
      </motion.div>
      <motion.div aria-hidden="true" style={{ x, y }} className="pointer-events-none fixed left-0 top-0 z-[96]">
        <div className="h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-lemon" />
      </motion.div>
    </>
  );
}