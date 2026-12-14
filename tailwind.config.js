/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: { DEFAULT: '#0B1F3A', 700: '#12305A', 900: '#07142A' },
        emerald: { DEFAULT: '#0E7C5A', 600: '#0E7C5A', 700: '#0A6147', 100: '#D9F0E7' },
        gold: { DEFAULT: '#B8975A', 300: '#D9C08C' }
      },
      fontFamily: {
        display: ['Amiri', 'Cairo', 'serif'],
        sans: ['Cairo', 'Inter', 'system-ui', 'sans-serif']
      }
    }
  },
  plugins: []
}
