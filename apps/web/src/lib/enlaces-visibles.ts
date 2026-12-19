/** Si se marcan las palabras enlazadas del reglamento (el ojo de la barra). Queda en el dispositivo. */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

interface EstadoDeEnlaces {
  visibles: boolean;
  alternar: () => void;
}

export const useEnlacesVisibles = create<EstadoDeEnlaces>()(
  persist((set) => ({ visibles: false, alternar: () => set((s) => ({ visibles: !s.visibles })) }), {
    name: 'dobleuno-enlaces',
    storage: createJSONStorage(() => localStorage),
  }),
);
