/**
 * ListaEdit route — editor de lista (nueva o existente).
 * Wrapper de ArmyEditor.
 */
import { useNavigate, useParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import type { List, FactionId } from '@dobleuno/shared';

import { ArmyEditor } from '../components/listas/ArmyEditor.js';
import { listsApi } from '../lib/lists-api.js';
import { Button } from '../components/ui/Button.js';
import { etiqueta } from '../lib/etiquetas.js';
import { mensajeDeError } from '../lib/errores.js';
import { tx } from '../lib/idioma.js';
import { useUIStore } from '../lib/store.js';
import { unitsApi } from '../lib/units-api.js';

function newList(faction: FactionId): List {
  return {
    id: 'new',
    userId: 'dev-user-1',
    name: tx('Nueva lista', 'New list'),
    faction,
    totalPoints: 0,
    units: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export function ListaEdit() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const showToast = useUIStore((s) => s.showToast);
  const isNew = id === 'nueva' || !id;
  const [list, setList] = useState<List | null>(isNew ? newList('empire') : null);
  const [loading, setLoading] = useState(!isNew);

  useEffect(() => {
    if (isNew) return;
    let cancelled = false;
    void (async () => {
      try {
        const res = await listsApi.get(id);
        const units = await unitsApi.conNombreVisible(res.data.units);
        if (!cancelled) setList({ ...res.data, units });
      } catch (err) {
        // Nada de mostrar una lista vacía: guardarla taparía la que no cargó.
        if (!cancelled) {
          showToast(mensajeDeError(err), 'error');
          navigate('/listas', { replace: true });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, isNew, navigate, showToast]);

  if (loading) {
    return <p className="text-sm text-parchment-300">{tx('Cargando…', 'Loading…')}</p>;
  }
  if (!list) return null;

  return (
    <div className="flex flex-col gap-3 animate-fade-in">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" onClick={() => navigate('/listas')}>
          <ArrowLeft size={16} /> {tx('Listas', 'Lists')}
        </Button>
        {isNew && (
          <div className="ml-auto flex gap-1 text-xs">
            {(['empire', 'bretonnia'] as FactionId[]).map((f) => (
              <button
                key={f}
                onClick={() => setList(newList(f))}
                className={`rounded-full px-3 py-1 ${
                  list.faction === f ? 'bg-blood-500 text-parchment-50' : 'bg-forge-2 text-parchment-300'
                }`}
              >
                {etiqueta(f)}
              </button>
            ))}
          </div>
        )}
      </div>

      <ArmyEditor
        key={list.id}
        initialList={list}
        onSaved={(newId) => navigate(`/listas/${newId}`, { replace: true })}
      />
    </div>
  );
}
