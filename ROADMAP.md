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

Pedidas el 2026-12-17, después de usar la app en el celular (olas 13 a 22,
hechas). El orden fue: primero lo que hoy da un dato equivocado, después lo que otras olas necesitan.

### Ola 13 — Textos del reglamento confiables ✅

- [x] **Paréntesis repetidos**: "Orden Cerrado (Orden Cerrado (…". Eran 53 fichas. Corregidos el
  normalizador y los textos; `validate-corpus.ts` corta si vuelve a aparecer uno.
- [x] Retraducir reglas y objetos con DeepSeek. Las 2.547 fichas, ninguna en inglés. El unificador de
  nombres ya no reemplaza por parecido: pisaba traducciones buenas.
- [x] **Que una regla explique qué hace en la batalla.** Una ficha corta muestra abajo, enteras, las
  reglas que nombra su texto, y enlaza las que siguen: "Orden Cerrado" trae "Formación en Orden
  Cerrado" y lleva a "Orden de Combate".
- [x] Distinguir en la búsqueda las reglas de los escenarios y consejos de organización, y mostrar
  primero las reglas.

### Ola 14 — Listas para todos los ejércitos ✅

- [x] **Bug: sumar miniaturas no actualizaba los puntos.** Se guarda el costo por miniatura, y las
  listas viejas se recalculan al abrirlas.
- [x] Los 17 ejércitos del corpus.
- [x] Condiciones de cada ejército según su lista: porcentajes, mínimos y máximos, unidades que
  habilitan a otras, objetos y opciones. Quedan 26 entradas con una condición que controla el
  jugador; la app lo avisa.
- [x] Unidades agrupadas por categoría.
- [x] La tarjeta se agranda con perfil, equipo, opciones y reglas, y cada regla se abre en una ventana.

### Ola 15 — Navegación y marca ✅

- [x] Toda la app usa el estilo visual del Codex: portada, ingreso, ejércitos, batallas, mesas y
  crónicas.
- [x] Un solo escudo, en el encabezado. El club pasó del banner a una ventana del menú.
- [x] Menú de tres líneas en lugar de las pestañas, con todas las secciones, ingresar/salir y el idioma.
- [x] Bola de cristal como ícono del oráculo, que ahora tiene pantalla propia (`/oraculo`).

### Ola 16 — Reglamento en modo libro ✅

- [x] Leer el reglamento de corrido en `/libro`, con índice, capítulo anterior y siguiente, y la página
  impresa de cada regla. Recuerda dónde quedaste y funciona sin señal con lo ya leído.
- [x] Mejor orden: los capítulos van agrupados por tema, y en cada uno las reglas generales van antes
  que las de cada ejército, que se despliegan aparte.
- [x] **Imágenes y diagramas.** 115 figuras en su regla, con el epígrafe en español o en inglés. Se bajan
  con `npm run mirror:images` a `data/images/`, fuera de git: sólo uso local.

### Ola 17 — Favoritos y consultas al oráculo ✅

- [x] Marcar reglas como favoritas. Quedan en el dispositivo, con su filtro en Reglas.
- [x] Elegir hasta 6 reglas y mandarlas al oráculo con un pedido ("¿cómo se combinan?").
- [x] Juntar dudas reales de foros de The Old World, reescritas y con el enlace a su origen, y anotar qué
  regla las responde según el reglamento. Son 13, en `apps/server/src/dudas-de-foros.ts`.
- [x] Probar las respuestas del oráculo a las 13 dudas y a 3 consultas con reglas elegidas.
- [x] El oráculo sigue los enlaces entre reglas y distingue los casos parecidos: un general en dragón
  (llega a "Pesado") y el choque con otra unidad al seguir a un enemigo que cede terreno.

### Ola 18 — Erratas y preguntas frecuentes ✅

Va primero porque puede cambiar lo que dice una regla.

- [x] Bajar el texto de las erratas y la respuesta de las preguntas frecuentes. Hoy sólo están
  los títulos, en las fichas que las enlazan. Respetar `robots.txt` y las pausas del mirror.
