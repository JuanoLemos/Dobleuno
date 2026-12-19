/**
 * /ajustes — sólo en la app instalada: la clave de DeepSeek y el respaldo.
 *
 * El oráculo y las crónicas le hablan a DeepSeek desde el teléfono, con la
 * clave de quien usa la app. Y los datos propios viven sólo en el teléfono:
 * sin un respaldo, desinstalar la app los borra.
 */
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

import { CodexLayout } from '../components/codex/CodexLayout.js';
import { InterruptoresDebug } from '../components/debug/InterruptoresDebug.js';
import { olvidarSaldo } from '../components/shell/SaldoDeDeepSeek.js';
import { mensajeDeError } from '../lib/errores.js';
import { tx } from '../lib/idioma.js';
import { guardarClave, leerClave, probarClave } from '../local/deepseek.js';
import { comoApiError } from '../local/rutas.js';
import { exportar, leerArchivoDeRespaldo, restaurar, resumen } from '../local/respaldo.js';

type Estado = { tipo: 'ok' | 'error'; texto: string } | null;

function Aviso({ estado }: { estado: Estado }) {
  if (!estado) return null;
  return (
    <p role="status" className={`mt-3 text-sm ${estado.tipo === 'error' ? 'text-red-400' : 'codex-accent'}`}>
      {estado.texto}
    </p>
  );
}

function ClaveDeDeepSeek() {
  const [guardada, setGuardada] = useState<boolean | null>(null);
  const [valor, setValor] = useState('');
  const [estado, setEstado] = useState<Estado>(null);
  const [probando, setProbando] = useState(false);

  useEffect(() => {
    void leerClave().then((c) => setGuardada(Boolean(c)));
  }, []);

  async function guardar(): Promise<void> {
    await guardarClave(valor);
    olvidarSaldo();
    setValor('');
    setGuardada(Boolean(valor.trim()));
    setEstado({ tipo: 'ok', texto: tx('Clave guardada.', 'Key saved.') });
  }

  async function probar(): Promise<void> {
    setProbando(true);
    setEstado(null);
    try {
      await probarClave();
      setEstado({ tipo: 'ok', texto: tx('La clave funciona.', 'The key works.') });
    } catch (err) {
      setEstado({ tipo: 'error', texto: mensajeDeError(comoApiError(err)) });
    } finally {
      setProbando(false);
    }
  }

  async function borrar(): Promise<void> {
    await guardarClave(null);
    olvidarSaldo();
    setGuardada(false);
    setEstado({ tipo: 'ok', texto: tx('Clave borrada.', 'Key deleted.') });
  }

  return (
    <section className="mt-8">
      <h2 className="mb-2 font-serif text-2xl">{tx('Clave de DeepSeek', 'DeepSeek key')}</h2>
      <p className="codex-muted mb-4 text-sm">
        {tx(
          'El oráculo y las crónicas usan DeepSeek, con internet. La clave queda guardada sólo en este teléfono.',
          'The oracle and the chronicles use DeepSeek, online. The key is stored only on this phone.',
        )}
      </p>
      <p className="mb-3">
        {guardada === null
          ? '…'
          : guardada
            ? tx('Hay una clave guardada.', 'A key is saved.')
            : tx('Todavía no cargaste ninguna.', 'No key saved yet.')}
      </p>
      <form
        className="flex flex-col gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void guardar();
        }}
      >
        <label className="codex-label" htmlFor="clave">
          {guardada ? tx('Reemplazar la clave', 'Replace the key') : tx('Clave', 'Key')}
        </label>
        <input
          id="clave"
          type="password"
          autoComplete="off"
          spellCheck={false}
          placeholder="sk-…"
          value={valor}
          onChange={(e) => setValor(e.target.value)}
          className="codex-select"
        />
        <div className="flex flex-wrap gap-2">
          <button type="submit" className="codex-boton" data-principal disabled={!valor.trim()}>
            {tx('Guardar clave', 'Save key')}
          </button>
          <button type="button" className="codex-boton" disabled={!guardada || probando} onClick={() => void probar()}>
            {probando ? tx('Probando…', 'Testing…') : tx('Probar clave', 'Test key')}
          </button>
          <button type="button" className="codex-boton" data-peligro disabled={!guardada} onClick={() => void borrar()}>
            {tx('Borrar clave', 'Delete key')}
          </button>
        </div>
      </form>
      <Aviso estado={estado} />
    </section>
  );
}

