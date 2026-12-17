/**
 * Las consultas al oráculo, con sus respuestas.
 *
 * Quedan en el dispositivo, como las reglas favoritas: se vuelven a leer sin
 * señal y sin cuenta. La que está abierta se puede seguir.
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { MAX_TURNOS_PREVIOS, type Citation, type TurnoPrevio } from '@dobleuno/shared';

import type { AskResponse } from './ask-api.js';

export interface Turno {
  question: string;
  answer: string;
  citations: Citation[];
  chunksUsed: number;
  /** El modelo no pudo elegir reglas y se buscó sólo por palabras. */
  soloPalabras: boolean;
}

export interface Consulta {
  id: string;
  fecha: number;
  turnos: Turno[];
}

/** Con las citas enteras, cada una pesa unos KB: más no entran en el navegador. */
export const MAX_CONSULTAS = 40;

interface Consultas {
  /** De la más nueva a la más vieja. */
  consultas: Consulta[];
  /** La que se está viendo. null = una nueva. */
  abierta: string | null;
  agregar: (id: string | null, pregunta: string, respuesta: AskResponse) => void;
  abrir: (id: string | null) => void;
  borrar: (id: string) => void;
}

export function previasDe(consulta: Consulta | undefined): TurnoPrevio[] {
  return (consulta?.turnos ?? []).slice(-MAX_TURNOS_PREVIOS).map((t) => ({
    question: t.question,
    answer: t.answer,
    refs: t.citations.map((c) => c.ref).slice(0, 30),
  }));
}

export const useConsultas = create<Consultas>()(
  persist(
    (set) => ({
      consultas: [],
      abierta: null,
      agregar: (id, pregunta, r) =>
        set((s) => {
          const turno: Turno = {
            question: pregunta,
            answer: r.answer,
            citations: r.citations,
            chunksUsed: r.chunksUsed,
            soloPalabras:
              r.provider === 'deterministic' && !['seleccion', 'elegidas'].includes(r.fallback),
          };
          const previa = s.consultas.find((c) => c.id === id);
          const consulta: Consulta = {
            id: previa?.id ?? `${Date.now()}`,
            fecha: Date.now(),
            turnos: [...(previa?.turnos ?? []), turno],
          };
          return {
            consultas: [consulta, ...s.consultas.filter((c) => c.id !== consulta.id)].slice(0, MAX_CONSULTAS),
            // Si mientras tanto se abrió otra, la respuesta se guarda sin cambiarla.
            abierta: s.abierta === id ? consulta.id : s.abierta,
          };
        }),
      abrir: (abierta) => set({ abierta }),
      borrar: (id) =>
        set((s) => ({
          consultas: s.consultas.filter((c) => c.id !== id),
          abierta: s.abierta === id ? null : s.abierta,
        })),
    }),
    {
      name: 'dobleuno-consultas',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: ({ consultas, abierta }) => ({ consultas, abierta }),
    },
  ),
);