- [x] Verificar si los textos de las reglas ya traen las erratas aplicadas, y marcar los que no.
- [x] Traducirlas con el glosario. Las traduce Claude en la sesión, sin gastar saldo de DeepSeek.
- [x] Mostrarlas en su ficha, y que el oráculo las lea y las cite.

**Hecho:** 289 preguntas y 288 erratas. Las fichas ya traían las erratas aplicadas: las que no se
pudieron comparar solas se revisaron por muestreo, y la única que faltaba es la nota del arco de visión
de 90° de "Barded Pegasus", que se lee en su errata. De paso se encontró que faltaban los **139
hechizos** y se sumaron. 10 aclaraciones no tienen ficha propia y se leen sólo en la página general.

### Ola 19 — Oráculo con memoria ✅

- [x] Guardar las consultas con sus respuestas, para volver a leerlas.
- [x] Seguir una consulta: agregar algo a la pregunta original y que el oráculo lo tenga en cuenta.
- [x] Botón para reiniciar y empezar una consulta nueva.
- [x] **Citas completas.** Que toda cita de la respuesta esté en la lista, y que al tocarla se abra la
  regla entera en una ventana. Las consultas quedan en el dispositivo: hasta 40.

### Ola 20 — Reglas más fáciles de leer ✅

- [x] Resaltar lo importante de cada regla: límites, excepciones y números. Es automático, por palabras.
- [x] Viñetas, títulos y tablas como en el original. El perfil de cada arma va en un recuadro.
- [x] Ruta de navegación (breadcrumb) en las fichas: sección, capítulo y regla.
- [x] Que no se vean asteriscos de formato, y que los propios del reglamento digan qué significan.

### Ola 21 — Aspecto y navegación ✅

- [x] Modo claro, en tono crema, con selector en el menú y contraste verificado.
- [x] Escribir el nombre "dobleUno" en toda la app.
- [x] Ejércitos agrupados también al entrar a esa sección, no sólo al armar una lista.
- [x] Sección propia de Favoritos en el menú. Hoy es un filtro dentro de Reglas.

### Ola 22 — App para una sola persona ✅

- [x] **Ingreso.** Se entra directo, sin contraseña, con la cuenta de `USUARIO_UNICO` (`apps/server/.env`).
  Decisión del usuario, sabiendo que cualquiera en el mismo wifi puede ver y cambiar esos datos. En
  producción no se acepta. Para volver a pedir la contraseña, se borra esa línea.
- [x] **Mesas y datos del club.** Fuera del menú y de la portada, sin borrar nada. Vuelven con `CON_CLUB`
  en `apps/web/src/lib/modules.ts`.

### Olas 23 a 28 — App instalable (.apk) con todo adentro ⏳

Pedida el 2026-12-17, para uso propio: los datos y el sistema en el teléfono, sin la computadora. Plan completo
en [`doc/plan/PLAN-APK.md`](doc/plan/PLAN-APK.md).

- [x] **23 — Prueba de que se puede:** .apk firmado, instalado y probado en el teléfono del usuario (2026-12-18),
  oráculo incluido.
- [x] **24 — El reglamento sin señal.** 249 de 249 pedidos del Codex iguales al servidor.
- [x] **25 — Ejércitos y batallas en el teléfono,** con respaldo en un archivo.
- [x] **26 — Oráculo,** sin encontrar menos que hoy: 50 de 58 entre las 5 primeras, igual que el servidor.
- [x] **27 — Crónicas y fotos.**
- [ ] **28 — Terminación:** botón atrás, ícono, arranque y guía hechos
  ([`doc/guias/APK.md`](doc/guias/APK.md)); el .apk pesa 48 MB; falta jugar una partida sólo con el
  teléfono.

### Ola 29 — Moverse por el reglamento ✅

Pedida el 2026-12-18.

