# Dobleuno — Roadmap

> Roadmap vivo. Se actualiza al cerrar cada ola. Última: 2026-12-17 (v2.2.0).
>
> **Mapa de módulos visibles:** [`MODULES.md`](doc/MODULES.md). El "qué ve el usuario" vive ahí. Este doc es el "qué se construye" (técnico).

## Estado actual

**Ola 9 — Mesas** ✅ cerrada (v1.0.0). **Ola 10 — Crónicas** ✅ cerrada (v1.1.0).
**Ola 11 — Codex en React** ✅ cerrada (v1.2.0).
**Ola 12 — Deploy consolidado** ✅ cerrada (v2.0.0). Con el roadmap original completo, lo que sigue
se decide con el proyecto andando, no desde el plan de julio.

**v2.2.0 (2026-12-17):** el Codex se diseña primero para celular y suma las 577 unidades, con perfil,
reglas enlazadas y opciones. El oráculo entiende preguntas que describen un efecto sin nombrar la
regla. Lo que sigue está en [Próximas olas](#próximas-olas).

**v2.1.0 (2026-12-16), con el trabajo del 14 al 19 de septiembre:** el corpus se tradujo y se verificó contra
Postgres real, y el retrieval del oráculo pasó de **0/15 a 9/15** en recall@5 — antes devolvía ruido
con HTTP 200. Los dos arreglos salieron de medir algo que hasta entonces nadie medía: leer 20
entradas traducidas a ojo, y `eval-retrieval.ts`. Ver CHANGELOG y `doc/arch/status-salud.md`.

El release v1.0.0 se cerró el 2026-09-13, arrastrando también trabajo temprano de Olas 10–11 que
estaba en el árbol sin commitear (Home cream editorial y SPA fallback del server). Ver CHANGELOG.

**Decisión vigente (2026-12-16): uso privado, sin publicar.** El Codex muestra el texto completo de
las reglas de Games Workshop y no hay permiso para publicarlo. Las condiciones y lo que haría falta
para abrirla a un club están en [`doc/legal/`](doc/legal/ANALISIS-LICENCIAS-COMPLIANCE.md).

### Ola 0.6 — UI v2 + Branding IA (post-v0.8.0, pre-Ola 8)

✅ cerrada 2026-07-10. Después de cerrar Ola 7.1 y antes de planificar Fase 2, replanificamos con el usuario:

- Portal Astro recibió un rebrand visual completo: 2 pieles (Cartógrafo + Codex) × 2 modos (light/dark), 5 páginas escritas (home, /reglas, /reglas/[slug], /items, /items/[slug], /sobre), Base layout con skin prop + FOUC-safe pre-paint + mode toggle.
- Brand kit generado con Matrix MiniMax: 3 escudos (heraldic-dark, illuminated, cartography-engraved) + 3 hero backgrounds (cartografo, codex, armybuilder-dark) + 1 escena ambient (battle-council) + 2 tiles (iron-plate, leather-tome). Aplicado a portal + login + cards del armybuilder.
- Branding persistido en `apps/web/public/brand/` (servido desde Vite) y replicado en `portal/public/brand/` (servido desde Astro).
- Fix de regresión: la regla `.grain { opacity }` se aplicaba al body entero, dejando texto fantasma. Migrada a `body::before { position: fixed }` para afectar solo el fondo.
- Skill `windows-shell` creada en el agente (`~/.mavis/agents/mavis/skills/windows-shell/SKILL.md`) con tabla de ConsoleColor, codificación PowerShell, y atajos.

## Olas

| # | Ola | Estado | Días planeados | Entregable | Tag |
|---|---|---|---|---|---|
| 0 | Decisiones | ✅ Cerrado | 1 | PLAN.md + decisiones locked | — |
| 0.5 | Prompt v1 | ✅ Cerrado | 1-2 | System prompt + suite de regresión con DeepSeek | v0.1.0 |
| 0.6 | UI v2 + Branding IA | ✅ Cerrado | 1 | Portal rebrand + brand kit generado | v0.8.1 |
| 1 | Foundation | ✅ Cerrado | 5 | Monorepo, PWA installable, auth, dark mode brand | v0.2.0 |
| 2 | KB local | ✅ Cerrado | 5 | Mirror tow.whfb.app + parser + búsqueda offline Empire+Bretonia | v0.3.0 |
| 3 | List builder | ✅ Cerrado | 7 | UI lista + validación composición + save/load + export | v0.4.0 |
| 4 | Battle tracker | ✅ Cerrado | 7 | 6 fases + combat resolver + post-game + Monte Carlo | v0.5.0 |
| 5 | Rules oracle (RAG) | ✅ Cerrado | 5 | pgvector + embeddings + /api/ask + citation enforcement | v0.6.0 |
| 6 | Polish + deploy | ✅ Cerrado | 5 | Dockerfile multi-stage + docker-compose pgvector + deploy guide | v0.7.0 |
| 7.1 | KB sync admin (post-MVP) | ✅ Cerrado | 1-2 | `/api/admin/kb/sync` background + kb-ingest + cache docker + is_admin | v0.8.0 |
| **8** | **Home del club + shell con tabs** | ✅ Cerrado | 2-3 | Landing pública con info del club + TabShell con tabs (Codex/Ejércitos/Mesas/Crónicas) | v0.9.0 |
| **9** | **Mesas (calendar multi-mesa)** | ✅ Cerrado | 3-4 | API + UI admin + UI jugador + roles + anti-doble-booking | v1.0.0 |
| **10** | **Crónicas (galería + AI stories)** | ✅ Cerrado | 3-4 | Upload fotos + DeepSeek story-gen + galería con visibilidad | v1.1.0 |
| **11** | **Codex en React** | ✅ Cerrado | 2-3 | Pipeline arreglado (3124 entradas reales) + Codex React con piel propia + `noindex` + portal retirado | v1.2.0 |
| **12** | **Deploy consolidado** | ✅ Cerrado | 2-3 | Un contenedor sirve API + cliente · imagen verificada en CI · config de producción endurecida | v2.0.0 |
| 7+ | Fase 2 | ⏳ Diferido | +3-4 sem | Historial, stats agregadas, coaching, +facciones, multiplayer | — |

## Próximas olas

Pedidas el 2026-12-17, después de usar la app en el celular. El orden es una propuesta: primero lo
que hoy da un dato equivocado, después lo que otras olas necesitan.

### Ola 13 — Textos del reglamento confiables ⏳

- [ ] **Paréntesis repetidos**: "Orden Cerrado (Orden Cerrado (…". Afecta al menos a 53 fichas. Viene
  de pasar el glosario varias veces sobre el mismo texto: corregir `normalizar-glosario.ts` para que
  repetirlo no cambie nada, y que `validate-corpus.ts` corte si encuentra uno.
- [ ] Retraducir reglas y objetos con DeepSeek. Depende de cargar saldo (previsto para el
  2026-12-18) y del punto anterior.
- [ ] **Que una regla explique qué hace en la batalla.** "Orden Cerrado" abre la ficha de la regla
  especial, que es una línea; el efecto está en "Formación en Orden Cerrado" y "Orden de Combate".
  La ficha corta tiene que mostrar o enlazar la que desarrolla la regla. Hay 277 fichas de menos de
  130 caracteres para revisar; muchas son cortas con razón.
- [ ] Distinguir en la búsqueda las reglas de los textos de ambientación y consejos, y mostrar
  primero las reglas.

### Ola 14 — Listas para todos los ejércitos ⏳

- [ ] **Bug: sumar miniaturas no actualiza los puntos.** `UnitRow` cambia la cantidad y deja el costo
  inicial. Es chico: se puede adelantar.
- [ ] Todos los ejércitos; hoy sólo Imperio y Bretonia. El corpus trae 17 listas `*-army-list`.
- [ ] Condiciones de cada ejército según su lista: porcentajes por categoría, mínimos y máximos,
  unidades que habilitan a otras, objetos y opciones permitidos.
- [ ] Elegir unidades agrupadas por categoría (personajes, básicas, especiales, singulares…) en vez
  de una sola lista alfabética. La categoría sale de las mismas listas de ejército.
- [ ] Al tocar una unidad, la tarjeta se agranda con perfil, equipo, opciones y reglas. Cada regla se
  abre en una ventana, sin salir de la lista.

### Ola 15 — Navegación y marca ⏳

- [ ] La app con cuenta usa el estilo visual del Codex; hoy al ingresar parece otra app.
- [ ] Sacar el escudo duplicado: lo muestran el encabezado y el banner del club.
- [ ] Menú de tres líneas en lugar de las pestañas, con todas las secciones, ingresar/salir y la
  configuración general (idioma incluido).
- [ ] Bola de cristal como ícono del oráculo, en todos los lugares donde aparece.

### Ola 16 — Reglamento en modo libro ⏳

- [ ] Leer el reglamento de corrido, con índice y el orden del libro. El origen trae página y orden de
  cada regla (`pageReference`, `order`); `order` todavía no pasa por el parser.
- [ ] Mejorar ese orden donde ayude a encontrar algo, sin perder la referencia a la página.
- [ ] **Imágenes y diagramas.** Las páginas ya bajadas enlazan 116 imágenes, y hay 46 menciones a
  figuras que hoy no se ven. Falta bajarlas y ubicarlas en su regla. Son material de Games Workshop:
  sólo uso local, en `data/` (fuera de git), como el resto del corpus.

### Ola 17 — Favoritos y consultas al oráculo ⏳

- [ ] Marcar reglas como favoritas.
- [ ] Elegir una o varias reglas y mandarlas al oráculo con un pedido ("¿cómo se combinan?").
- [ ] Practicar con dudas reales de foros de The Old World: juntar las preguntas, reescritas con
  palabras propias y con el enlace a su origen, anotar qué regla las responde según el reglamento y
  sumarlas a `eval-retrieval.ts`. Juntarlas no necesita saldo; probar las respuestas, sí.

### Idea a evaluar — Consultar al oráculo con una foto 💡

Fuera de las olas 13 a 17: no se implementa sin decisión del usuario.

- [ ] Sacarle una foto a la mesa y preguntar sobre esa situación. Primero, confirmar si el modelo de
  DeepSeek que usamos acepta imágenes.
- [ ] Si no acepta: otro modelo describe la foto, el jugador corrige esa descripción y DeepSeek
  responde con el reglamento. Pide otra clave, otro costo y avisar a quién se manda la foto.
- [ ] Límite a probar: una foto no da distancias ni ángulos confiables, y muchas dudas dependen de eso.

## Métricas acumuladas (al 2026-09-19, post-v2.0.0)

| Métrica | Valor |
|---|---|
| Tests | 275 (196 server + 33 web + 46 `scripts/`) + 11 live skip |
| CI | 2 jobs: `test` (lint → typecheck → migraciones → tests → builds → bundle) y `docker` (imagen → compose → smoke → SQL) |
| Lint errors | 0 |
| Typecheck errors | 0 |
| Bundle web (main gzipped) | 180KB + vendor 53KB |
| Bundle BattleEdit (gzipped) | 3.72KB |
| Bundle codex-api (gzipped) | 34.54KB (incluye Dexie y el OraclePanel) |
| PWA precache | 565KB, 33 entries (offline-first funcional) |
| Corpus | 1796 reglas · 751 items · 577 unidades (3124 páginas bajadas, 0 fallidas) |
| Traducción | 1796 reglas, 751 items y 577 unidades en español rioplatense. La app se usa en español o en inglés, y `/sobre` declara los números |
| Glosario del corpus | Cada regla tiene UN nombre en todas las fichas que la citan (antes tenía hasta cinco). "Flaming Attacks": 89 de 93 citas coherentes, contra 4 de 31 antes del normalizador. 362 perfiles de arma y 7 de hechizo con una sola forma de etiqueta |
| Chunks en KB seed | 3700 (1 por regla, 1 por item, 1-2 por unidad), los 3700 con `embedding_vec`. Verificado contra Postgres real (WSL), no sólo contra el exit code del seed |
| Retrieval del oráculo | recall@5 **35-36/41**, recall@8 36-37/41 — tres corridas del 2026-12-16 con `apps/server/src/eval-retrieval.ts`. Por forma de pregunta: nombre exacto 6/6, pregunta en prosa 5/5, efecto sin nombrar la regla **19-20/24**, items y unidades 5/6. Sin el LLM, 18/41 |
| Endpoints API | `/api/health` (+ `/ready`), `/api/auth`, `/api/lists`, `/api/battles`, `/api/ask`, `/api/admin/kb/{sync,status,logs}`, `/api/club`, `/api/mesas`, `/api/sesiones`, `/api/mis-reservas`, `/api/cronicas` (+ `/fotos`, `/generar`), `/api/media/cronicas`, `/api/rules` (+ `/sections`, `/:slug`), `/api/items` (+ `/types`, `/:slug`), `/api/units` (+ `/:id`), `/api/kb/{search,stats}`, `/api` (account) |
| DB tables | `user`, `session`, `account`, `verification`, `lists`, `battles`, `units`, `special_rules`, `magic_items`, `scenarios`, `ingest_log`, `kb_chunks` (+ columna `users.is_admin` en v0.8.0, + `club_info` en v0.9.0, + `mesas`, `sesiones`, `reservas` en v1.0.0, + `cronicas`, `cronica_fotos` en v1.1.0; `units`/`special_rules`/`magic_items` recreadas con taxonomía en texto libre + `name_es`/`description_es` en v1.2.0; `kb_chunks.tsv` generada + índice GIN post-v2.0.0, fuera del journal de Drizzle) |
| Mirror KB | Volumen `dobleuno-kbdata`. El sync por endpoint no funciona en la imagen de producción (v2.0.0): el corpus se copia al volumen, ver deploy.md |
| Imagen | Un contenedor sirve API + cliente, mismo origen. Verificada en CI, nunca en un servidor real |
| Brand kit | 9 piezas de arte en `apps/web/public/brand/` (~17 MB; la copia del portal se retiró en la Ola 11) |

## Referencias

- [`doc/MODULES.md`](doc/MODULES.md) — mapa de módulos visibles (Codex/Ejércitos/Mesas/Crónicas)
- `doc/plan/PLAN.md` — plan de alto nivel
- `doc/plan/PLAN-OLEADAS.md` — brief por ola (olas 0.5–7.1)
- `doc/arch/` — ADRs (incluye ADR-005 LLM provider)
- `doc/mecanicas/` — mecánicas TOW
- `doc/guias/deploy.md` — guía de deploy Hetzner + Cloudflare + volumen kbdata (v0.8.0+)
- `doc/Sources.md` — atribución tow.whfb.app
