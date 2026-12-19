/**
 * El Codex sin servidor: las mismas respuestas que apps/server/src/routes/rules.ts,
 * calculadas sobre el reglamento en memoria. El test `codex.local.test.ts`
 * compara las dos versiones; si una cambia, hay que cambiar la otra.
 */
import {
  CAPITULOS_DE_GUIA,
  ejercitoDe,
  esEjercito,
  FAMILIAS_COMUNES,
  LARGO_DE_REGLA_CORTA,
  slugDe,
  validarLista,
  type List,
  type ListaDeEjercito,
  type ObjetoDeEjercito,
  type ResultadoDeLista,
} from '@dobleuno/shared';
import { buscar, fichasBuscables, indexar as indexarBusqueda, type Indice } from '@dobleuno/shared/buscador';
import { sinAcentos, type Idioma } from '@dobleuno/shared/texto';
import { composicionDe, enlazarReglas, indexarReglas, type IndiceDeReglas } from '@dobleuno/shared/unidades';

import {
  reglamento,
  type FilaAclaracion,
  type FilaObjeto,
  type FilaRegla,
  type FilaUnidad,
  type Reglamento,
} from './reglamento.js';
import { ErrorLocal, NoEncontrado, type Consulta } from './errores.js';

// ─── Ayudas ──────────────────────────────────────────────────────────────

/** `sinAcentos`, del lado de la base: sólo para ordenar por nombre. */
function plano(texto: string): string {
  const de = 'áàâäéèêëíìîïóòôöúùûüñç';
  const a = 'aaaaeeeeiiiioooouuuunc';
  let r = '';
  for (const ch of texto.toLowerCase()) {
    const i = de.indexOf(ch);
    r += i >= 0 ? a[i] : ch;
  }
  return r;
}

/** La base ordena por bytes (C.UTF-8): `<` hace lo mismo. */
const comparar = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

function idiomaDe(q: Consulta): Idioma {
  return q.lang === 'en' ? 'en' : 'es';
}

function paginar<T>(filas: T[], q: Consulta): { page: number; limit: number; filas: T[] } {
  const page = Math.max(1, Number.parseInt(q.page ?? '1', 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(q.limit ?? '30', 10) || 30));
  return { page, limit, filas: filas.slice((page - 1) * limit, page * limit) };
}

function termino(q?: string): string | undefined {
  const t = q?.trim();
  return t ? sinAcentos(t) : undefined;
}

/** El filtro de texto libre: busca en nombre y cuerpo, en los dos idiomas. */
function contiene(fila: { searchText: string | null }, t?: string): boolean {
  return !t || (fila.searchText ?? '').includes(t);
}

interface Nombres {
  en: string;
  es: string | null;
}

/** Nombre exacto, empieza con, contiene, y el resto. Después, alfabético. */
function orden<T extends { id: string }>(nombres: (f: T) => Nombres, lang: Idioma, q?: string, previo?: (f: T) => number) {
  const t = termino(q);
  const grupo = (n: string): number => {
    const p = plano(n);
    if (!t) return 0;
    if (p === t) return 0;
    if (p.startsWith(t)) return 1;
    if (p.includes(t)) return 2;
    return 3;
  };
  const clave = (f: T) => {
    const n = nombres(f);
    const id = (f as { id: string }).id;
    return {
      previo: previo ? previo(f) : 0,
      grupo: t ? Math.min(grupo(n.en), grupo(n.es ?? '')) : 0,
      alfa: plano(lang === 'es' ? (n.es ?? n.en) : n.en),
      id,
    };
  };
  return (a: T, b: T): number => {
    const ka = clave(a);
    const kb = clave(b);
    return ka.previo - kb.previo || ka.grupo - kb.grupo || comparar(ka.alfa, kb.alfa) || comparar(ka.id, kb.id);
  };
}

const nombresRegla = (r: FilaRegla): Nombres => ({ en: r.name, es: r.nameEs });
const nombresObjeto = (r: FilaObjeto): Nombres => ({ en: r.name, es: r.nameEs });
const nombresUnidad = (r: FilaUnidad): Nombres => ({ en: r.name, es: r.es?.name ?? null });

