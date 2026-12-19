/**
 * La transición de carga (doc/marca/transicion.html).
 *
 * index.html dibuja el sello en el centro antes que nada (`#arranque`): el anillo da
 * una vuelta y caen los dos puntos del doble uno. Cuando la app pinta su encabezado,
 * `terminarArranque` lleva el sello hasta el logo de arriba y deja ver la pantalla.
 *
 * - Si la app estuvo lista en menos de medio segundo, no hay intro: el sello viaja ya.
 * - Si no, espera a que termine la intro (un segundo) y recién ahí viaja.
 * - Con movimiento reducido, o sin encabezado, se funde y listo.
 */

/** Lo que dura la intro (anillo y puntos) desde que el HTML se pinta. */
export const INTRO_MS = 1000;
/** Debajo de esto, la carga es tan corta que la intro sobra. */
export const CORTA_MS = 500;
/** El viaje del centro al encabezado. */
export const VIAJE_MS = 480;
const FUNDIDO_MS = 200;

let terminado = false;

function movimientoReducido(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Saca el sello de arranque. `destino` es el sello del encabezado, adonde viaja.
 * Se puede llamar más de una vez: sólo cuenta la primera.
 */
export function terminarArranque(destino: Element | null, ahora: number = performance.now()): void {
  const capa = document.getElementById('arranque');
  if (terminado || !capa) return;
  terminado = true;

  const corta = ahora < CORTA_MS;
  if (corta) capa.classList.add('sin-intro');
  const espera = corta || movimientoReducido() ? 0 : Math.max(0, INTRO_MS - ahora);
  window.setTimeout(() => salir(capa, destino), espera);
}

function salir(capa: HTMLElement, destino: Element | null): void {
  capa.classList.add('sin-intro');
  const sello = capa.querySelector('svg');

  if (!destino || !sello || movimientoReducido() || typeof sello.animate !== 'function') {
    capa.classList.add('fundido');
    window.setTimeout(() => capa.remove(), FUNDIDO_MS);
    return;
  }

  // FLIP: del centro de la pantalla al centro del logo, achicándose.
  const desde = sello.getBoundingClientRect();
  const hasta = destino.getBoundingClientRect();
  const dx = hasta.left + hasta.width / 2 - (desde.left + desde.width / 2);
  const dy = hasta.top + hasta.height / 2 - (desde.top + desde.height / 2);
  const escala = hasta.width / desde.width;

  (destino as HTMLElement).style.visibility = 'hidden';
  sello.animate(
    [{ transform: 'translate(0, 0) scale(1)' }, { transform: `translate(${dx}px, ${dy}px) scale(${escala})` }],
    { duration: VIAJE_MS, easing: 'cubic-bezier(0.3, 0, 0.2, 1)', fill: 'forwards' },
  );
  capa.classList.add('saliendo');
  window.setTimeout(() => {
    (destino as HTMLElement).style.visibility = '';
    capa.remove();
  }, VIAJE_MS);
}

/** Para los tests. */
export function reiniciarArranque(): void {
  terminado = false;
}
