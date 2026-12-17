/**
 * Reglas favoritas y reglas elegidas para preguntarle al oráculo.
 *
 * Quedan en el dispositivo: no piden cuenta y andan sin señal. Se guarda también
 * el nombre, para poder listarlas aunque la ficha no esté guardada.
 */
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { MAX_REGLAS_CONSULTA } from '@dobleuno/shared';

export interface ReglaGuardada {
  slug: string;
  name: string;
  nameEs: string | null;
}

interface ReglasGuardadas {
  favoritas: ReglaGuardada[];
  consulta: ReglaGuardada[];
  alternarFavorita: (r: ReglaGuardada) => void;
  alternarConsulta: (r: ReglaGuardada) => void;
  vaciarConsulta: () => void;
}

function alternar(lista: ReglaGuardada[], { slug, name, nameEs }: ReglaGuardada): ReglaGuardada[] {
  return lista.some((x) => x.slug === slug)
    ? lista.filter((x) => x.slug !== slug)
    : [...lista, { slug, name, nameEs }];
}

/** Lo guardado puede ser de otra versión o estar tocado a mano. */
function soloValidas(x: unknown): ReglaGuardada[] {
  if (!Array.isArray(x)) return [];
  return (x as Array<Partial<ReglaGuardada> | null>).flatMap((r) =>
    typeof r?.slug === 'string' && typeof r.name === 'string'
      ? [{ slug: r.slug, name: r.name, nameEs: typeof r.nameEs === 'string' ? r.nameEs : null }]
      : [],
  );
}

export const useReglasGuardadas = create<ReglasGuardadas>()(
  persist(
    (set) => ({
      favoritas: [],
      consulta: [],
      alternarFavorita: (r) => set((s) => ({ favoritas: alternar(s.favoritas, r) })),
      alternarConsulta: (r) =>
        set((s) => {
          const consulta = alternar(s.consulta, r);
          return consulta.length > MAX_REGLAS_CONSULTA ? s : { consulta };
        }),
      vaciarConsulta: () => set({ consulta: [] }),
    }),
    {
      name: 'dobleuno-reglas',
      storage: createJSONStorage(() => localStorage),
      partialize: ({ favoritas, consulta }) => ({ favoritas, consulta }),
      merge: (guardado, actual) => {
        const g = guardado as Partial<ReglasGuardadas> | undefined;
        return {
          ...actual,
          favoritas: soloValidas(g?.favoritas),
          consulta: soloValidas(g?.consulta).slice(0, MAX_REGLAS_CONSULTA),
        };
      },
    },
  ),
);
