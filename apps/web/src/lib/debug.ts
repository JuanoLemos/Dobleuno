/**
 * Modo debug: guarda lo que anuncia el oráculo (src/local/registro.ts) y los
 * errores de la app, para mirarlos en /debug, en la PC o en el teléfono.
 *
 * Apagado no guarda nada. Prendido, guarda los últimos MAX_EVENTOS en el
 * almacenamiento del navegador, así sobreviven a cerrar la app y se pueden
 * copiar para compartir.
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { escuchar, type Evento } from '../local/registro.js';

const MAX_EVENTOS = 400;

interface DebugState {
  activo: boolean;
  /** La respuesta del oráculo razona antes de contestar. Más lento: ver doc/qa/historial-oraculo.md. */
  razonar: boolean;
  eventos: Evento[];
  setActivo: (activo: boolean) => void;
  setRazonar: (razonar: boolean) => void;
  agregar: (e: Evento) => void;
  limpiar: () => void;
}

export const useDebug = create<DebugState>()(
  persist(
    (set) => ({
      activo: false,
      razonar: false,
      eventos: [],
      setActivo: (activo) => set({ activo }),
      setRazonar: (razonar) => set({ razonar }),
      agregar: (e) => set((s) => ({ eventos: [...s.eventos, e].slice(-MAX_EVENTOS) })),
      limpiar: () => set({ eventos: [] }),
    }),
    { name: 'dobleuno-debug', storage: createJSONStorage(() => localStorage) },
  ),
);

escuchar((e) => {
  if (useDebug.getState().activo) useDebug.getState().agregar(e);
});

if (typeof window !== 'undefined') {
  const anotarError = (texto: string): void => {
    if (!useDebug.getState().activo) return;
    useDebug.getState().agregar({ consulta: 'app', etapa: 'error', t: Date.now(), texto });
  };
  window.addEventListener('error', (e) => anotarError(`${e.message} (${e.filename}:${e.lineno})`));
  window.addEventListener('unhandledrejection', (e) =>
    anotarError(`Promesa rechazada: ${e.reason instanceof Error ? e.reason.message : String(e.reason)}`),
  );
}

export interface Consulta {
  id: string;
  pregunta: string;
  inicio: number;
  /** Duración total; undefined si no terminó (se cerró la app, o sigue en curso). */
  ms?: number;
  eventos: Evento[];
  error: boolean;
}

/** Los eventos agrupados por consulta, de la más nueva a la más vieja. */
export function agrupar(eventos: Evento[]): Consulta[] {
  const porId = new Map<string, Consulta>();
  for (const e of eventos) {
    let c = porId.get(e.consulta);
    if (!c) {
      c = { id: e.consulta, pregunta: e.consulta === 'app' ? 'Errores de la app' : '', inicio: e.t, eventos: [], error: false };
      porId.set(e.consulta, c);
    }
    if (e.etapa === 'consulta') c.pregunta = e.texto ?? '';
    if (e.etapa === 'fin') c.ms = e.ms;
    if (e.etapa === 'error') c.error = true;
    c.eventos.push(e);
  }
  return [...porId.values()].sort((a, b) => b.inicio - a.inicio);
}

/** El registro en texto plano, para copiar y pegar en un chat o un issue. */
export function comoTexto(eventos: Evento[]): string {
  const dispositivo = typeof navigator === 'undefined' ? '' : navigator.userAgent;
  const lineas = [`dobleUno · registro de debug · ${new Date().toISOString()}`, dispositivo, ''];
  for (const c of agrupar(eventos).reverse()) {
    lineas.push(`## ${c.pregunta || c.id} · ${c.ms !== undefined ? `${(c.ms / 1000).toFixed(1)} s` : 'sin terminar'}`);
    for (const e of c.eventos) {
      const ms = e.ms !== undefined ? ` ${e.ms} ms` : '';
      const datos = e.datos ? ` ${JSON.stringify(e.datos)}` : '';
      lineas.push(`  +${e.t - c.inicio} ms ${e.etapa}${ms}${e.texto ? ` · ${e.texto}` : ''}${datos}`);
    }
    lineas.push('');
  }
  return lineas.join('\n');
}
