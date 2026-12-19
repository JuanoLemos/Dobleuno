/**
 * Respaldo de los datos propios del modo local en un solo archivo.
 *
 * Desinstalar la app borra su carpeta privada: listas, batallas, crónicas,
 * fotos, consultas al oráculo y reglas favoritas. Este archivo es lo único que sobrevive a eso, y a cambiar de teléfono.
 */
import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

import { escribir, escribirBinario, leer, leerBinario, listar } from './archivos.js';
import { VERSION_DE_DATOS } from './coleccion.js';
import { cronicas, fotos } from './cronicas.js';
import { batallas, listas } from './propios.js';
import { aplicarPreferencias, ARCHIVO_DE_PREFERENCIAS, copiarPreferencias } from './preferencias.js';

const MARCA = 'dobleuno-respaldo';
const MIMES: Record<string, string> = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

export interface Respaldo {
  formato: typeof MARCA;
  version: number;
  fecha: string;
  archivos: Record<string, string>;
  fotos: Record<string, { mime: string; base64: string }>;
}

export async function armarRespaldo(): Promise<Respaldo> {
  // Lo último del oráculo y los favoritos, aunque la app no haya pasado a segundo plano.
  await copiarPreferencias();
  const r: Respaldo = { formato: MARCA, version: VERSION_DE_DATOS, fecha: new Date().toISOString(), archivos: {}, fotos: {} };
  for (const nombre of await listar()) {
    if (nombre.startsWith('fotos/')) {
      const base64 = await leerBinario(nombre);
      const ext = nombre.split('.').pop() ?? '';
      if (base64) r.fotos[nombre] = { mime: MIMES[ext] ?? 'application/octet-stream', base64 };
    } else {
      const texto = await leer(nombre);
      if (texto !== null) r.archivos[nombre] = texto;
    }
  }
  return r;
}

/** Cuántas cosas trae, para avisar antes de pisar lo que hay. */
export function resumen(r: Respaldo): {
  listas: number;
  batallas: number;
  cronicas: number;
  fotos: number;
  consultas: number;
  favoritas: number;
} {
  const filas = (nombre: string): number => {
    const t = r.archivos[`${nombre}.json`];
    return t ? (JSON.parse(t) as { filas: unknown[] }).filas.length : 0;
  };
  const pref = (() => {
    try {
      return JSON.parse(r.archivos[ARCHIVO_DE_PREFERENCIAS] ?? '{}') as Record<string, string>;
    } catch {
      return {};
    }
  })();
  const contar = (clave: string, campo: string): number => {
    try {
      const v = (JSON.parse(pref[clave] ?? '{}') as { state?: Record<string, unknown[]> }).state?.[campo];
      return Array.isArray(v) ? v.length : 0;
    } catch {
      return 0;
    }
  };
  return {
    listas: filas('listas'),
    batallas: filas('batallas'),
    cronicas: filas('cronicas'),
    fotos: Object.keys(r.fotos).length,
    consultas: contar('dobleuno-consultas', 'consultas'),
    favoritas: contar('dobleuno-reglas', 'favoritas'),
  };
}

export function leerArchivoDeRespaldo(texto: string): Respaldo {
  const r = JSON.parse(texto) as Partial<Respaldo>;
  if (r.formato !== MARCA || typeof r.archivos !== 'object' || typeof r.fotos !== 'object') {
    throw new Error('El archivo no es un respaldo de dobleUno.');
  }
  if ((r.version ?? 0) > VERSION_DE_DATOS) {
    throw new Error('El respaldo es de una versión más nueva de la app. Actualizala primero.');
  }
  return r as Respaldo;
}

/** Reemplaza los datos propios por los del respaldo. Lo que no está en el respaldo queda. */
export async function restaurar(r: Respaldo): Promise<void> {
  for (const [nombre, f] of Object.entries(r.fotos)) await escribirBinario(nombre, f.base64, f.mime);
  for (const [nombre, texto] of Object.entries(r.archivos)) await escribir(nombre, texto);
  for (const c of [listas, batallas, cronicas, fotos]) c.olvidar();
  const pref = r.archivos[ARCHIVO_DE_PREFERENCIAS];
  // Las consultas y favoritos los leen las pantallas al arrancar: hay que recargar.
  if (pref && aplicarPreferencias(pref)) window.location.reload();
}

/** Lo guarda donde el usuario elija: en el teléfono, con el menú de compartir. */
export async function exportar(): Promise<string> {
  const r = await armarRespaldo();
  const nombre = `dobleuno-respaldo-${r.fecha.slice(0, 10)}.json`;
  const texto = JSON.stringify(r);
  if (Capacitor.isNativePlatform()) {
    const { uri } = await Filesystem.writeFile({
      path: nombre,
      data: texto,
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
    });
    await Share.share({ title: nombre, files: [uri], dialogTitle: 'Guardar respaldo' });
  } else {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([texto], { type: 'application/json' }));
    a.download = nombre;
    a.click();
    URL.revokeObjectURL(a.href);
  }
  return nombre;
}
