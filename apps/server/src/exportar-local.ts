/**
 * Arma el paquete del reglamento para el modo local (el .apk).
 *
 * Lee las tablas tal como las dejó el seed, así el teléfono ve exactamente lo
 * mismo que el servidor, y escribe `apps/web/public/datos/reglamento.json`.
 * También copia las figuras. Todo eso es contenido de Games Workshop: la
 * carpeta está en .gitignore y no se sube nunca.
 *
 *   npm run exportar:local -w @dobleuno/server
 */
import 'dotenv/config';
import { cp, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { asc } from 'drizzle-orm';

import { db, pool } from './db/client.js';
import { armyLists, kbChunks, magicItems, rulings, specialRules, units } from './db/schema/kb.js';
import { figurasDir } from './lib/uploads.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DESTINO = path.resolve(__dirname, '../../web/public/datos');

/** Lo que sólo sirve en el servidor: fechas de carga y el vector de prueba. */
function sinFechas<T extends Record<string, unknown>>(fila: T): Omit<T, 'createdAt' | 'updatedAt' | 'lastVerified'> {
  const { createdAt: _, updatedAt: __, lastVerified: ___, ...resto } = fila;
  return resto;
}

async function main(): Promise<void> {
  const [u, r, i, a, l, c] = await Promise.all([
    db.select().from(units).orderBy(asc(units.id)),
    db.select().from(specialRules).orderBy(asc(specialRules.id)),
    db.select().from(magicItems).orderBy(asc(magicItems.id)),
    db.select().from(rulings).orderBy(asc(rulings.id)),
    db.select().from(armyLists).orderBy(asc(armyLists.army)),
    db
      .select({
        id: kbChunks.id,
        source: kbChunks.source,
        ref: kbChunks.ref,
        title: kbChunks.title,
        titleEs: kbChunks.titleEs,
        text: kbChunks.text,
        textEn: kbChunks.textEn,
        faction: kbChunks.faction,
      })
      .from(kbChunks)
      .orderBy(asc(kbChunks.id)),
  ]);
  const paquete = {
    version: 1,
    generado: new Date().toISOString(),
    units: u.map(sinFechas),
    specialRules: r.map(sinFechas),
    magicItems: i.map(sinFechas),
    rulings: a.map(sinFechas),
    armyLists: l.map((x) => ({ army: x.army, slug: x.slug, name: x.name, data: x.data })),
    chunks: c,
  };
  await mkdir(DESTINO, { recursive: true });
  const json = JSON.stringify(paquete);
  await writeFile(path.join(DESTINO, 'reglamento.json'), json);
  await cp(figurasDir(), path.join(DESTINO, 'figuras'), { recursive: true });
  console.log(
    `reglamento.json: ${(json.length / 1e6).toFixed(1)} MB · ${u.length} unidades, ${r.length} reglas, ` +
      `${i.length} objetos, ${a.length} aclaraciones, ${l.length} ejércitos, ${c.length} fragmentos`,
  );
}

main()
  .catch((err: unknown) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => void pool.end());
