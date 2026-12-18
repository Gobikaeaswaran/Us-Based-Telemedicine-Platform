import React from 'react';

export function PulseMark({ className = 'h-9 w-9' }) {
  return (
    <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
      <rect width="36" height="36" rx="11" fill="#62A7EA" />
      <path d="M4 19h7l3.5-9 5.5 17 3.5-10 2 2H32" fill="none" stroke="#0C1B48" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function Logo({ className = '', tone = 'light' }) {
  return (
    <span className={`inline-flex items-center gap-3 ${className}`}>
      <PulseMark />
      <span
        style={{
          color: tone === 'light' ? '#EEF4FC' : '#0C1B48',
          fontFamily: '"Fraunces Variable", Fraunces, Georgia, serif',
          fontSize: '1.3rem',
          fontWeight: 420,
          lineHeight: 1,
          letterSpacing: '-0.02em',
        }}
      >
        US Telemedicine
      </span>
    </span>
  );
}