/**
 * Consultas al oráculo, reglas favoritas y preferencias, copiadas a un archivo.
 *
 * Viven en el almacenamiento del navegador, que se borra al desinstalar. Al
 * pasar la app a segundo plano se copian a `preferencias.json`, en la carpeta
 * de la app: así entran en el respaldo manual (Ajustes) y en la copia de
 * seguridad de Android, y al reinstalar se recuperan solas si el teléfono las
 * restauró. La clave de DeepSeek no se copia nunca.
 */
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';

import { escribir, leer } from './archivos.js';

export const ARCHIVO_DE_PREFERENCIAS = 'preferencias.json';

export const CLAVES = [
  'dobleuno-consultas',
  'dobleuno-reglas',
  'dobleuno-idioma',
  'dobleuno-tema',
  'dobleuno-ambientacion',
  'dobleuno-enlaces',
] as const;

export function leerPreferencias(): Record<string, string> {
  const r: Record<string, string> = {};
  for (const c of CLAVES) {
    const v = localStorage.getItem(c);
    if (v !== null) r[c] = v;
  }
  return r;
}

/** Pone en el navegador lo que trae el archivo. Sólo las claves conocidas. */
export function aplicarPreferencias(texto: string): boolean {
  let datos: unknown;
  try {
    datos = JSON.parse(texto);
  } catch {
    return false;
  }
  if (!datos || typeof datos !== 'object') return false;
  let alguna = false;
  for (const c of CLAVES) {
    const v = (datos as Record<string, unknown>)[c];
    if (typeof v === 'string') {
      localStorage.setItem(c, v);
      alguna = true;
    }
  }
  return alguna;
}

export async function copiarPreferencias(): Promise<void> {
  const p = leerPreferencias();
  if (Object.keys(p).length > 0) await escribir(ARCHIVO_DE_PREFERENCIAS, JSON.stringify(p));
}

/**
 * Al abrir la app: si el navegador está vacío (recién instalada) y hay copia,
 * la recupera y recarga para que la lean las pantallas. Después, copia al
 * pasar a segundo plano.
 */
export async function cuidarPreferencias(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  const vacio = CLAVES.every((c) => localStorage.getItem(c) === null);
  if (vacio) {
    const copia = await leer(ARCHIVO_DE_PREFERENCIAS);
    if (copia && aplicarPreferencias(copia)) {
      window.location.reload();
      return;
    }
  }
  void App.addListener('pause', () => void copiarPreferencias());
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') void copiarPreferencias();
  });
}