/** Lo que se juega antes que los escenarios y los consejos, salvo que se busque uno por nombre. */
function ordenReglas(lang: Idioma, q?: string) {
  const t = termino(q);
  const guia = (r: FilaRegla): number => {
    if (!t) return 0;
    if (plano(r.name) === t || plano(r.nameEs ?? '') === t) return 0;
    return CAPITULOS_DE_GUIA.includes(r.ruleType) ? 2 : 1;
  };
  return orden(nombresRegla, lang, q, guia);
}

/** Las erratas y preguntas oficiales que hablan de una ficha. */
function aclaracionesDe(rg: Reglamento, id: string): Array<Omit<FilaAclaracion, 'searchText' | 'refs'>> {
  return [...(rg.aclaracionesDe.get(id) ?? [])]
    .sort(
      (a, b) =>
        comparar(a.kind, b.kind) || comparar(a.document, b.document) || a.sortOrder - b.sortOrder,
    )
    .map(({ searchText: _, refs: __, ...resto }) => resto);
}

function contar<T>(filas: T[], clave: (f: T) => string): Array<{ valor: string; count: number }> {
  const m = new Map<string, number>();
  for (const f of filas) {
    const v = clave(f);
    m.set(v, (m.get(v) ?? 0) + 1);
  }
  return [...m].map(([valor, count]) => ({ valor, count })).sort((a, b) => comparar(a.valor, b.valor));
}

// ─── Reglas ──────────────────────────────────────────────────────────────

export async function secciones() {
  const rg = await reglamento();
  return {
    sections: contar(rg.specialRules, (r) => r.ruleType)
      .filter((s) => s.valor)
      .map((s) => ({ section: s.valor, count: s.count })),
  };
}

export async function reglas(q: Consulta) {
  const rg = await reglamento();
  const t = termino(q.q);
  const filas = rg.specialRules
    .filter((r) => contiene(r, t) && (!q.section || r.ruleType === q.section))
    .sort(ordenReglas(idiomaDe(q), q.q));
  const p = paginar(filas, q);
  return { total: filas.length, page: p.page, limit: p.limit, rules: p.filas };
}

const MAX_DESARROLLADAS = 3;

export async function regla(slug: string) {
  const rg = await reglamento();
  const r = rg.reglaPorSlug.get(slug) ?? rg.reglaPorId.get(slug);
  if (!r) throw new NoEncontrado('Rule not found');
  const corta = r.description.length < LARGO_DE_REGLA_CORTA;
  const desarrollan = corta ? r.links.slice(0, MAX_DESARROLLADAS) : [];
  const citadas = [...new Set([...r.links, ...r.related])];
  const fichas = new Map(
    citadas.map((s) => rg.reglaPorSlug.get(s)).filter((f) => f !== undefined).map((f) => [f.slug, f] as const),
  );
  const enteras = desarrollan.map((s) => fichas.get(s)).filter((f) => f !== undefined);
  const siguientes = [
    ...new Set(
      enteras.flatMap((f) => [...f.related, ...f.links]).filter((s) => !fichas.has(s) && s !== r.slug),
    ),
  ];
  const deSeguido = siguientes
    .map((s) => rg.reglaPorSlug.get(s))
    .filter((f) => f !== undefined)
    .map(({ slug: s, name, nameEs }) => ({ slug: s, name, nameEs }));
  return {
    ...r,
    rulings: aclaracionesDe(rg, r.id),
    enlaces: r.links
      .filter((s) => s !== r.slug)
      .map((s) => fichas.get(s))
      .filter((f) => f !== undefined)
      .map(({ slug: s, name, nameEs, ruleType }) => ({ slug: s, name, nameEs, ruleType })),
    relatedRules: [
      ...citadas
        .filter((s) => !desarrollan.includes(s))
        .map((s) => fichas.get(s))
        .filter((f) => f !== undefined)
        .map(({ slug: s, name, nameEs }) => ({ slug: s, name, nameEs })),
      ...deSeguido,
    ],
    explainedBy: enteras.map(({ slug: s, name, nameEs, description, descriptionEs, ruleType, figures, format }) => ({
      slug: s,
      name,
      nameEs,
      description,
      descriptionEs,
      ruleType,
      figures,
      format,
    })),
  };
}

