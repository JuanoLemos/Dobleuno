import type { Config } from 'tailwindcss';

function escala(nombre: string, pasos: number[]): Record<string, string> {
  return Object.fromEntries(
    pasos.map((p) => [p, `rgb(var(--c-${nombre}-${p}) / <alpha-value>)`]),
  );
}

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Los valores están en styles/tema.css, uno por tema.
        forge: escala('forge', [0, 1, 2, 3, 4]),
        // Rojo: errores, borrar y el rival. No es color de acción.
        blood: escala('blood', [200, 300, 400, 500, 600, 700, 800]),
        bronze: escala('bronze', [200, 300, 400, 500, 600, 700]),
        parchment: escala('parchment', [50, 100, 200, 300, 400, 500]),
        // Sobre una foto o un fondo rojo, en los dos temas.
        claro: '#e4e2d5',
        // Aguada de costa: superficies secundarias y agua en los mapas.
        agua: 'rgb(var(--c-agua) / <alpha-value>)',
      },
      // Esquinas rectas, como las fichas; los botones, redondeados (`rounded-boton`).
      // `rounded-full` queda para los puntos.
      borderRadius: { DEFAULT: '0', lg: '0', xl: '0', '2xl': '0', '3xl': '0', boton: 'var(--radio-boton)' },
      fontFamily: {
        // Alegreya para lo que tiene nombre; Alegreya SC sólo para nombres de mapa.
        serif: ['Alegreya', 'Georgia', 'serif'],
        sc: ['"Alegreya SC"', 'Alegreya', 'serif'],
        sans: ['"Alegreya Sans"', 'system-ui', 'sans-serif'],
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
