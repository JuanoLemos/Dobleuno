/**
 * OraclePanel — la consulta abierta, la caja para preguntar y las anteriores.
 *
 * Una consulta puede tener varias preguntas: cada una se contesta teniendo en
 * cuenta las de arriba, hasta que se empieza una nueva.
 */
import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ChevronDown, RotateCcw, Trash2 } from 'lucide-react';

import { AskBox } from './AskBox.js';
import { CitationList } from './CitationList.js';
import { CitaEnVentana } from './CitaEnVentana.js';
import { TextoDeRespuesta } from './TextoDeRespuesta.js';
import { ResumenDebug } from '../debug/ResumenDebug.js';
import { Card } from '../ui/Card.js';
import { previasDe, useConsultas, type Consulta, type Turno } from '../../lib/consultas.js';
import { localeActual, tx } from '../../lib/idioma.js';
import { useReglasGuardadas } from '../../lib/reglas-guardadas.js';

export function OraclePanel({ faction }: { faction?: string }) {
  const { consultas, abierta, agregar, abrir } = useConsultas();
  const vaciarReglas = useReglasGuardadas((s) => s.vaciarConsulta);
  const consulta = consultas.find((c) => c.id === abierta);
  // La caja para preguntar está al final de la charla: si queda más abajo de la pantalla, aparece la flecha.
  const caja = useRef<HTMLDivElement>(null);
  const [cajaAbajo, setCajaAbajo] = useState(false);
  useEffect(() => {
    const el = caja.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(([e]) => {
      if (e) setCajaAbajo(!e.isIntersecting && e.boundingClientRect.top > 0);
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div className="space-y-3">
      {consulta?.turnos.map((t, i) => (
        <TurnoDeConsulta key={i} turno={t} />
      ))}

      {consulta && <ResumenDebug />}

      <div ref={caja} className="scroll-mb-24">
      <AskBox
        faction={faction}
        previas={previasDe(consulta)}
        placeholder={tx('Ej: ¿cuándo se aplica Golpe Letal?', 'E.g. when does Killing Blow apply?')}
        onResult={(res, q) => agregar(consulta?.id ?? null, q, res)}
      />
      </div>

      {cajaAbajo && (
        <button
          type="button"
          className="codex-ir-abajo"
          aria-label={tx('Ir al final de la consulta', 'Go to the end of the question')}
          onClick={() => caja.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })}
        >
          <ArrowDown size={22} />
        </button>
      )}

      {consulta && (
        <button
          type="button"
          className="codex-boton"
          onClick={() => {
            abrir(null);
            vaciarReglas();
          }}
        >
          <RotateCcw size={18} aria-hidden />
          {tx('Empezar otra consulta', 'Start a new question')}
        </button>
      )}

      <Anteriores consultas={consultas.filter((c) => c.id !== consulta?.id)} />
    </div>
  );
}

function TurnoDeConsulta({ turno }: { turno: Turno }) {
  const [vista, setVista] = useState<number | null>(null);
  const cita = vista === null ? undefined : turno.citations[vista];
  return (
    <section className="space-y-2 pb-4">
      <h2 className="font-serif text-lg leading-snug text-parchment-50">{turno.question}</h2>
      <Card>
        <div className="whitespace-pre-wrap leading-relaxed text-parchment-50">
          <TextoDeRespuesta texto={turno.answer} citas={turno.citations} onCita={setVista} />
        </div>
        {turno.soloPalabras && (
          <p className="mt-3 text-sm text-bronze-200">
            {tx('Esta vez el oráculo buscó sólo por palabras, así que puede no encontrar la regla aunque esté en el Codex. Probá nombrándola, o buscala a mano en Reglas.', 'This time the oracle only searched by words, so it may miss the rule even if it is in the Codex. Try naming it, or look it up in Rules.')}
          </p>
        )}
      </Card>
      <CitationList citations={turno.citations} onCita={setVista} />
      {cita && <CitaEnVentana cita={cita} onClose={() => setVista(null)} />}
    </section>
  );
}

function Anteriores({ consultas }: { consultas: Consulta[] }) {
  const { abrir, borrar } = useConsultas();
  if (consultas.length === 0) return null;
  return (
    <details className="codex-anteriores">
      <summary>
        <ChevronDown size={18} aria-hidden />
        {tx('Consultas anteriores', 'Previous questions')} ({consultas.length})
      </summary>
      <ul>
        {consultas.map((c) => (
          <li key={c.id}>
            <button
              type="button"
              onClick={() => {
                abrir(c.id);
                window.scrollTo(0, 0);
              }}
            >
              <span>{c.turnos[0]?.question}</span>
              <small>
                {new Date(c.fecha).toLocaleDateString(localeActual(), { day: 'numeric', month: 'short' })}
                {c.turnos.length > 1 &&
                  `, ${c.turnos.length} ${tx('preguntas', 'questions')}`}
              </small>
            </button>
            <button
              type="button"
              className="codex-icono"
              aria-label={tx(`Borrar: ${c.turnos[0]?.question}`, `Delete: ${c.turnos[0]?.question}`)}
              onClick={() => {
                if (window.confirm(tx('¿Borrar esta consulta?', 'Delete this question?'))) borrar(c.id);
              }}
            >
              <Trash2 size={18} />
            </button>
          </li>
        ))}
      </ul>
    </details>
  );
}
