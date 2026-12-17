import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // La paleta del Codex (styles/codex.css): tinta, pergamino y oro viejo.
        forge: {
          0: '#100c08',
          1: '#1a1410',
          2: '#241c16',
          3: '#3a3027',
          4: '#4d4034',
        },
        // Rojo: errores, borrar y el rival. No es color de acción.
        blood: {
          200: '#eda092',
          300: '#e88a79',
          400: '#e0735f',
          500: '#a01919',
          600: '#7e1313',
          700: '#5e0e0e',
          800: '#3e0808',
        },
        bronze: {
          200: '#c4a76c',
          300: '#b39759',
          400: '#a08550',
          500: '#8a7142',
          600: '#735e37',
          700: '#5c4b2c',
        },
        parchment: {
          50: '#e6dcc8',
          100: '#ddd2bc',
          200: '#cbbfa9',
          300: '#a99e8c',
          400: '#8f8577',
          500: '#8f8577',
        },
      },
      // Esquinas rectas, como las fichas. `rounded-full` queda para los puntos.
      borderRadius: { DEFAULT: '0', lg: '0', xl: '0', '2xl': '0', '3xl': '0' },
      fontFamily: {
        serif: ['"DM Serif Display"', 'serif'],
        sans: ['Outfit', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      boxShadow: {
        soft: '0 2px 8px rgba(0,0,0,0.4)',
        lifted: '0 8px 24px -4px rgba(0,0,0,0.5)',
      },
      keyframes: {
        'fade-in': {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        'slide-up': {
          from: { transform: 'translateY(8px)', opacity: '0' },
          to: { transform: 'translateY(0)', opacity: '1' },
        },
      },
      animation: {
        'fade-in': 'fade-in 200ms ease-out',
        'slide-up': 'slide-up 250ms ease-out',
      },
    },
  },
  plugins: [],
};

export default config;
