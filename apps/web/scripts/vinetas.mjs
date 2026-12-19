/**
 * Viñetas de reglas: de la imagen de Nano Banana al WebP de un color que usa la app.
 *
 *   node apps/web/scripts/vinetas.mjs
 *
 * Lee doc/marca/inbox/vinetas/<slug>.(png|jpg|jpeg|webp) y escribe
 * apps/web/public/reglas/<slug>.webp: la tinta opaca y el papel transparente,
 * recortado al dibujo, cuadrado, 320 px (160 px de CSS a doble densidad).
 * La app lo pinta como máscara con el color del texto (src/lib/vinetas.ts).
 */
import { mkdirSync, readdirSync, statSync } from 'node:fs';
import { basename, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const raiz = fileURLToPath(new URL('../../../', import.meta.url));
const ENTRADA = join(raiz, 'doc/marca/inbox/vinetas');
const SALIDA = join(raiz, 'apps/web/public/reglas');
const LADO = 320;
/** Debajo de este gris es tinta plena; arriba de PAPEL, transparente. */
const TINTA = 70;
const PAPEL = 200;

mkdirSync(SALIDA, { recursive: true });
let total = 0;

for (const archivo of readdirSync(ENTRADA)) {
  if (!/\.(png|jpe?g|webp)$/i.test(archivo)) continue;
  const slug = basename(archivo, extname(archivo));

  // Gris, recortado al dibujo y llevado a un cuadrado con margen.
  const gris = await sharp(join(ENTRADA, archivo))
    .grayscale()
    .trim({ background: '#ffffff', threshold: 60 })
    .resize(LADO - 16, LADO - 16, { fit: 'contain', background: '#ffffff' })
    .extend({ top: 8, bottom: 8, left: 8, right: 8, background: '#ffffff' })
    .raw()
    .toBuffer();

  // Alfa = cuánta tinta hay: el papel desaparece, el trazo queda.
  const alfa = Buffer.alloc(gris.length);
  for (let i = 0; i < gris.length; i++) {
    const v = gris[i];
    alfa[i] = v <= TINTA ? 255 : v >= PAPEL ? 0 : Math.round((255 * (PAPEL - v)) / (PAPEL - TINTA));
  }

  const destino = join(SALIDA, `${slug}.webp`);
  await sharp({ create: { width: LADO, height: LADO, channels: 3, background: '#000000' } })
    .joinChannel(alfa, { raw: { width: LADO, height: LADO, channels: 1 } })
    .webp({ quality: 80, alphaQuality: 80, effort: 6 })
    .toFile(destino);
  const kb = statSync(destino).size / 1024;
  total += kb;
  console.log(`✓ ${slug}.webp  ${kb.toFixed(1)} KB`);
}

console.log(`Total: ${total.toFixed(1)} KB`);
