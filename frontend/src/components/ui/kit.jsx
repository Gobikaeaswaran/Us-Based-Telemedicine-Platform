import React, { forwardRef } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, Loader2 } from 'lucide-react';
import { EASE } from '../../lib/fx';
import { humanize } from '../../lib/flex';

export const C = {
  navy: '#0C1B48', navy950: '#060D2A', navy800: '#13286A', navy700: '#1B3A86',
  glacier: '#62A7EA', glacier200: '#D3E7FA', glacier300: '#A9CDF4',
  lemon: '#F2EA1E', frost: '#EEF4FC', coral: '#FF5E4D', azure: '#1E4FA8',
};
export const SERIF = '"Fraunces Variable", Fraunces, Georgia, "Times New Roman", serif';
export const SANS = '"Instrument Sans Variable", "Instrument Sans", ui-sans-serif, system-ui, "Segoe UI", sans-serif';

export const inputCls =
  'w-full rounded-2xl border border-[#0C1B48]/15 bg-white px-4 py-3 text-[0.95rem] text-[#0C1B48] placeholder:text-[#0C1B48]/35 outline-none transition-all duration-300 focus:border-[#62A7EA] focus:ring-4 focus:ring-[#62A7EA]/25 disabled:bg-[#EEF4FC] disabled:text-[#0C1B48]/50';

export function Reveal({ children, delay = 0, y = 22, className = '' }) {
  return (
    <motion.div className={className} initial={{ opacity: 0, y }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: EASE, delay }}>
      {children}
    </motion.div>
  );
}

export function Card({ children, className = '', hover = false, dark = false, ...rest }) {
  return (
    <motion.div
      whileHover={hover ? { y: -4 } : undefined}
      transition={{ type: 'spring', stiffness: 300, damping: 24 }}
      className={`rounded-[1.75rem] border p-5 sm:p-7 ${
        dark
          ? 'border-[#EEF4FC]/15 bg-[#13286A]/60 text-[#EEF4FC]'
          : 'border-[#0C1B48]/10 bg-white text-[#0C1B48] shadow-[0_18px_50px_-30px_rgba(12,27,72,0.35)]'
      } ${className}`}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

export function Field({ label, hint, children, className = '' }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-[0.78rem] font-semibold tracking-wide text-[#0C1B48]/70">{label}</span>
      {children}
      {hint ? <span className="mt-1.5 block text-xs text-[#0C1B48]/50">{hint}</span> : null}
    </label>
  );
}

export const Input = forwardRef(function Input({ className = '', ...p }, ref) {
  return <input ref={ref} className={`${inputCls} ${className}`} {...p} />;
});
export const Select = forwardRef(function Select({ className = '', children, ...p }, ref) {
  return (
    <select ref={ref} className={`${inputCls} appearance-none bg-[length:1rem] pr-10 ${className}`} {...p}>
      {children}
    </select>
  );
});
export const Textarea = forwardRef(function Textarea({ className = '', ...p }, ref) {
  return <textarea ref={ref} className={`${inputCls} min-h-[7rem] resize-y ${className}`} {...p} />;
});

const BTN = {
  primary: 'bg-[#0C1B48] text-[#EEF4FC] hover:bg-[#1B3A86]',
  lemon: 'bg-[#F2EA1E] text-[#0C1B48] hover:bg-[#F7F17A]',
  glacier: 'bg-[#62A7EA] text-[#0C1B48] hover:bg-[#A9CDF4]',
  ghost: 'border border-[#0C1B48]/20 text-[#0C1B48] hover:bg-[#0C1B48]/5',
  danger: 'bg-[#FF5E4D] text-white hover:bg-[#E5432F]',
  light: 'border border-[#EEF4FC]/25 bg-[#EEF4FC]/10 text-[#EEF4FC] hover:bg-[#EEF4FC]/20',
};
export const Btn = forwardRef(function Btn({ variant = 'primary', loading = false, disabled, className = '', size = 'md', children, type = 'button', ...rest }, ref) {
  const pad = size === 'sm' ? 'px-4 py-2 text-sm' : size === 'lg' ? 'px-7 py-4 text-base' : 'px-5 py-3 text-[0.95rem]';
  const off = disabled || loading;
  return (
    <motion.button
      ref={ref}
      type={type}
      disabled={off}
      whileHover={off ? undefined : { y: -2 }}
      whileTap={off ? undefined : { scale: 0.97 }}
      transition={{ type: 'spring', stiffness: 400, damping: 22 }}
      className={`inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-colors duration-300 disabled:cursor-not-allowed disabled:opacity-50 ${pad} ${BTN[variant] || BTN.primary} ${className}`}
      {...rest}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
      {children}
    </motion.button>
  );
});

const CHIP = {
  glacier: 'bg-[#62A7EA]/20 text-[#1E4FA8]',
  lemon: 'bg-[#F2EA1E]/60 text-[#0C1B48]',
  navy: 'bg-[#0C1B48] text-[#EEF4FC]',
  coral: 'bg-[#FF5E4D]/15 text-[#C23B2B]',
  soft: 'bg-[#0C1B48]/10 text-[#0C1B48]/70',
  onDark: 'bg-[#EEF4FC]/10 text-[#EEF4FC]/80',
};
export function Chip({ tone = 'soft', children, className = '' }) {
  return <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${CHIP[tone] || CHIP.soft} ${className}`}>{children}</span>;
}

const NOTE = {
  error: ['border-[#FF5E4D]/40 bg-[#FF5E4D]/10 text-[#9E2A1C]', AlertCircle],
  ok: ['border-[#62A7EA]/50 bg-[#62A7EA]/15 text-[#173F86]', CheckCircle2],
  info: ['border-[#0C1B48]/15 bg-[#0C1B48]/5 text-[#0C1B48]/80', Info],
  warn: ['border-[#F2EA1E] bg-[#F2EA1E]/30 text-[#0C1B48]', AlertCircle],
};
export function Notice({ tone = 'info', children, className = '' }) {
  if (!children) return null;
  const [cls, Icon] = NOTE[tone] || NOTE.info;
  return (
    <motion.div
      initial={{ opacity: 0, y: -8, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.4, ease: EASE }}
      role={tone === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-3 rounded-2xl border px-4 py-3 text-sm leading-relaxed ${cls} ${className}`}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="min-w-0">{children}</div>
    </motion.div>
  );
}

