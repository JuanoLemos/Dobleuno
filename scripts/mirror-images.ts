/**
 * Baja las figuras del reglamento a data/images/, para leerlas en esta máquina.
 *
 * Son material de Games Workshop: data/images/ está fuera de git, igual que el
 * resto del corpus. La lista sale de data/processed/rules.json.
 *
 * Mismas reglas que mirror-tow.ts: respeta el robots.txt de cada servidor, espera
 * entre pedidos y saltea lo que ya está en disco.
 *
 * Uso: npm run mirror:images  (o tsx scripts/mirror-images.ts --rate-limit=2000)
 */
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as sleep } from 'node:timers/promises';

import { parseRobotsTxt, type RobotsRule } from './mirror-tow.js';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const REGLAS = join(RAIZ, 'data', 'processed', 'rules.json');
const DESTINO = join(RAIZ, 'data', 'images');
const AGENTE = process.env.MIRROR_UA ?? 'local-mirror/1.0';
const PAUSA = Number(
  process.argv.find((a) => a.startsWith('--rate-limit='))?.split('=')[1] ?? 2000,
);

interface Figura {
  archivo: string;
  url: string;
}

const permisos = new Map<string, RobotsRule>();

async function robotsDe(origen: string): Promise<RobotsRule> {
  let reglas = permisos.get(origen);
  if (!reglas) {
    const res = await fetch(`${origen}/robots.txt`, { headers: { 'User-Agent': AGENTE } });
    // Sin robots.txt (404) no hay restricciones. Cualquier otro error frena.
    if (!res.ok && res.status !== 404) throw new Error(`robots.txt: HTTP ${res.status}`);
    reglas = res.ok ? parseRobotsTxt(await res.text(), AGENTE) : { isAllowed: () => true };
    permisos.set(origen, reglas);
    await sleep(PAUSA);
  }
  return reglas;
}

async function bajar(f: Figura): Promise<void> {
  if (!(await robotsDe(new URL(f.url).origin)).isAllowed(f.url)) {
    throw new Error('bloqueada por robots.txt');
  }
  const res = await fetch(f.url, { headers: { 'User-Agent': AGENTE } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  if (!res.headers.get('content-type')?.startsWith('image/')) throw new Error('no es una imagen');
  // Con otro nombre hasta terminar: un corte no deja una figura por la mitad.
  const parcial = join(DESTINO, `${f.archivo}.parcial`);
  writeFileSync(parcial, Buffer.from(await res.arrayBuffer()));
  renameSync(parcial, join(DESTINO, f.archivo));
}

const reglas = JSON.parse(readFileSync(REGLAS, 'utf-8')) as Array<{ figures?: Figura[] }>;
const figuras = new Map(reglas.flatMap((r) => r.figures ?? []).map((f) => [f.archivo, f]));
const faltan = [...figuras.values()].filter((f) => !existsSync(join(DESTINO, f.archivo)));
console.log(`[figuras] ${figuras.size} en el reglamento, ${faltan.length} por bajar.`);

mkdirSync(DESTINO, { recursive: true });
let fallas = 0;
for (const f of faltan) {
  try {
    await bajar(f);
  } catch (err) {
    fallas++;
    console.error(`[figuras] ${f.archivo}: ${(err as Error).message}`);
  }
  await sleep(PAUSA);
}
console.log(`[figuras] Listo: ${faltan.length - fallas} bajadas, ${fallas} con error.`);
if (fallas > 0) process.exitCode = 1;
