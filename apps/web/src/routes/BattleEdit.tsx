/**
 * Cliente: BattleEdit — el tracker de batalla en vivo.
 * Setup, phase bar, unit state, save, post-game.
 */
import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Save, Swords, Sparkles, Trophy } from 'lucide-react';

import { PhaseBar } from '../components/batalla/PhaseBar.js';
import { UnitStateCard } from '../components/batalla/UnitStateCard.js';
import { Button } from '../components/ui/Button.js';
import { Card } from '../components/ui/Card.js';
import { battlesApi } from '../lib/battles-api.js';
import { cronicasApi } from '../lib/cronicas-api.js';
import { listsApi } from '../lib/lists-api.js';
import { descripcionDeFase, makeLog, nextPhase, nombreDeEscenario, nombreDeFase, nombreDeResultado } from '../lib/battle-engine.js';
import { useUIStore } from '../lib/store.js';
import type { BattleState, BattleUnit, GamePhase } from '@dobleuno/shared';
import { mensajeDeError } from '../lib/errores.js';
import { localeActual, tx } from '../lib/idioma.js';
import { etiqueta } from '../lib/etiquetas.js';
import { unitsApi } from '../lib/units-api.js';
import { Espera } from '../components/ui/Espera.js';

export function BattleEdit() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isNew = id === 'nueva' || !id;
  const [battle, setBattle] = useState<BattleState | null>(isNew ? null : null);
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [abriendoCronica, setAbriendoCronica] = useState(false);
  const [showSetup, setShowSetup] = useState(isNew);
  const [myLists, setMyLists] = useState<Array<{ id: string; name: string; faction: string }>>([]);
  const showToast = useUIStore((s) => s.showToast);

  // Cargar mis listas
  useEffect(() => {
    void (async () => {
      try {
        const res = await listsApi.list();
        setMyLists(res.lists ?? []);
      } catch {
        setMyLists([]);
      }
    })();
  }, []);

  // Cargar batalla existente
  useEffect(() => {
    if (isNew) return;
    let cancelled = false;
    void (async () => {
      try {
        const res = await battlesApi.get(id);
        const units = await unitsApi.conNombreVisible(res.data.units);
        if (!cancelled) {
          setBattle({ ...res.data, units });
          setShowSetup(false);
        }
      } catch {
        if (!cancelled) showToast(tx('No se pudo cargar la batalla.', 'Could not load the battle.'), 'error');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, isNew]);

  async function startBattle(input: { name: string; playerListId: string; opponentArmySummary: string }): Promise<void> {
    setSaving(true);
    try {
      const res = await battlesApi.create(input);
      setBattle(res.battle.data);
      setShowSetup(false);
      navigate(`/batalla/${res.battle.id}`);
    } catch (err) {
      showToast(mensajeDeError(err), 'error');
    } finally {
      setSaving(false);
    }
  }

  /**
   * Persiste el state de la batalla.
   *
   * Recibe el state por parámetro en vez de leerlo de la clausura: `setBattle`
   * es asíncrono, así que un llamador que acaba de mutar (endBattle) tiene el
   * objeto nuevo en la mano pero `battle` todavía es el viejo.
   */
  async function saveBattle(next?: BattleState): Promise<void> {
    const target = next ?? battle;
    if (!target) return;
    setSaving(true);
    try {
      await battlesApi.update(target.id, target);
      showToast(tx('Batalla guardada', 'Battle saved'), 'success');
    } catch (err) {
      showToast(mensajeDeError(err), 'error');
    } finally {
      setSaving(false);
    }
  }

  const stats = useMemo(() => {
    if (!battle) return null;
    return {
      totalModels: battle.units.reduce((s, u) => s + u.modelsCurrent, 0),
      playerModels: battle.units.filter((u) => u.faction === 'player').reduce((s, u) => s + u.modelsCurrent, 0),
      opponentModels: battle.units.filter((u) => u.faction === 'opponent').reduce((s, u) => s + u.modelsCurrent, 0),
    };
  }, [battle]);

  if (loading) return <p className="text-sm text-parchment-300"><Espera /></p>;

  if (showSetup || !battle) {
    return <SetupPanel myLists={myLists} onStart={startBattle} saving={saving} />;
  }

  function changePhase(p: GamePhase): void {
    if (!battle) return;
    const log = battle.phase !== p ? [makeLog(battle.turn, p, tx(`Cambio a la fase de ${nombreDeFase(p)}`, `Moved to the ${nombreDeFase(p)} phase`), 'system'), ...battle.log] : battle.log;
    setBattle({ ...battle, phase: p, log });
  }

  function advancePhase(): void {
    if (!battle) return;
    const next = nextPhase(battle.phase);
    const newTurn = next === 'start' ? battle.turn + 1 : battle.turn;
    setBattle({
      ...battle,
      phase: next,
      turn: newTurn,
      log: [makeLog(newTurn, next, tx(`Avance a ${nombreDeFase(next)} (turno ${newTurn + 1})`, `Advanced to ${nombreDeFase(next)} (turn ${newTurn + 1})`), 'system'), ...battle.log],
    });
  }

  function updateUnit(u: BattleUnit): void {
    if (!battle) return;
    setBattle({ ...battle, units: battle.units.map((x) => (x.id === u.id ? u : x)) });
  }

  /**
   * Abre la crónica de esta batalla, creándola si todavía no existe.
   *
   * La crónica nace vacía: el relato y las fotos se cargan desde su propia
   * pantalla. Así el usuario puede subir fotos antes de generar, que es el
   * orden real de las cosas.
   */
  async function irACronica(): Promise<void> {
    if (!battle) return;
    setAbriendoCronica(true);
    try {
      const existente = await cronicasApi.porBatalla(battle.id);
      const cronica = existente ?? (await cronicasApi.create(battle.id, battle.name));
      navigate(`/cronicas/${cronica.id}`);
    } catch (err) {
      showToast(mensajeDeError(err), 'error');
    } finally {
      setAbriendoCronica(false);
    }
  }

  /**
   * Termina la batalla y la persiste en el mismo acto.
   *
   * El guardado no es opcional: Crónicas (Ola 10) arranca desde las batallas
   * con `status: 'finished'` en la DB. Hasta la Ola 10 esto solo mutaba el
   * state local, así que quien terminaba una partida y navegaba sin apretar
   * "Guardar" la perdía como terminada.
   */
  async function endBattle(winner: 'player' | 'opponent' | 'draw'): Promise<void> {
    if (!battle) return;
    const finished: BattleState = {
      ...battle,
      status: 'finished',
      winner,
      finishedAt: new Date().toISOString(),
      log: [makeLog(battle.turn, battle.phase, `${tx('Batalla terminada', 'Battle finished')}: ${nombreDeResultado(winner)}`, 'system'), ...battle.log],
    };
    setBattle(finished);
    await saveBattle(finished);
  }

  return (
    <div className="flex flex-col gap-3 pb-20 animate-fade-in">
      <div className="flex items-center gap-2">
        <Link to="/batalla">
          <Button variant="ghost" size="sm">
            <ArrowLeft size={16} /> {tx('Batallas', 'Battles')}
          </Button>
        </Link>
        <div className="flex-1">
          <h1 className="font-serif text-lg leading-tight">{battle.name}</h1>
          <p className="text-xs text-parchment-300">
            {nombreDeEscenario(battle.scenario)} · {stats?.totalModels ?? 0} {tx('miniaturas en mesa', 'models on the table')}
          </p>
        </div>
        <Button variant="primary" size="sm" onClick={() => void saveBattle()} loading={saving}>
          <Save size={14} /> {tx('Guardar', 'Save')}
        </Button>
      </div>

      <PhaseBar current={battle.phase} turn={battle.turn} onChange={changePhase} />

      <Card>
        <h3 className="mb-1 text-xs uppercase tracking-widest text-parchment-300">
          {nombreDeFase(battle.phase)}
        </h3>
        <p className="text-sm text-parchment-200">{descripcionDeFase(battle.phase)}</p>
        <div className="mt-3 flex gap-2">
          <Button size="sm" variant="secondary" onClick={advancePhase}>
            <Sparkles size={12} /> {tx('Siguiente fase', 'Next phase')}
          </Button>
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-2 text-center text-xs">
        <Card>
          <p className="text-parchment-300">{tx('Mis miniaturas', 'My models')}</p>
          <p className="font-serif text-2xl text-bronze-400">{stats?.playerModels ?? 0}</p>
        </Card>
        <Card>
          <p className="text-parchment-300">{tx('Rival', 'Opponent')}</p>
          <p className="font-serif text-2xl text-blood-400">{stats?.opponentModels ?? 0}</p>
        </Card>
      </div>

      <section className="space-y-2">
        <h2 className="text-xs uppercase tracking-widest text-parchment-300">
          {tx('Mis unidades (', 'My units (')}{battle.units.filter((u) => u.faction === 'player').length})
        </h2>
        {battle.units
          .filter((u) => u.faction === 'player')
          .map((u) => (
            <UnitStateCard key={u.id} unit={u} onUpdate={updateUnit} onRemove={() => {}} />
          ))}
      </section>

      <section className="space-y-2">
        <h2 className="text-xs uppercase tracking-widest text-parchment-300">
          {tx('Unidades rivales (', 'Opposing units (')}{battle.units.filter((u) => u.faction === 'opponent').length})
        </h2>
        {battle.units
          .filter((u) => u.faction === 'opponent')
          .map((u) => (
            <UnitStateCard key={u.id} unit={u} onUpdate={updateUnit} onRemove={() => {}} />
          ))}
      </section>

      {battle.status !== 'finished' && (
        <Card>
          <h3 className="mb-2 text-xs uppercase tracking-widest text-parchment-300">
            {tx('Terminar batalla', 'Finish battle')}
          </h3>
          <div className="grid grid-cols-3 gap-2">
            <Button size="sm" variant="primary" onClick={() => void endBattle('player')}>
              <Trophy size={12} /> {tx('Victoria', 'Victory')}
            </Button>
            <Button size="sm" variant="secondary" onClick={() => void endBattle('draw')}>
              <Swords size={12} /> {tx('Empate', 'Draw')}
            </Button>
            <Button size="sm" variant="danger" onClick={() => void endBattle('opponent')}>
              {tx('Derrota', 'Defeat')}
            </Button>
          </div>
        </Card>
      )}

      {battle.status === 'finished' && (
        <Card>
          <h3 className="mb-1 text-xs uppercase tracking-widest text-bronze-400">
            {tx('Resultado', 'Result')}
          </h3>
          <p className="font-serif text-2xl">
            {nombreDeResultado(battle.winner)}
          </p>
          {battle.finishedAt && (
            <p className="mt-1 text-xs text-parchment-300">
              {new Date(battle.finishedAt).toLocaleString(localeActual())}
            </p>
          )}
          <div className="mt-3">
            <Button variant="secondary" size="sm" onClick={() => void irACronica()} loading={abriendoCronica}>
              <Sparkles size={12} /> {tx('Crónica de la partida', 'Chronicle of the game')}
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}

interface SetupPanelProps {
  myLists: Array<{ id: string; name: string; faction: string }>;
  onStart: (input: { name: string; playerListId: string; opponentArmySummary: string }) => Promise<void>;
  saving: boolean;
}

function SetupPanel({ myLists, onStart, saving }: SetupPanelProps) {
  const [name, setName] = useState(tx('Nueva batalla', 'New battle'));
  const [listId, setListId] = useState(myLists[0]?.id ?? '');
  const [opponent, setOpponent] = useState('');

  useEffect(() => {
    if (!listId && myLists[0]) setListId(myLists[0].id);
  }, [myLists, listId]);

  return (
    <div className="flex flex-col gap-3 animate-fade-in">
      <Link to="/batalla">
        <Button variant="ghost" size="sm">
          <ArrowLeft size={16} /> {tx('Batallas', 'Battles')}
        </Button>
      </Link>
      <h1 className="font-serif text-2xl">{tx('Nueva batalla', 'New battle')}</h1>

      <Card>
        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs uppercase text-parchment-300">{tx('Nombre', 'Name')}</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-11 w-full rounded-xl border border-forge-3 bg-forge-2 px-3 text-parchment-50 focus:border-bronze-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs uppercase text-parchment-300">{tx('Mi ejército', 'My army')}</label>
            {myLists.length === 0 ? (
              <p className="text-sm text-blood-300">
                {tx('No tenés listas.', 'You have no lists.')} <Link to="/listas/nueva" className="underline">{tx('Creá una', 'Create one')}</Link> {tx('primero.', 'first.')}
              </p>
            ) : (
              <select
                value={listId}
                onChange={(e) => setListId(e.target.value)}
                className="h-11 w-full rounded-xl border border-forge-3 bg-forge-2 px-3 text-parchment-50 focus:border-bronze-400 focus:outline-none"
              >
                {myLists.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name} ({etiqueta(l.faction)})
                  </option>
                ))}
              </select>
            )}
          </div>
          <div>
            <label className="mb-1 block text-xs uppercase text-parchment-300">
              {tx('Ejército rival (resumen)', 'Opposing army (summary)')}
            </label>
            <input
              type="text"
              value={opponent}
              onChange={(e) => setOpponent(e.target.value)}
              placeholder={tx('Ej: caballeros de Bretonia y un trabuquete', 'E.g. Bretonnian knights and a trebuchet')}
              className="h-11 w-full rounded-xl border border-forge-3 bg-forge-2 px-3 text-parchment-50 focus:border-bronze-400 focus:outline-none"
            />
          </div>
        </div>
        <div className="mt-4 flex gap-2">
          <Button
            variant="primary"
            fullWidth
            size="lg"
            disabled={!listId || !opponent.trim()}
            loading={saving}
            onClick={() => onStart({ name, playerListId: listId, opponentArmySummary: opponent })}
          >
            <Swords size={16} /> {tx('Empezar batalla', 'Start battle')}
          </Button>
        </div>
      </Card>
    </div>
  );
}
