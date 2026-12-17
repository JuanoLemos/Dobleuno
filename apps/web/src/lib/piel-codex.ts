import { useEffect } from 'react';

import '../styles/codex.css';

/** Pone la piel del Codex mientras la pantalla está abierta. Ver codex.css. */
export function usePielCodex(): void {
  useEffect(() => {
    const previo = document.body.dataset.skin;
    document.body.dataset.skin = 'codex';
    return () => {
      if (previo) document.body.dataset.skin = previo;
      else delete document.body.dataset.skin;
    };
  }, []);
}
