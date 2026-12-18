import legacy from './tailwind.legacy.config.js';

const base = legacy && typeof legacy === 'object' ? legacy : {};
const legacyTheme = base.theme || {};
const legacyExtend = legacyTheme.extend || {};

/** @type {import('tailwindcss').Config} */
export default {
  ...base,
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    ...legacyTheme,
    extend: {
      ...legacyExtend,
      colors: {
        ...(legacyExtend.colors || {}),
        white: '#ffffff',
        black: '#000000',
        transparent: 'transparent',
        current: 'currentColor',
        // New palette: Navy, Glacier Blue, Lemon (plus coral, reserved for emergencies)
        navy: { DEFAULT: '#0C1B48', 950: '#060D2A', 900: '#0C1B48', 800: '#13286A', 700: '#1B3A86', 600: '#234A9F', 500: '#2C5BB8' },
        glacier: { DEFAULT: '#62A7EA', 200: '#D3E7FA', 300: '#A9CDF4', 400: '#62A7EA', 500: '#4D93DB', 600: '#3A7CC4' },
        lemon: { DEFAULT: '#F2EA1E', 300: '#F7F17A', 400: '#F5EE4A', 500: '#F2EA1E', 600: '#D9D012' },
        azure: { DEFAULT: '#1E4FA8', 400: '#2F6FC4', 500: '#1E4FA8', 600: '#173F86' },
        frost: { DEFAULT: '#EEF4FC', 50: '#F7FAFE', 100: '#EEF4FC', 200: '#DCE8F7', 300: '#C3D6EE' },
        coral: { DEFAULT: '#FF5E4D', 400: '#FF7A6B', 500: '#FF5E4D', 600: '#E5432F' },
      },
      fontFamily: {
        ...(legacyExtend.fontFamily || {}),
        display: ['"Fraunces Variable"', 'Fraunces', 'Georgia', '"Times New Roman"', 'serif'],
        body: ['"Instrument Sans Variable"', '"Instrument Sans"', 'ui-sans-serif', 'system-ui', '-apple-system', '"Segoe UI"', 'sans-serif'],
      },
      transitionTimingFunction: {
        ...(legacyExtend.transitionTimingFunction || {}),
        expo: 'cubic-bezier(0.16, 1, 0.3, 1)',
        inout: 'cubic-bezier(0.76, 0, 0.24, 1)',
      },
      boxShadow: {
        ...(legacyExtend.boxShadow || {}),
        glow: '0 0 60px -10px rgba(98,167,234,0.5)',
        amber: '0 14px 60px -12px rgba(242,234,30,0.45)',
      },
      keyframes: {
        ...(legacyExtend.keyframes || {}),
        'marquee-x': { from: { transform: 'translate3d(0,0,0)' }, to: { transform: 'translate3d(-50%,0,0)' } },
        'drift-a': { '0%,100%': { transform: 'translate3d(0,0,0) scale(1)' }, '50%': { transform: 'translate3d(7%,9%,0) scale(1.14)' } },
        'drift-b': { '0%,100%': { transform: 'translate3d(0,0,0) scale(1.05)' }, '50%': { transform: 'translate3d(-9%,-6%,0) scale(0.92)' } },
        'drift-c': { '0%,100%': { transform: 'translate3d(0,0,0) scale(1)' }, '50%': { transform: 'translate3d(-6%,8%,0) scale(1.2)' } },
        'beam-sway': { '0%,100%': { transform: 'rotate(-5deg)' }, '50%': { transform: 'rotate(6deg)' } },
        'ecg-run': { from: { strokeDashoffset: '90' }, to: { strokeDashoffset: '-1000' } },
        'tile-wave': { '0%,100%': { opacity: '0' }, '50%': { opacity: '0.7' } },
        'pulse-ring': { '0%': { transform: 'scale(0.6)', opacity: '0.7' }, '100%': { transform: 'scale(2.6)', opacity: '0' } },
        'caret-blink': { '0%,49%': { opacity: '1' }, '50%,100%': { opacity: '0' } },
      },
      animation: {
        ...(legacyExtend.animation || {}),
        marquee: 'marquee-x 42s linear infinite',
        'marquee-rev': 'marquee-x 48s linear infinite reverse',
        'drift-a': 'drift-a 22s ease-in-out infinite',
        'drift-b': 'drift-b 28s ease-in-out infinite',
        'drift-c': 'drift-c 34s ease-in-out infinite',
        beam: 'beam-sway 14s ease-in-out infinite',
        'ecg-run': 'ecg-run 5.5s linear infinite',
        'tile-wave': 'tile-wave 7s ease-in-out infinite',
        'pulse-ring': 'pulse-ring 2.6s ease-out infinite',
        caret: 'caret-blink 1s steps(1) infinite',
      },
    },
  },
};