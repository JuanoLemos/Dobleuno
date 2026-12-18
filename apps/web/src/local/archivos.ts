/**
 * Dónde se guardan los datos propios en el modo local.
 *
 * En el teléfono, archivos en la carpeta privada de la app: Android no la vacía
 * cuando falta espacio, cosa que sí puede hacer con el almacenamiento del
 * navegador. En la computadora (para probar), IndexedDB.
 *
 * Todo pasa por acá: es lo que lee y escribe el respaldo.
 */
import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import Dexie, { type Table } from 'dexie';

const CARPETA = 'dobleuno';
const enTelefono = (): boolean => Capacitor.isNativePlatform();

class BaseDePrueba extends Dexie {
  archivos!: Table<{ ruta: string; contenido: string }, string>;
  constructor() {
    super('DobleunoLocal');
    this.version(1).stores({ archivos: 'ruta' });
  }
}
let base: BaseDePrueba | null = null;
const prueba = (): BaseDePrueba => (base ??= new BaseDePrueba());

const ruta = (nombre: string): string => `${CARPETA}/${nombre}`;

/** El texto guardado, o null si no existe. */
export async function leer(nombre: string): Promise<string | null> {
  if (!enTelefono()) return (await prueba().archivos.get(nombre))?.contenido ?? null;
  try {
    const r = await Filesystem.readFile({ path: ruta(nombre), directory: Directory.Data, encoding: Encoding.UTF8 });
    return typeof r.data === 'string' ? r.data : await r.data.text();
  } catch {
    return null;
  }
}

/**
 * Escribe entero. En el teléfono va a un temporal y se renombra: si la app se
 * cierra a mitad de camino, queda la versión anterior y no un archivo cortado.
 */
export async function escribir(nombre: string, contenido: string): Promise<void> {
  if (!enTelefono()) {
    await prueba().archivos.put({ ruta: nombre, contenido });
    return;
  }
  const temporal = `${ruta(nombre)}.tmp`;
  await Filesystem.writeFile({
    path: temporal,
    data: contenido,
    directory: Directory.Data,
    encoding: Encoding.UTF8,
    recursive: true,
  });
  await Filesystem.rename({ from: temporal, to: ruta(nombre), directory: Directory.Data, toDirectory: Directory.Data });
}

export async function borrar(nombre: string): Promise<void> {
  if (!enTelefono()) {
    await prueba().archivos.delete(nombre);
    return;
  }
  await Filesystem.deleteFile({ path: ruta(nombre), directory: Directory.Data }).catch(() => undefined);
}

/** Los nombres guardados que empiezan con `prefijo` ('' = todos). */
export async function listar(prefijo = ''): Promise<string[]> {
  if (!enTelefono()) {
    return (await prueba().archivos.toCollection().primaryKeys()).filter((k) => k.startsWith(prefijo));
  }
  const nombres: string[] = [];
  const recorrer = async (sub: string): Promise<void> => {
    let entradas;
    try {
      entradas = (await Filesystem.readdir({ path: sub ? ruta(sub) : CARPETA, directory: Directory.Data })).files;
    } catch {
      return;
    }
    for (const e of entradas) {
      const nombre = sub ? `${sub}/${e.name}` : e.name;
      if (e.type === 'directory') await recorrer(nombre);
      else if (!nombre.endsWith('.tmp')) nombres.push(nombre);
    }
  };
  await recorrer('');
  return nombres.filter((n) => n.startsWith(prefijo));
}

/**
 * Archivos binarios (fotos), en base64. En el teléfono se guardan como archivo
 * de verdad; en la prueba, como data URL.
 */
export async function escribirBinario(nombre: string, base64: string, mime: string): Promise<void> {
  if (!enTelefono()) {
    await prueba().archivos.put({ ruta: nombre, contenido: `data:${mime};base64,${base64}` });
    return;
  }
  await Filesystem.writeFile({ path: ruta(nombre), data: base64, directory: Directory.Data, recursive: true });
}

/** El contenido en base64, o null si no existe. */
export async function leerBinario(nombre: string): Promise<string | null> {
  if (!enTelefono()) {
    const dataUrl = await leer(nombre);
    return dataUrl ? (dataUrl.split(',')[1] ?? null) : null;
  }
  try {
    const r = await Filesystem.readFile({ path: ruta(nombre), directory: Directory.Data });
    return typeof r.data === 'string' ? r.data : await blobABase64(r.data);
  } catch {
    return null;
  }
}

export async function blobABase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binario = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binario += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binario);
}

/** Una URL que el WebView puede mostrar, para las fotos guardadas como archivo. */
export async function urlDe(nombre: string): Promise<string | null> {
  if (!enTelefono()) return leer(nombre); // en la prueba, la foto se guarda como data URL
  const { uri } = await Filesystem.getUri({ path: ruta(nombre), directory: Directory.Data });
  return Capacitor.convertFileSrc(uri);
}
