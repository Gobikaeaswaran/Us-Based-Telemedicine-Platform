/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        alabaster: '#F7F5F0',
        parchment: '#EFECE4',
        obsidian: '#0D2422',
        forest: '#123330',
        eucalyptus: '#16695F',
        sage: '#DCEAE5',
        terracotta: '#C8553D',
        amberwarm: '#B7791F',
        hairline: '#E2DFD7',
        ink: '#141B1A',
        muted: '#5A6563',
      },
      fontFamily: {
        serif: ['"Instrument Serif"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        editorial: '0 24px 60px -24px rgba(13, 36, 34, 0.16)',
        card: '0 8px 30px -16px rgba(13, 36, 34, 0.10)',
        obsidian: '0 32px 70px -24px rgba(6, 19, 18, 0.55)',
      },
    },
  },
  plugins: [],
};