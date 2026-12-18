/**
 * Crónicas del modo local: lo mismo que routes/cronicas.ts del servidor. Las
 * fotos se guardan como archivos en el teléfono; el relato lo escribe DeepSeek
 * con la clave del usuario.
 */
import type { Cronica, CronicaFoto, TonoCronica } from '@dobleuno/shared';
import {
  buildCronicaContext,
  motivoSinContexto,
  nombresInventados,
  validarCronica,
} from '@dobleuno/shared/cronica-gen';
import { buildCronicaPrompt, CRONICA_PROMPT_VERSION, CRONICA_SYSTEM_PROMPT } from '@dobleuno/shared/prompts/cronica';
import type { Idioma } from '@dobleuno/shared/texto';

import { blobABase64, borrar, escribirBinario, urlDe } from './archivos.js';
import { Coleccion } from './coleccion.js';
import { llamarLLM, MODELO } from './deepseek.js';
import { ErrorLocal, NoEncontrado } from './errores.js';
import { USUARIO_LOCAL } from './modo.js';
import { batallas } from './propios.js';

type FilaCronica = Omit<Cronica, 'fotos' | 'autorNombre'>;

export interface FilaFoto {
  id: string;
  cronicaId: string;
  /** Nombre del archivo guardado: `fotos/<id>.<ext>`. */
  archivo: string;
  mime: string;
  bytes: number;
  ancho: number | null;
  alto: number | null;
  epigrafe: string | null;
  orden: number;
  createdAt: string;
}

export const cronicas = new Coleccion<FilaCronica>('cronicas');
export const fotos = new Coleccion<FilaFoto>('fotos');

const MAX_GENERACIONES = 5;
const COOLDOWN_MS = 30_000;
const MAX_FOTOS_POR_CRONICA = 12;
const MAX_BYTES_FOTO = 8 * 1024 * 1024;
const TIPOS: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
let ultimaGeneracion = 0;

const ahora = (): string => new Date().toISOString();

async function aFoto(f: FilaFoto): Promise<CronicaFoto> {
  const { archivo, ...resto } = f;
  return { ...resto, url: (await urlDe(archivo)) ?? '' };
}

async function fotosDe(cronicaId: string): Promise<FilaFoto[]> {
  return (await fotos.todas()).filter((f) => f.cronicaId === cronicaId).sort((a, b) => a.orden - b.orden);
}

async function conFotos(c: FilaCronica): Promise<Cronica> {
  return { ...c, autorNombre: USUARIO_LOCAL.name, fotos: await Promise.all((await fotosDe(c.id)).map(aFoto)) };
}

async function propia(id: string): Promise<FilaCronica> {
  const c = await cronicas.una(id);
  if (!c) throw new NoEncontrado('Cronica not found');
  return c;
}

export async function verCronicas() {
  const filas = (await cronicas.todas()).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 100);
  return { count: filas.length, cronicas: filas.map((c) => ({ ...c, autorNombre: USUARIO_LOCAL.name })) };
}

export async function verCronica(id: string) {
  return conFotos(await propia(id));
}

export async function cronicaDeBatalla(battleId: string) {
  const c = (await cronicas.todas()).find((x) => x.battleId === battleId);
  if (!c) throw new NoEncontrado('Cronica not found');
  return conFotos(c);
}

export async function crearCronica(cuerpo: { battleId?: string; titulo?: string }) {
  if (!cuerpo.battleId) throw new ErrorLocal(400, 'Bad request');
  const batalla = await batallas.una(cuerpo.battleId);
  if (!batalla) throw new NoEncontrado('Battle not found');
  if (batalla.status !== 'finished') throw new ErrorLocal(400, 'Battle not finished');
  const existente = (await cronicas.todas()).find((c) => c.battleId === batalla.id);
  if (existente) throw new ErrorLocal(409, 'Cronica already exists', { cronicaId: existente.id });
  const t = ahora();
  const fila = await cronicas.poner({
    id: crypto.randomUUID(),
    battleId: batalla.id,
    userId: USUARIO_LOCAL.id,
    titulo: cuerpo.titulo ?? batalla.name,
    texto: null,
    visibilidad: 'privada',
    tono: 'cronista',
    promptUsuario: null,
    promptVersion: null,
    modelo: null,
    anclas: [],
    warnings: [],
    generaciones: 0,
    generatedAt: null,
    createdAt: t,
    updatedAt: t,
  });
  return { status: 201, cuerpo: fila };
}

export async function cambiarCronica(id: string, cambios: Partial<Pick<Cronica, 'titulo' | 'visibilidad' | 'tono'>>) {
  const c = await propia(id);
  const { titulo, visibilidad, tono } = cambios;
  return cronicas.poner({
    ...c,
    ...(titulo !== undefined ? { titulo } : {}),
    ...(visibilidad !== undefined ? { visibilidad } : {}),
    ...(tono !== undefined ? { tono } : {}),
    updatedAt: ahora(),
  });
}

