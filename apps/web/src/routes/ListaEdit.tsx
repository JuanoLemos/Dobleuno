/**
 * ListaEdit route — editor de lista (nueva o existente).
 * Wrapper de ArmyEditor.
 */
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { PUNTOS_POR_DEFECTO, type List } from '@dobleuno/shared';

import { ArmyEditor } from '../components/listas/ArmyEditor.js';
import { listsApi } from '../lib/lists-api.js';
import { mensajeDeError } from '../lib/errores.js';
import { tx } from '../lib/idioma.js';
import { useUIStore } from '../lib/store.js';
import { Espera } from '../components/ui/Espera.js';

function newList(): List {
  return {
    id: 'new',
    userId: 'dev-user-1',
    name: tx('Nueva lista', 'New list'),
    faction: 'empire-of-man',
    pointsLimit: PUNTOS_POR_DEFECTO,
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
  const [list, setList] = useState<List | null>(isNew ? newList() : null);
  const [loading, setLoading] = useState(!isNew);

  useEffect(() => {
    if (isNew) return;
    let cancelled = false;
    void (async () => {
      try {
        const res = await listsApi.get(id);
        // Manda el id de la fila: las listas viejas guardaron uno provisorio.
        if (!cancelled) setList({ ...res.data, id: res.id });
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
    return <p className="text-sm text-parchment-300"><Espera /></p>;
  }
  if (!list) return null;

  return (
    <div className="flex flex-col animate-fade-in">
      <Link to="/listas" className="codex-volver self-start">
        ← {tx('Mis listas', 'My lists')}
      </Link>
      <ArmyEditor
        key={list.id}
        initialList={list}
        onSaved={(newId) => navigate(`/listas/${newId}`, { replace: true })}
      />
    </div>
  );
}
