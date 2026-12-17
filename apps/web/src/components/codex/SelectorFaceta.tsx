/**
 * SelectorFaceta — filtro por sección, tipo o ejército.
 *
 * Es un `<select>` nativo a propósito: el reglamento tiene 31 secciones, y como
 * enlaces en fila ocupaban la primera pantalla entera del celular antes del
 * primer resultado. El nativo abre la lista del sistema, que ya se maneja con
 * el pulgar.
 */
import type { Faceta } from '../../lib/codex-api.js';
import { etiqueta, ordenarPorEtiqueta } from '../../lib/etiquetas.js';

interface SelectorFacetaProps {
  /** Etiqueta accesible: qué se está filtrando. */
  label: string;
  /** Texto de la opción sin filtro: "Todas las secciones". */
  todos: string;
  facetas: Faceta[];
  value: string;
  onChange: (valor: string) => void;
}

export function SelectorFaceta({
  label,
  todos,
  facetas,
  value,
  onChange,
}: SelectorFacetaProps) {
  return (
    <select
      className="codex-select"
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="">{todos}</option>
      {/* Con un filtro en la URL y las facetas sin cargar, el select mostraría
          "Todas" mientras la lista está filtrada. */}
      {value && !facetas.some((f) => f.valor === value) && (
        <option value={value}>{etiqueta(value)}</option>
      )}
      {ordenarPorEtiqueta(facetas).map((f) => (
        <option key={f.valor} value={f.valor}>
          {etiqueta(f.valor)} ({f.count})
        </option>
      ))}
    </select>
  );
}