export async function borrarCronica(id: string) {
  await propia(id);
  for (const f of await fotosDe(id)) {
    await borrar(f.archivo);
    await fotos.sacar(f.id);
  }
  await cronicas.sacar(id);
}

/** Cuando se borra la batalla, como el ON DELETE CASCADE del servidor. */
export async function borrarCronicaDeBatalla(battleId: string) {
  const c = (await cronicas.todas()).find((x) => x.battleId === battleId);
  if (c) await borrarCronica(c.id);
}

export async function generarCronica(
  id: string,
  cuerpo: { tono?: TonoCronica; promptUsuario?: string | null; lang?: Idioma },
) {
  const desde = Date.now() - ultimaGeneracion;
  if (desde < COOLDOWN_MS) throw new ErrorLocal(429, 'Too many requests', { retryAfterMs: COOLDOWN_MS - desde });
  const c = await propia(id);
  if (c.generaciones >= MAX_GENERACIONES) {
    throw new ErrorLocal(429, 'Generation limit reached', { max: MAX_GENERACIONES });
  }
  const batalla = await batallas.una(c.battleId);
  if (!batalla) throw new NoEncontrado('Battle not found');
  const motivo = motivoSinContexto(batalla.data);
  if (motivo) {
    throw new ErrorLocal(422, 'Not enough context', {
      motivo,
      detalle:
        motivo === 'no-terminada'
          ? 'La batalla no está terminada.'
          : 'La batalla no tiene unidades ni eventos registrados.',
    });
  }
  const tono = cuerpo.tono ?? c.tono;
  const promptUsuario = cuerpo.promptUsuario ?? c.promptUsuario;
  ultimaGeneracion = Date.now();

  const ctx = buildCronicaContext(batalla.data, tono, promptUsuario, cuerpo.lang ?? 'es');
  let resultado = validarCronica(
    await llamarLLM({ system: CRONICA_SYSTEM_PROMPT, user: buildCronicaPrompt(ctx), temperature: 0.8, maxTokens: 3000 }),
    ctx,
  );
  const alucinaciones = nombresInventados(resultado.texto, ctx);
  if (alucinaciones.length > 2) {
    const reintento = await llamarLLM({
      system: CRONICA_SYSTEM_PROMPT,
      user: `${buildCronicaPrompt(ctx)}

---

IMPORTANTE: en un intento anterior mencionaste nombres que NO están en esta partida: ${alucinaciones.join(', ')}. Usá únicamente los nombres de unidad que aparecen en el bloque "Unidades".`,
      temperature: 0.6,
      maxTokens: 3000,
    });
    const segundo = validarCronica(reintento, ctx);
    if (segundo.warnings.length <= resultado.warnings.length) resultado = segundo;
  }
  const t = ahora();
  return cronicas.poner({
    ...c,
    texto: resultado.texto,
    anclas: resultado.anclas,
    warnings: resultado.warnings,
    modelo: MODELO,
    promptVersion: CRONICA_PROMPT_VERSION,
    promptUsuario,
    tono,
    generaciones: c.generaciones + 1,
    generatedAt: t,
    updatedAt: t,
  });
}

export async function subirFoto(cronicaId: string, archivo: Blob): Promise<CronicaFoto> {
  const c = await propia(cronicaId);
  const yaTiene = (await fotosDe(cronicaId)).length;
  if (yaTiene >= MAX_FOTOS_POR_CRONICA) throw new ErrorLocal(409, 'Too many photos', { max: MAX_FOTOS_POR_CRONICA });
  const ext = TIPOS[archivo.type];
  if (!ext) throw new ErrorLocal(400, 'Unsupported image type', { details: 'JPEG, PNG o WebP' });
  if (archivo.size > MAX_BYTES_FOTO) throw new ErrorLocal(413, 'File too large');
  const id = crypto.randomUUID();
  const nombre = `fotos/${id}.${ext}`;
  await escribirBinario(nombre, await blobABase64(archivo), archivo.type);
  const fila = await fotos.poner({
    id,
    cronicaId,
    archivo: nombre,
    mime: archivo.type,
    bytes: archivo.size,
    ancho: null,
    alto: null,
    epigrafe: null,
    orden: yaTiene,
    createdAt: ahora(),
  });
  await cronicas.poner({ ...c, updatedAt: ahora() });
  return aFoto(fila);
}

export async function borrarFoto(cronicaId: string, fotoId: string) {
  await propia(cronicaId);
  const f = await fotos.una(fotoId);
  if (!f || f.cronicaId !== cronicaId) throw new NoEncontrado('Foto not found');
  await fotos.sacar(fotoId);
  await borrar(f.archivo);
}
