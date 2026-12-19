/** Los pasos de una consulta del oráculo, con cuánto tardó cada uno. */
import type { Consulta } from '../../lib/debug.js';
import type { Evento } from '../../local/registro.js';

const NOMBRES: Record<Evento['etapa'], string> = {
  consulta: 'Pregunta',
  reglamento: 'Cargar reglamento',
  busqueda: 'Buscar fichas',
  selector: 'Reglas que eligió el selector',
  contexto: 'Contexto para DeepSeek',
  respuesta: 'Análisis previo (el jugador no lo ve)',
  llm: 'DeepSeek',
  fin: 'Total',
  error: 'Error',
};

const n = (v: unknown): string => (typeof v === 'number' ? v.toLocaleString('es-AR') : '—');
const txt = (v: unknown): string => (typeof v === 'string' || typeof v === 'number' ? String(v) : '');

function detalle(e: Evento): string | null {
  const d = e.datos ?? {};
  switch (e.etapa) {
    case 'llm':
      return [
        d.razona ? 'razonando' : 'sin razonar',
        `entrada ${n(d.tokensEntrada)} tokens (${n(d.tokensEnCache)} en caché)`,
        `salida ${n(d.tokensSalida)} (${n(d.tokensRazonando)} razonando)`,
        d.finish ? `fin: ${txt(d.finish)}` : null,
        Number(d.intento) > 1 ? `intento ${txt(d.intento)}` : null,
        d.status !== 200 ? `HTTP ${txt(d.status)}` : null,
      ]
        .filter(Boolean)
        .join(' · ');
    case 'busqueda':
      return `camino ${txt(d.camino)} · ${n(d.fichas)} fichas`;
    case 'contexto':
      return `${n(d.fichas)} fichas (${n(d.aclaraciones)} aclaraciones) · ${n(d.caracteres)} caracteres`;
    case 'reglamento':
      return `${n(d.fichas)} fichas en memoria`;
    case 'selector':
      return Array.isArray(d.descartadas) && d.descartadas.length > 0
        ? `descartó ${d.descartadas.length} nombre(s) que no existen`
        : null;
    default:
      return null;
  }
}

export function LineaDeTiempo({ consulta }: { consulta: Consulta }) {
  const total = consulta.ms ?? Math.max(1, ...consulta.eventos.map((e) => e.t - consulta.inicio));
  const pasos = consulta.eventos.filter((e) => e.etapa !== 'consulta');
  return (
    <ol className="debug-pasos">
      {pasos.map((e, i) => {
        const titulo = e.etapa === 'llm' ? `DeepSeek · ${txt(e.datos?.paso)}` : NOMBRES[e.etapa];
        const info = detalle(e);
        return (
          <li key={i} data-etapa={e.etapa}>
            <div className="debug-fila">
              <span className="debug-titulo">{titulo}</span>
              <span className="debug-ms">
                {e.ms !== undefined ? `${(e.ms / 1000).toFixed(2)} s` : `+${((e.t - consulta.inicio) / 1000).toFixed(2)} s`}
              </span>
            </div>
            {e.ms !== undefined && e.etapa !== 'fin' && (
              <div className="debug-barra" aria-hidden>
                <span style={{ width: `${Math.min(100, (e.ms / total) * 100)}%` }} />
              </div>
            )}
            {info && <p className="debug-info">{info}</p>}
            {e.texto && e.etapa !== 'fin' && <p className="debug-texto">{e.texto}</p>}
          </li>
        );
      })}
    </ol>
  );
}
