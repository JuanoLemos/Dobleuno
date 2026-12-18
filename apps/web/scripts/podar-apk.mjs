/**
 * Saca del build del .apk lo que la app no usa: arte del brand kit que ninguna
 * pantalla muestra (unos 17 MB) y el manifiesto de la PWA.
 * Corre después de `vite build --mode apk`, antes de `cap sync`.
 */
import { readdirSync, readFileSync, rmSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const dist = new URL('../dist/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const codigo = readdirSync(join(dist, 'assets'))
  .filter((f) => f.endsWith('.js') || f.endsWith('.css'))
  .map((f) => readFileSync(join(dist, 'assets', f), 'utf8'))
  .join('\n');

let sacados = 0;
const brand = join(dist, 'brand');
if (existsSync(brand)) {
  for (const archivo of readdirSync(brand)) {
    if (!codigo.includes(`brand/${archivo}`)) {
      rmSync(join(brand, archivo));
      sacados++;
    }
  }
}
console.log(`podar-apk: ${sacados} imágenes sin uso fuera del .apk`);
