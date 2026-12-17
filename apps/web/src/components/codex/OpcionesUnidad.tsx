/**
 * OpcionesUnidad — las mejoras, agrupadas y con el costo a la derecha.
 *
 * El corpus trae una opción por línea, con dos espacios por nivel (ver
 * `opcionesAPlano` en scripts/parse-tow.ts). El costo viene al final, entre
 * paréntesis; separarlo deja una columna que se recorre de un vistazo.
 */
interface LineaDeOpcion {
  texto: string;
  costo: string | null;
  nivel: number;
}

function leerOpciones(opciones: string): LineaDeOpcion[] {
  return opciones
    .split('\n')
    .filter((l) => l.trim())
    .map((l) => {
      const nivel = Math.floor((l.length - l.trimStart().length) / 2);
      const m = /^(.*\S)\s*\(([^()]*\b(?:points?|puntos?)\b[^()]*|free|gratis)\)\.?$/i.exec(l.trim());
      return m
        ? { texto: m[1]!, costo: m[2]!.replace(/\b(?:point|punto)(s?)\b/i, 'pt$1'), nivel }
        : { texto: l.trim(), costo: null, nivel };
    });
}

export function OpcionesUnidad({ opciones }: { opciones: string }) {
  return (
    <ul className="codex-opciones">
      {leerOpciones(opciones).map((o, i) => (
        <li
          key={i}
          data-grupo={o.texto.endsWith(':') || undefined}
          style={{ paddingLeft: `${o.nivel * 0.875}rem` }}
        >
          <span>{o.texto}</span>
          {o.costo && <span className="codex-opcion-costo">{o.costo}</span>}
        </li>
      ))}
    </ul>
  );
}