export async function capitulo(chapter: string) {
  const rg = await reglamento();
  const filas = rg.specialRules
    .filter((r) => r.ruleType === chapter)
    .sort(
      (a, b) =>
        // La base pone los null al final en un orden ascendente.
        (a.bookOrder ?? Number.POSITIVE_INFINITY) - (b.bookOrder ?? Number.POSITIVE_INFINITY) ||
        comparar(a.name, b.name),
    )
    .map(({ searchText: _, ...resto }) => ({
      ...resto,
      rulings: aclaracionesDe(rg, resto.id),
      enlaces: resto.links.flatMap((s) => {
        const d = rg.reglaPorSlug.get(s);
        return d && s !== resto.slug ? [{ slug: s, name: d.name, nameEs: d.nameEs, ruleType: d.ruleType }] : [];
      }),
    }));
  if (filas.length === 0) throw new NoEncontrado('Chapter not found');
  return { chapter, rules: filas };
}

// ─── Objetos mágicos ─────────────────────────────────────────────────────

export async function tiposDeObjeto() {
  const rg = await reglamento();
  return {
    types: contar(rg.magicItems, (o) => o.type)
      .filter((t) => t.valor)
      .map((t) => ({ type: t.valor, count: t.count })),
  };
}

export async function objetos(q: Consulta) {
  const rg = await reglamento();
  const t = termino(q.q);
  const filas = rg.magicItems
    .filter(
      (o) =>
        contiene(o, t) && (!q.type || o.type === q.type) && (!q.family || o.itemTypes.includes(q.family)),
    )
    .sort(orden(nombresObjeto, idiomaDe(q), q.q));
  const p = paginar(filas, q);
  return { total: filas.length, page: p.page, limit: p.limit, items: p.filas };
}

export async function objeto(slug: string) {
  const rg = await reglamento();
  const o = rg.objetoPorSlug.get(slug) ?? rg.objetoPorId.get(slug);
  if (!o) throw new NoEncontrado('Item not found');
  return { ...o, rulings: aclaracionesDe(rg, o.id) };
}

// ─── Unidades y ejércitos ────────────────────────────────────────────────

let indiceDeReglas: { indice: IndiceDeReglas; slugs: Set<string> } | null = null;

function enlaces(rg: Reglamento) {
  indiceDeReglas ??= {
    indice: indexarReglas(rg.specialRules),
    slugs: new Set(rg.specialRules.map((r) => r.slug)),
  };
  return indiceDeReglas;
}

function conEnlaces(rg: Reglamento, filas: FilaUnidad[]) {
  const { indice, slugs } = enlaces(rg);
  return filas.map((u) => ({
    ...u,
    rules: enlazarReglas(u.specialRules, u.associations, indice, slugs),
    armyList: composicionDe(u.associations, slugs),
  }));
}

export async function ejercitos() {
  const rg = await reglamento();
  return {
    armies: [...rg.armyLists].sort((a, b) => comparar(a.army, b.army)).map(({ army, name }) => ({ army, name })),
  };
}

interface Ejercito {
  lista: ListaDeEjercito;
  unidades: FilaUnidad[];
  objetos: ObjetoDeEjercito[];
}

export async function cargarEjercito(faccion: string): Promise<Ejercito | null> {
  const rg = await reglamento();
  const army = ejercitoDe(faccion);
  const fila = rg.armyLists.find((a) => a.army === army);
  if (!fila) return null;
  const enLista = new Set(fila.data.categorias.flatMap((c) => c.entradas.flatMap((e) => e.unidades)));
  return {
    lista: fila.data,
    unidades: rg.units.filter(
      (u) =>
        (enLista.has(u.slug) || u.associations.includes(army)) &&
        (enLista.has(u.slug) || u.unitCategory === 'Named Character'),
    ),
    objetos: rg.magicItems
      .filter((o) => o.associations.includes(army) || FAMILIAS_COMUNES.some((f) => o.itemTypes.includes(f)))
      .map((o) => ({
        slug: o.slug,
        name: o.name,
        nameEs: o.nameEs,
        type: o.type,
        cost: o.cost,
        itemTypes: o.itemTypes,
        comun: /extremely common/i.test(o.description),
      })),
  };
}

export async function ejercito(army: string) {
  const rg = await reglamento();
  const e = await cargarEjercito(army);
  if (!e) throw new NoEncontrado('Army not found');
  return { army: e.lista.ejercito, list: e.lista, units: conEnlaces(rg, e.unidades), items: e.objetos };
}

