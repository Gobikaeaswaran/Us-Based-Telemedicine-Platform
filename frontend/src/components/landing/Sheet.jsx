import React, { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';

/** A section that rises over the previous one: its top corners start rounded and square off as it arrives. */
export default function Sheet({ id, className = '', radius = 84, children }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'start 25%'] });
  const r = useTransform(scrollYProgress, [0, 1], [radius, 0]);
  return (
    <motion.section id={id} ref={ref} style={{ borderTopLeftRadius: r, borderTopRightRadius: r }} className={`relative ${className}`}>
      {children}
    </motion.section>
  );
}