- [x] Botón de tres líneas con todos los títulos, en el índice y dentro de cada capítulo, para ir directo a
  uno. Reemplaza "En este capítulo".
- [x] Ruta de navegación fija arriba a la izquierda.
- [x] Buscador fijo debajo de la ruta, que encuentra aunque la palabra esté a medias o mal escrita.
- [x] Reglas separadas de lo informativo: aclaraciones en recuadro de Nota, ambientación ocultable y
  capítulos de guía marcados.
- [x] Erratas y FAQs visibles en cada regla del libro, con lo que cambió respecto del impreso.

### Ola 30 — Consultar al oráculo con la voz ✅

DeepSeek sólo recibe texto: la voz se pasa a texto en el teléfono y la consulta llega igual que escrita,
sin gastar saldo de más.

- [x] Botón de micrófono junto al campo del oráculo: se habla y lo dicho aparece escrito, para revisarlo
  antes de mandar.
- [x] En el .apk, el reconocimiento de voz de Android (`@capacitor-community/speech-recognition` 9.0.0); sin conexión si el teléfono tiene el paquete de español.
- [x] En el navegador, el reconocimiento de Chrome (Web Speech API), para probar en la PC.
- [x] Permiso del micrófono la primera vez; aviso claro si se niega o si no hay reconocimiento disponible.
- [ ] Probar en el teléfono: nombres propios del juego mal transcritos ("Hostigadores", "Liche").

### Ola 31 — Reglamento enlazado y datos a salvo ✅

- [x] Ojo en la barra del reglamento: palabras enlazadas a su regla, un solo nivel, elección en los casos
  dobles.
- [x] Consultas al oráculo y reglas favoritas en el respaldo y recuperadas al reinstalar.
- [x] Flecha para bajar al final de la consulta en el oráculo.
- [x] Enlaces también en las fichas sueltas (`/reglas/:slug`), con el ojo junto a la ruta.

### Oráculo — calidad y velocidad ⏳

Área de trabajo continua, foco `or` (ver CLAUDE.md). Cada cambio de prompt o de parámetros se mide con
`apps/web/scripts/eval-respuestas.ts` y deja una fila en [`doc/qa/historial-oraculo.md`](doc/qa/historial-oraculo.md).

- [x] Prompt v0.2: reglas sólo desde las fichas del contexto, 4 fases, cómo encadenar fichas (2026-12-18).
- [x] Respuesta sin razonamiento: 3,0 s contra 7,0 s, mismos aciertos (2026-12-19).
- [x] Prompt v0.3: análisis breve oculto, para que el veredicto no se dé vuelta (2026-12-19).
- [x] Modo debug en Configuración y `/debug`: tiempos, tokens, fichas y errores; registro copiable.
- [x] Saldo de la clave de DeepSeek en el menú.
- [ ] Probar en el teléfono con el modo debug y traer registros reales (el .apk del 2026-12-18 ya lo trae).
- [ ] Afirmaciones sin respaldo: en 1 de 16 respuestas dio por hecho que el Tanque de Vapor tiene Pesado sin
  ficha que lo diga. Sumar casos así al eval y ajustar el prompt.
- [ ] Contexto más chico: entran aclaraciones que no vienen al caso (visto en `/debug`). Subir el umbral o
  limitarlas a las de fichas elegidas, y medir.
- [ ] Mostrar la respuesta mientras se escribe (streaming). Probar si DeepSeek lo permite desde el
  teléfono sin el HTTP nativo de Capacitor.
- [ ] Calculadoras en código para lo numérico (impactar, herir, salvaciones, disipación, resultado del
  combate): el código hace la cuenta y el oráculo interpreta.
- [ ] Los tests en vivo de `apps/server/src/prompts/__tests__/system.test.ts` preguntan sin fichas, como en la
  v0.1: reescribirlos con contexto o reemplazarlos por el eval.

### Idea a evaluar — Consultar al oráculo con una foto 💡

Fuera de las olas 13 a 22: no se implementa sin decisión del usuario.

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