export function Spinner({ label = 'Loading' }) {
  return (
    <div className="flex items-center gap-3 py-8 text-sm text-[#0C1B48]/60" role="status">
      <Loader2 className="h-5 w-5 animate-spin text-[#62A7EA]" /> {label}...
    </div>
  );
}

export function Empty({ title, body, icon: Icon }) {
  return (
    <div className="rounded-3xl border border-dashed border-[#0C1B48]/20 px-6 py-10 text-center">
      {Icon ? (
        <motion.div animate={{ y: [0, -6, 0] }} transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }} className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-[#62A7EA]/20 text-[#1E4FA8]">
          <Icon className="h-6 w-6" />
        </motion.div>
      ) : null}
      <p className="font-display text-xl" style={{ fontFamily: SERIF }}>{title}</p>
      {body ? <p className="mx-auto mt-2 max-w-sm text-sm text-[#0C1B48]/60">{body}</p> : null}
    </div>
  );
}

export function SectionHead({ title, sub, right }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h3 className="text-[1.45rem] font-light leading-tight tracking-[-0.02em]" style={{ fontFamily: SERIF }}>{title}</h3>
        {sub ? <p className="mt-1 text-sm text-[#0C1B48]/60">{sub}</p> : null}
      </div>
      {right}
    </div>
  );
}

export function Seg({ id, value, onChange, options, className = '' }) {
  return (
    <div role="tablist" className={`inline-flex max-w-full flex-wrap rounded-full bg-[#0C1B48]/5 p-1 ${className}`}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onChange(o.value)}
            className="relative rounded-full px-4 py-2 text-sm font-semibold transition-colors"
            style={{ color: on ? C.frost : 'rgba(12,27,72,0.7)' }}
          >
            {on ? <motion.span layoutId={`seg-${id}`} className="absolute inset-0 rounded-full" style={{ backgroundColor: C.navy }} transition={{ type: 'spring', stiffness: 400, damping: 32 }} /> : null}
            <span className="relative">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function Pretty({ value, depth = 0 }) {
  if (value == null || value === '') return null;
  if (typeof value !== 'object') return <p className="leading-relaxed">{String(value)}</p>;
  if (Array.isArray(value)) {
    return (
      <ul className="list-disc space-y-1 pl-5">
        {value.map((v, i) => (
          <li key={i}>{typeof v === 'object' ? <Pretty value={v} depth={depth + 1} /> : String(v)}</li>
        ))}
      </ul>
    );
  }
  return (
    <div className="space-y-2.5">
      {Object.entries(value)
        .filter(([, v]) => v != null && v !== '')
        .map(([k, v]) => (
          <div key={k}>
            <p className="text-[0.7rem] font-semibold uppercase tracking-wider text-[#0C1B48]/45">{humanize(k)}</p>
            <Pretty value={v} depth={depth + 1} />
          </div>
        ))}
    </div>
  );
}