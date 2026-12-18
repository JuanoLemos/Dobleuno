/**
 * Compara el modo local con el servidor: hace los mismos pedidos del Codex a
 * los dos y muestra lo que difiere. Necesita el servidor andando (:3000) y el
 * paquete exportado (`npm run exportar:local -w @dobleuno/server`).
 *
 *   npx tsx scripts/comparar-local.ts
 */
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';

import { pedirLocal } from '../src/local/rutas.js';
import { usarReglamento, type Paquete } from '../src/local/reglamento.js';

const SERVIDOR = process.env.SERVIDOR ?? 'http://localhost:3000';
usarReglamento(JSON.parse(readFileSync('public/datos/reglamento.json', 'utf8')) as Paquete);

const paquete = JSON.parse(readFileSync('public/datos/reglamento.json', 'utf8')) as Paquete;
const algunas = <T>(xs: T[], n: number): T[] => xs.filter((_, i) => i % Math.ceil(xs.length / n) === 0);

const PEDIDOS: string[] = [
  '/api/rules/sections',
  '/api/items/types',
  '/api/units/facets',
  '/api/armies',
  '/api/kb/stats',
  '/api/rules?limit=100',
  '/api/rules?limit=100&page=7',
  '/api/items?limit=100&page=3',
  '/api/units?limit=100&page=2',
  '/api/rulings?limit=100',
  '/api/rulings?kind=errata&limit=100',
  '/api/rulings?q=carga%20flanco',
];
for (const q of ['golpe letal', 'killing blow', 'Furia', 'great weapon', 'mágico', 'dragon', 'orden cerrado', 'caballeros', 'arma', 'x']) {
  for (const lang of ['es', 'en']) {
    PEDIDOS.push(`/api/rules?q=${encodeURIComponent(q)}&lang=${lang}`);
    PEDIDOS.push(`/api/items?q=${encodeURIComponent(q)}&lang=${lang}`);
    PEDIDOS.push(`/api/units?q=${encodeURIComponent(q)}&lang=${lang}`);
  }
}
PEDIDOS.push('/api/units?army=empire-of-man', '/api/units?association=empire-of-man&category=Infantry', '/api/items?family=empire-of-man-magic-items-type');
for (const r of algunas(paquete.specialRules, 60)) PEDIDOS.push(`/api/rules/${r.slug}`);
for (const r of algunas(paquete.magicItems, 25)) PEDIDOS.push(`/api/items/${r.slug}`);
for (const u of algunas(paquete.units, 40)) PEDIDOS.push(`/api/units/${u.id}`);
for (const e of paquete.armyLists) PEDIDOS.push(`/api/armies/${e.army}`);
for (const c of [...new Set(paquete.specialRules.map((r) => r.ruleType))]) PEDIDOS.push(`/api/book/${c}`);
PEDIDOS.push('/api/rules/no-existe', '/api/units/no-existe');

const FUERA = new Set(['searchText', 'createdAt', 'updatedAt', 'lastVerified']);
function limpiar(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(limpiar);
  if (v && typeof v === 'object') {
    return Object.fromEntries(
      Object.entries(v as Record<string, unknown>)
        .filter(([k]) => !FUERA.has(k))
        .map(([k, x]) => [k, limpiar(x)]),
    );
  }
  return v;
}

/** Dónde difieren, en una línea. */
function diferencia(a: unknown, b: unknown, ruta = ''): string {
  if (isDeepStrictEqual(a, b)) return '';
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return `${ruta}: largo ${a.length} vs ${b.length}`;
    for (let i = 0; i < a.length; i++) {
      const d = diferencia(a[i], b[i], `${ruta}[${i}]`);
      if (d) return d;
    }
  }
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    const ks = new Set([...Object.keys(a), ...Object.keys(b)]);
    for (const k of ks) {
      const d = diferencia((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], `${ruta}.${k}`);
      if (d) return d;
    }
  }
  return `${ruta}: ${JSON.stringify(a)?.slice(0, 120)} vs ${JSON.stringify(b)?.slice(0, 120)}`;
}

let iguales = 0;
const distintos: string[] = [];
for (const p of PEDIDOS) {
  const r = await fetch(SERVIDOR + p);
  const servidor = r.ok ? limpiar(await r.json()) : `HTTP ${r.status}`;
  let local: unknown;
  try {
    local = limpiar(await pedirLocal(p));
  } catch (err) {
    local = `HTTP ${(err as { status?: number }).status}`;
  }
  // El armador ordena unidades y objetos por nombre: el orden de llegada no importa.
  if (p.startsWith('/api/armies/')) {
    for (const x of [servidor, local] as Array<{ units?: Array<{ id: string }>; items?: Array<{ slug: string }> }>) {
      if (typeof x !== 'object') continue;
      x.units?.sort((a, b) => a.id.localeCompare(b.id));
      x.items?.sort((a, b) => a.slug.localeCompare(b.slug));
    }
  }
  const d = diferencia(servidor, local);
  if (d) distintos.push(`${p}\n    ${d}`);
  else iguales++;
}
console.log(`${iguales} de ${PEDIDOS.length} pedidos dan igual.`);
for (const d of distintos) console.log(`✗ ${d}`);
process.exitCode = distintos.length ? 1 : 0;
