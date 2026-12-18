/**
 * La ambientación del reglamento (el texto de color, en cursiva) se puede
 * ocultar para leer sólo las reglas. Queda guardado en el dispositivo; lo
 * aplica el CSS con `html[data-ambientacion="oculta"]`.
 */
import { create } from 'zustand';

const CLAVE = 'dobleuno-ambientacion';

function aplicar(visible: boolean): void {
  if (typeof document !== 'undefined') document.documentElement.dataset.ambientacion = visible ? 'visible' : 'oculta';
}

const inicial = typeof localStorage === 'undefined' || localStorage.getItem(CLAVE) !== 'oculta';
aplicar(inicial);

interface EstadoDeAmbientacion {
  visible: boolean;
  alternar: () => void;
}

export const useAmbientacion = create<EstadoDeAmbientacion>()((set, get) => ({
  visible: inicial,
  alternar: () => {
    const visible = !get().visible;
    localStorage.setItem(CLAVE, visible ? 'visible' : 'oculta');
    aplicar(visible);
    set({ visible });
  },
}));
