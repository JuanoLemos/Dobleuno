/**
 * Genera los íconos de la PWA y del APK desde el sigilo (`public/sigil.svg`).
 *
 * PWA, en `public/icons/`:
 *   - icon-192.png, icon-512.png, apple-touch-icon.png (180)
 *   - icon-maskable.png (512, sigilo en el 70 % central)
 *
 * Android, en `android/app/src/main/res/mipmap-*`:
 *   - ic_launcher.png y ic_launcher_round.png (48 dp)
 *   - ic_launcher_foreground.png (108 dp; el sigilo ocupa los 66 dp seguros)
 *   y el color de fondo del ícono adaptable en `values/ic_launcher_background.xml`.
 *   - splash.png de cada carpeta drawable: la pantalla de arranque, el sigilo centrado (30 % del lado corto)
 *     y sin los dos puntos: los pone la animación de index.html (src/lib/arranque.ts).
 *
 * El ícono va sobre tinta nocturna, para que se distinga entre los otros del teléfono;
 * la pantalla de arranque va sobre papel, porque el tema claro es el principal
 * (doc/marca/brief.md).
 *
 * Uso: npm run icons:generate -w apps/web
 */

import sharp from 'sharp';
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = dirname(__dirname);
const SIGIL = join(ROOT, 'public', 'sigil.svg');
const OUT_DIR = join(ROOT, 'public', 'icons');
const RES = join(ROOT, 'android', 'app', 'src', 'main', 'res');

const FONDO_HEX = '#151E22';
const FONDO = { r: 0x15, g: 0x1e, b: 0x22, alpha: 1 };
const PAPEL = { r: 0xe4, g: 0xe2, b: 0xd5, alpha: 1 };
const TRANSPARENTE = { r: 0, g: 0, b: 0, alpha: 0 };

/** Densidades de Android: factor sobre 1 dp. */
const DENSIDADES = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };

/** El sigilo a `lado` px, centrado en un lienzo de `lienzo` px. */
async function sigiloEn(svg, lienzo, lado, fondo, redondo = false) {
  const sigilo = await sharp(svg, { density: 384 }).resize(lado, lado).png().toBuffer();
  const capas = [{ input: sigilo, gravity: 'center' }];
  if (redondo) {
    const r = lienzo / 2;
    capas.push({
      input: Buffer.from(`<svg width="${lienzo}" height="${lienzo}"><circle cx="${r}" cy="${r}" r="${r}"/></svg>`),
      blend: 'dest-in',
    });
  }
  return sharp({ create: { width: lienzo, height: lienzo, channels: 4, background: fondo } })
    .composite(capas)
    .png();
}

async function main() {
  if (!existsSync(OUT_DIR)) mkdirSync(OUT_DIR, { recursive: true });
  const svg = readFileSync(SIGIL);

  // PWA: el sigilo ocupa el 84 % del cuadrado.
  for (const [nombre, lado] of [
    ['icon-192.png', 192],
    ['icon-512.png', 512],
    ['apple-touch-icon.png', 180],
  ]) {
    await (await sigiloEn(svg, lado, Math.round(lado * 0.84), FONDO)).toFile(join(OUT_DIR, nombre));
    console.log(`✓ ${nombre}`);
  }
  await (await sigiloEn(svg, 512, Math.round(512 * 0.7), FONDO)).toFile(join(OUT_DIR, 'icon-maskable.png'));
  console.log('✓ icon-maskable.png');

  // Android.
  if (!existsSync(RES)) {
    console.log('· sin proyecto Android, se saltean los mipmap');
    return;
  }
  for (const [densidad, f] of Object.entries(DENSIDADES)) {
    const dir = join(RES, `mipmap-${densidad}`);
    const icono = Math.round(48 * f);
    const frente = Math.round(108 * f);
    await (await sigiloEn(svg, icono, Math.round(icono * 0.84), FONDO)).toFile(join(dir, 'ic_launcher.png'));
    await (await sigiloEn(svg, icono, Math.round(icono * 0.84), FONDO, true)).toFile(join(dir, 'ic_launcher_round.png'));
    await (await sigiloEn(svg, frente, Math.round(66 * f), TRANSPARENTE)).toFile(join(dir, 'ic_launcher_foreground.png'));
    console.log(`✓ mipmap-${densidad}`);
  }
  writeFileSync(
    join(RES, 'values', 'ic_launcher_background.xml'),
    `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">${FONDO_HEX}</color>\n</resources>\n`,
  );
  console.log(`✓ ic_launcher_background ${FONDO_HEX}`);

  // El sello sin los puntos carmín: en la pantalla nativa todavía no cayeron.
  const sinPuntos = Buffer.from(svg.toString().replace(/<circle[^>]*fill="#9B2335"[^>]*\/>/g, ''));
  for (const carpeta of readdirSync(RES).filter((d) => d.startsWith('drawable'))) {
    const archivo = join(RES, carpeta, 'splash.png');
    if (!existsSync(archivo)) continue;
    const { width, height } = await sharp(archivo).metadata();
    const sigilo = await sharp(sinPuntos, { density: 384 })
      .resize(Math.round(Math.min(width, height) * 0.3))
      .png()
      .toBuffer();
    const salida = await sharp({ create: { width, height, channels: 4, background: PAPEL } })
      .composite([{ input: sigilo, gravity: 'center' }])
      .png()
      .toBuffer();
    writeFileSync(archivo, salida);
    console.log(`✓ ${carpeta}/splash.png (${width}x${height})`);
  }
}

main().catch((err) => {
  console.error('Error generando iconos:', err);
  process.exit(1);
});