/** Juzga una lista guardada. null = ese ejército no está en el reglamento. */
export async function juzgarLista(list: List): Promise<ResultadoDeLista | null> {
  const rg = await reglamento();
  const e = await cargarEjercito(list.faction);
  if (!e) return null;
  const datos = new Map(e.unidades.map((u) => [u.slug, u]));
  for (const s of list.units.map(slugDe)) {
    const u = rg.unidadPorSlug.get(s);
    if (!datos.has(s) && u) datos.set(s, u);
  }
  return validarLista(list, e.lista, datos, new Map(e.objetos.map((o) => [o.slug, o])));
}

export async function facetasDeUnidades() {
  const rg = await reglamento();
  const conValor = (m: Array<{ valor: string; count: number }>) => m.map(({ valor, count }) => ({ value: valor, count }));
  return {
    total: rg.units.length,
    armies: conValor(
      contar(
        rg.units.flatMap((u) => u.associations.filter(esEjercito)),
        (a) => a,
      ),
    ),
    categories: conValor(contar(rg.units.filter((u) => u.unitCategory), (u) => u.unitCategory)),
  };
}

export async function unidades(q: Consulta) {
  const rg = await reglamento();
  const t = termino(q.q);
  const ids = q.ids ? new Set(q.ids.split(',').filter(Boolean).slice(0, 100)) : null;
  const filas = rg.units
    .filter(
      (u) =>
        contiene(u, t) &&
        (!q.army || u.army === q.army) &&
        (!q.association || u.associations.includes(q.association)) &&
        (!ids || ids.has(u.id)) &&
        (!q.category || u.unitCategory === q.category),
    )
    .sort(orden(nombresUnidad, idiomaDe(q), q.q));
  const p = paginar(filas, q);
  return {
    total: filas.length,
    page: p.page,
    limit: p.limit,
    count: p.filas.length,
    units: conEnlaces(rg, p.filas),
  };
}

export async function unidad(id: string) {
  const rg = await reglamento();
  const u = rg.unidadPorId.get(id) ?? rg.unidadPorSlug.get(id);
  if (!u) throw new NoEncontrado('Unit not found');
  return { ...conEnlaces(rg, [u])[0], rulings: aclaracionesDe(rg, u.id) };
}

// ─── Erratas y preguntas frecuentes ─────────────────────────────────────

export async function aclaraciones(q: Consulta) {
  const rg = await reglamento();
  const palabras = (q.q ?? '').split(/\s+/).map(termino).filter((p) => p !== undefined);
  const kind = q.kind === 'faq' || q.kind === 'errata' ? q.kind : undefined;
  const filas = rg.rulings
    .filter((a) => palabras.every((p) => contiene(a, p)) && (!kind || a.kind === kind))
    .sort(
      (a, b) => comparar(a.document, b.document) || a.sortOrder - b.sortOrder || comparar(a.id, b.id),
    )
    .map(({ searchText: _, ...resto }) => resto);
  const p = paginar(filas, q);
  return { total: filas.length, page: p.page, limit: p.limit, rulings: p.filas };
}

export async function estadisticas() {
  const rg = await reglamento();
  return {
    units: rg.units.length,
    rules: rg.specialRules.length,
    items: rg.magicItems.length,
    rulesTranslated: rg.specialRules.filter((r) => r.descriptionEs !== null).length,
    itemsTranslated: rg.magicItems.filter((o) => o.descriptionEs !== null).length,
    unitsTranslated: rg.units.filter((u) => u.es !== null).length,
  };
}

// ─── Buscador del reglamento ─────────────────────────────────────────────

let indiceDeBusqueda: Indice | null = null;

/** Lo mismo que `GET /api/buscar` del servidor: el mismo código, sobre el paquete. */
export async function buscarFichas(q: Consulta) {
  const texto = (q.q ?? '').trim().slice(0, 120);
  if (!texto) throw new ErrorLocal(400, 'Bad request');
  const rg = await reglamento();
  indiceDeBusqueda ??= indexarBusqueda(
    fichasBuscables({ reglas: rg.specialRules, objetos: rg.magicItems, unidades: rg.units }),
  );
  const limite = Math.min(50, Math.max(1, Number.parseInt(q.limit ?? '30', 10) || 30));
  return { results: buscar(indiceDeBusqueda, texto, limite) };
}
