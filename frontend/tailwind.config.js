/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"DM Sans"', '"Plus Jakarta Sans"', '"Noto Sans SC"', 'system-ui', 'sans-serif'],
      },
      colors: {
        clinical: {
          navy: '#0B4F6C',
          deep: '#083D54',
          teal: '#0F766E',
          canvas: '#F3F6F8',
          surface: '#F8FAFC',
          amber: '#D97706',
        },
        primary: {
          50: '#f0f9ff',
          100: '#e0f2fe',
          500: '#0ea5e9',
          600: '#0284c7',
          700: '#0369a1',
        }
      }
    },
  },
  plugins: [],
}