function Respaldo() {
  const [estado, setEstado] = useState<Estado>(null);
  const entrada = useRef<HTMLInputElement>(null);

  async function guardar(): Promise<void> {
    try {
      const nombre = await exportar();
      setEstado({ tipo: 'ok', texto: tx(`Respaldo listo: ${nombre}`, `Backup ready: ${nombre}`) });
    } catch (err) {
      setEstado({ tipo: 'error', texto: (err as Error).message });
    }
  }

  async function recuperar(archivo: File): Promise<void> {
    try {
      const r = leerArchivoDeRespaldo(await archivo.text());
      const n = resumen(r);
      const ok = window.confirm(
        tx(
          `El respaldo del ${r.fecha.slice(0, 10)} trae ${n.listas} listas, ${n.batallas} batallas, ${n.cronicas} crónicas, ${n.fotos} fotos, ${n.consultas} consultas al oráculo y ${n.favoritas} reglas favoritas. Reemplaza lo que tenés ahora en esas secciones. ¿Seguir?`,
          `The ${r.fecha.slice(0, 10)} backup has ${n.listas} lists, ${n.batallas} battles, ${n.cronicas} chronicles, ${n.fotos} photos, ${n.consultas} oracle questions and ${n.favoritas} favourite rules. It replaces what you have now in those sections. Continue?`,
        ),
      );
      if (!ok) return;
      await restaurar(r);
      setEstado({ tipo: 'ok', texto: tx('Datos recuperados.', 'Data restored.') });
    } catch (err) {
      setEstado({ tipo: 'error', texto: (err as Error).message });
    } finally {
      if (entrada.current) entrada.current.value = '';
    }
  }

  return (
    <section className="mt-10">
      <h2 className="mb-2 font-serif text-2xl">{tx('Respaldo', 'Backup')}</h2>
      <p className="codex-muted mb-4 text-sm">
        {tx(
          'Tus listas, batallas, crónicas, fotos, consultas al oráculo y reglas favoritas están sólo en este teléfono. Instalar una versión nueva encima no borra nada; desinstalar, sí: guardá un respaldo fuera del teléfono de vez en cuando (la clave de DeepSeek no va en el respaldo).',
          'Your lists, battles, chronicles, photos, oracle questions and favourite rules live only on this phone. Installing a new version on top keeps everything; uninstalling deletes it: keep a backup somewhere else now and then (the DeepSeek key is not included).',
        )}
      </p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="codex-boton" data-principal onClick={() => void guardar()}>
          {tx('Guardar respaldo', 'Save backup')}
        </button>
        <button type="button" className="codex-boton" onClick={() => entrada.current?.click()}>
          {tx('Recuperar respaldo', 'Restore backup')}
        </button>
        <input
          ref={entrada}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void recuperar(f);
          }}
        />
      </div>
      <Aviso estado={estado} />
    </section>
  );
}

export function Ajustes() {
  return (
    <CodexLayout
      titulo={tx('Configuración', 'Settings')}
      descripcion={tx('Clave de DeepSeek y respaldo de tus datos.', 'DeepSeek key and backup of your data.')}
    >
      <section className="codex-narrow py-6 md:py-12">
        <h1 className="mb-2 font-serif text-4xl leading-tight">{tx('Configuración', 'Settings')}</h1>
        <ClaveDeDeepSeek />
        <Respaldo />
        <section className="mt-10">
          <h2 className="mb-2 font-serif text-2xl">{tx('Modo debug', 'Debug mode')}</h2>
          <p className="codex-muted mb-4 text-sm">
            {tx(
              'Para estudiar qué hace el oráculo: cuánto tarda cada paso, qué fichas lee y cuántos tokens gasta.',
              'To study what the oracle does: how long each step takes, which entries it reads and how many tokens it spends.',
            )}
          </p>
          <InterruptoresDebug />
          <Link to="/debug" className="codex-boton mt-4">
            {tx('Ver el registro', 'See the log')}
          </Link>
        </section>
      </section>
    </CodexLayout>
  );
}
