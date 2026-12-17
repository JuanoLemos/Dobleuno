/** La barra de abajo: total de puntos, guardar y compartir. */
import { Download, Save, Share2 } from 'lucide-react';
import type { List } from '@dobleuno/shared';

import { downloadList, exportList } from '../../lib/list-export.js';
import { useUIStore } from '../../lib/store.js';
import { tx } from '../../lib/idioma.js';

interface ListSummaryProps {
  list: List;
  canSave: boolean;
  saving: boolean;
  onSave: () => void;
}

export function ListSummary({ list, canSave, saving, onSave }: ListSummaryProps) {
  const showToast = useUIStore((s) => s.showToast);
  const limite = list.pointsLimit ?? 0;

  async function compartir(): Promise<void> {
    const text = exportList(list, 'text');
    // Compartir y copiar piden https: por wifi no están, y se baja el archivo.
    const nav = navigator as Partial<Navigator>;
    try {
      if (nav.share) await nav.share({ title: list.name, text });
      else if (nav.clipboard) {
        await nav.clipboard.writeText(text);
        showToast(tx('Lista copiada', 'List copied'), 'success');
      } else downloadList(list, 'text');
    } catch (err) {
      // Cerrar el menú de compartir no es un error.
      if ((err as Error).name !== 'AbortError') downloadList(list, 'text');
    }
  }

  return (
    <div className="codex-barra-total">
      <p className="mr-auto leading-tight">
        <span className={`font-serif text-2xl ${list.totalPoints > limite ? 'codex-mal' : ''}`}>
          {list.totalPoints}
        </span>
        <span className="codex-muted whitespace-nowrap text-sm"> / {limite} pts</span>
      </p>
      <button
        type="button"
        className="codex-boton"
        onClick={() => downloadList(list, 'json')}
        aria-label={tx('Descargar respaldo', 'Download backup')}
      >
        <Download size={18} />
      </button>
      <button
        type="button"
        className="codex-boton"
        onClick={() => void compartir()}
        aria-label={tx('Compartir como texto', 'Share as text')}
      >
        <Share2 size={18} />
      </button>
      <button
        type="button"
        className="codex-boton"
        data-principal
        onClick={onSave}
        disabled={!canSave || saving}
      >
        <Save size={18} /> {saving ? tx('Guardando…', 'Saving…') : tx('Guardar', 'Save')}
      </button>
    </div>
  );
}
