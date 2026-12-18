import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import Magnetic from './Magnetic';
import { EASE } from '../../lib/fx';

const NAVY = '#0C1B48';
const FROST = '#EEF4FC';
const LEMON = '#F2EA1E';

const VARIANTS = {
  lemon: { bg: LEMON, border: 'transparent', sweep: FROST, text: NAVY, hover: NAVY, ring: 'rgba(12,27,72,0.2)' },
  glass: { bg: 'rgba(238,244,252,0.06)', border: 'rgba(238,244,252,0.3)', sweep: FROST, text: FROST, hover: NAVY, ring: 'rgba(238,244,252,0.3)' },
  navy: { bg: NAVY, border: 'transparent', sweep: LEMON, text: FROST, hover: NAVY, ring: 'rgba(238,244,252,0.25)' },
  outline: { bg: 'transparent', border: 'rgba(12,27,72,0.35)', sweep: NAVY, text: NAVY, hover: FROST, ring: 'rgba(12,27,72,0.2)' },
};

const SLIDE = { transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)' };

export default function RollButton({ to, href, onClick, children, variant = 'lemon', className = '', cursor = '', size = 'md', ...rest }) {
  const v = VARIANTS[variant] || VARIANTS.lemon;
  const [ripples, setRipples] = useState([]);
  const Comp = to ? Link : href ? 'a' : 'button';
  const extra = to ? { to } : href ? { href } : { type: 'button' };

  const onPointerDown = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const id = Math.random();
    setRipples((rs) => [...rs, { id, x: e.clientX - r.left, y: e.clientY - r.top }]);
  };

  const pad = size === 'sm' ? 'px-5 py-2.5 text-sm' : 'px-7 py-4 text-[0.98rem]';

  return (
    <Magnetic>
      <Comp
        {...extra}
        {...rest}
        onClick={onClick}
        onPointerDown={onPointerDown}
        data-cursor={cursor}
        style={{ backgroundColor: v.bg, border: `1px solid ${v.border}` }}
        className={`group relative inline-flex items-center overflow-hidden rounded-full font-semibold tracking-[-0.01em] ${pad} ${className}`}
      >
        <span
          aria-hidden="true"
          style={{ ...SLIDE, backgroundColor: v.sweep }}
          className="absolute inset-0 translate-y-[101%] rounded-[inherit] transition-transform duration-500 group-hover:translate-y-0"
        />
        <span className="relative z-10 block overflow-hidden">
          <span style={{ ...SLIDE, color: v.text }} className="block transition-transform duration-500 group-hover:-translate-y-[110%]">
            {children}
          </span>
          <span
            aria-hidden="true"
            style={{ ...SLIDE, color: v.hover }}
            className="absolute inset-0 block translate-y-[110%] transition-transform duration-500 group-hover:translate-y-0"
          >
            {children}
          </span>
        </span>
        {ripples.map((r) => (
          <motion.span
            key={r.id}
            aria-hidden="true"
            className="pointer-events-none absolute z-20 h-10 w-10 rounded-full"
            style={{ left: r.x - 20, top: r.y - 20, backgroundColor: v.ring }}
            initial={{ scale: 0, opacity: 0.7 }}
            animate={{ scale: 10, opacity: 0 }}
            transition={{ duration: 0.8, ease: EASE }}
            onAnimationComplete={() => setRipples((rs) => rs.filter((x) => x.id !== r.id))}
          />
        ))}
      </Comp>
    </Magnetic>
  );
}