/**
 * El tema de la app: crema (el principal) u oscuro. Queda guardado en el dispositivo.
 *
 * Los colores están en styles/tema.css. Al abrir, lo aplica public/tema.js.
 */
import { create } from 'zustand';

export type Tema = 'oscuro' | 'claro';

const CLAVE = 'dobleuno-tema';
const FONDO: Record<Tema, string> = { oscuro: '#151e22', claro: '#e4e2d5' };

interface EstadoDeTema {
  tema: Tema;
  elegir: (tema: Tema) => void;
}

export const useTema = create<EstadoDeTema>()((set) => ({
  tema: localStorage.getItem(CLAVE) === 'oscuro' ? 'oscuro' : 'claro',
  elegir: (tema) => {
    localStorage.setItem(CLAVE, tema);
    document.documentElement.dataset.tema = tema;
    // El color de la barra del sistema, en el celular.
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', FONDO[tema]);
    set({ tema });
  },
}));
