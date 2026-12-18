import React from 'react';
import { motion } from 'framer-motion';

const DOTS = [
  { id: 'top', label: 'Welcome' },
  { id: 'coverage', label: 'Coverage' },
  { id: 'pricing', label: 'Pricing' },
  { id: 'ai-care', label: 'AI-assisted care' },
  { id: 'safety', label: 'Safety' },
  { id: 'journey', label: 'How it works' },
  { id: 'join', label: 'For doctors' },
];

export default function SectionDots({ active, onNavigate, ready }) {
  const current = active || 'top';
  return (
    <motion.nav
      aria-label="Page sections"
      initial={{ opacity: 0, x: 20 }}
      animate={ready ? { opacity: 1, x: 0 } : {}}
      transition={{ duration: 0.8, delay: 1.2 }}
      className="fixed right-5 top-1/2 z-[60] hidden -translate-y-1/2 flex-col items-end gap-3 xl:flex"
    >
      {DOTS.map((d) => {
        const on = current === d.id;
        return (
          <button
            key={d.id}
            type="button"
            onClick={() => onNavigate(d.id)}
            aria-label={d.label}
            aria-current={on ? 'true' : undefined}
            className="group flex items-center gap-3"
          >
            <span className="translate-x-2 rounded-full bg-navy/80 px-3 py-1 text-xs text-frost opacity-0 backdrop-blur transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100">
              {d.label}
            </span>
            <span
              className={`block rounded-full transition-all duration-500 ease-expo ${
                on ? 'h-7 w-2 bg-lemon' : 'h-2 w-2 bg-frost/40 mix-blend-difference group-hover:bg-frost'
              }`}
            />
          </button>
        );
      })}
    </motion.nav>
  );
}