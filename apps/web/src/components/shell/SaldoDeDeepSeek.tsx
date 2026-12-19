/**
 * El saldo de la clave de DeepSeek, en el menú. Se pide al abrir el menú y se
 * guarda un minuto, para no preguntar cada vez que se abre y se cierra.
 */
import { useEffect, useState } from 'react';

import { tx } from '../../lib/idioma.js';
import { ErrorDeDeepSeek, leerSaldo, type Saldo } from '../../local/deepseek.js';

/** Por debajo de esto se avisa en rojo: alcanza para pocas decenas de preguntas. */
const SALDO_BAJO = 0.5;
const VIGENCIA_MS = 60_000;

type Estado = { tipo: 'cargando' } | { tipo: 'ok'; saldo: Saldo } | { tipo: 'sin-clave' } | { tipo: 'error'; texto: string };

let guardado: { estado: Estado; hasta: number } | null = null;

/** Para cuando se cambia la clave: que el próximo menú pregunte de nuevo. */
export function olvidarSaldo(): void {
  guardado = null;
}

async function consultar(): Promise<Estado> {
  try {
    const saldo = await leerSaldo();
    return saldo ? { tipo: 'ok', saldo } : { tipo: 'sin-clave' };
  } catch (err) {
    if (err instanceof ErrorDeDeepSeek && err.status === 401) return { tipo: 'error', texto: tx('clave rechazada', 'key rejected') };
    return { tipo: 'error', texto: tx('no se pudo consultar', 'could not check') };
  }
}

export function SaldoDeDeepSeek() {
  const [estado, setEstado] = useState<Estado>(() =>
    guardado && guardado.hasta > Date.now() ? guardado.estado : { tipo: 'cargando' },
  );

  useEffect(() => {
    if (guardado && guardado.hasta > Date.now()) return;
    let vivo = true;
    void consultar().then((e) => {
      // Un error no se guarda: al reabrir el menú se vuelve a intentar.
      if (e.tipo !== 'error') guardado = { estado: e, hasta: Date.now() + VIGENCIA_MS };
      if (vivo) setEstado(e);
    });
    return () => {
      vivo = false;
    };
  }, []);

  if (estado.tipo === 'cargando') return <small className="codex-muted block">{tx('Saldo: …', 'Balance: …')}</small>;
  if (estado.tipo === 'sin-clave') return <small className="codex-muted block">{tx('Sin clave cargada', 'No key saved')}</small>;
  if (estado.tipo === 'error') return <small className="codex-mal block">{tx(`Saldo: ${estado.texto}`, `Balance: ${estado.texto}`)}</small>;

  const { total, moneda, disponible } = estado.saldo;
  const monto = total.toLocaleString(tx('es-AR', 'en-US'), { style: 'currency', currency: moneda, minimumFractionDigits: 2 });
  const bajo = !disponible || total < SALDO_BAJO;
  return (
    <small className={`block ${bajo ? 'codex-mal' : 'codex-muted'}`} data-saldo-bajo={bajo || undefined}>
      {tx(`Saldo: ${monto}`, `Balance: ${monto}`)}
      {!disponible && tx(' · sin saldo para pedidos', ' · not enough to make requests')}
      {disponible && bajo && tx(' · queda poco', ' · running low')}
    </small>
  );
}
