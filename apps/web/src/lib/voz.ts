/**
 * Dictado: la voz pasada a texto en el propio dispositivo.
 *
 * DeepSeek sólo recibe texto, así que la consulta hablada llega igual que una
 * escrita. En el .apk usa el reconocimiento de Android (plugin
 * @capacitor-community/speech-recognition); en el navegador, el de Chrome
 * (Web Speech API). Nada se graba ni se guarda.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { SpeechRecognition as Nativo } from '@capacitor-community/speech-recognition';

import { lang } from './idioma.js';

export type FalloDeVoz = 'sin-permiso' | 'no-disponible' | 'sin-voz' | 'fallo';

/** Lo mínimo de la Web Speech API que se usa (no está en los tipos del DOM). */
interface ReconocedorWeb {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}
type ConstructorWeb = new () => ReconocedorWeb;

function reconocedorWeb(): ConstructorWeb | undefined {
  const w = window as unknown as { SpeechRecognition?: ConstructorWeb; webkitSpeechRecognition?: ConstructorWeb };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

const idioma = (): string => (lang() === 'es' ? 'es-AR' : 'en-US');

/** Si hay con qué dictar. En Android se confirma recién al tocar el micrófono. */
export function hayDictado(): boolean {
  return Capacitor.isNativePlatform() || reconocedorWeb() !== undefined;
}

/**
 * `alOir` recibe lo dicho hasta el momento (se va corrigiendo mientras se
 * habla); `escuchando` dice si el micrófono está abierto.
 */
export function useDictado(alOir: (texto: string) => void) {
  const [escuchando, setEscuchando] = useState(false);
  const [fallo, setFallo] = useState<FalloDeVoz | null>(null);
  const web = useRef<ReconocedorWeb | null>(null);
  const oido = useRef('');
  const avisar = useRef(alOir);
  avisar.current = alOir;

  const terminar = useCallback(() => {
    setEscuchando(false);
    if (!oido.current.trim()) setFallo((f) => f ?? 'sin-voz');
  }, []);

  const empezar = useCallback(async () => {
    setFallo(null);
    oido.current = '';
    if (Capacitor.isNativePlatform()) {
      try {
        if (!(await Nativo.available()).available) return setFallo('no-disponible');
        let permiso = (await Nativo.checkPermissions()).speechRecognition;
        if (permiso !== 'granted') permiso = (await Nativo.requestPermissions()).speechRecognition;
        if (permiso !== 'granted') return setFallo('sin-permiso');
        await Nativo.removeAllListeners();
        await Nativo.addListener('partialResults', ({ matches }) => {
          if (matches[0]) {
            oido.current = matches[0];
            avisar.current(matches[0]);
          }
        });
        await Nativo.addListener('listeningState', ({ status }) => {
          if (status === 'stopped') terminar();
        });
        setEscuchando(true);
        await Nativo.start({ language: idioma(), partialResults: true, popup: false, maxResults: 1 });
      } catch {
        setEscuchando(false);
        setFallo((f) => f ?? (oido.current ? null : 'fallo'));
      }
      return;
    }
    const Constructor = reconocedorWeb();
    if (!Constructor) return setFallo('no-disponible');
    const r = new Constructor();
    r.lang = idioma();
    r.interimResults = true;
    r.continuous = false;
    r.onresult = (e) => {
      const texto = Array.from(e.results, (res) => res[0]?.transcript ?? '').join('');
      oido.current = texto;
      avisar.current(texto);
    };
    r.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') setFallo('sin-permiso');
      else if (e.error === 'no-speech') setFallo('sin-voz');
      else if (e.error !== 'aborted') setFallo('fallo');
    };
    r.onend = terminar;
    web.current = r;
    setEscuchando(true);
    r.start();
  }, [terminar]);

  const parar = useCallback(() => {
    if (Capacitor.isNativePlatform()) void Nativo.stop().catch(() => undefined);
    else web.current?.stop();
  }, []);

  // Al salir de la pantalla, el micrófono se cierra.
  useEffect(
    () => () => {
      if (Capacitor.isNativePlatform()) {
        void Nativo.stop().catch(() => undefined);
        void Nativo.removeAllListeners();
      } else web.current?.stop();
    },
    [],
  );

  return { escuchando, fallo, empezar, parar };
}
