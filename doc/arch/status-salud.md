# Estado de salud — Dobleuno

Generado por `/CBP` (fase `/salud`). Última corrida: 2026-09-19, post-v2.0.0.

---

## Resumen

| Área | Estado | Detalle |
|---|---|---|
| Estructura | ✅ | `doc/` completo (arch, guias, mecanicas, plan, qa, legal) + ROADMAP y CHANGELOG en raíz |
| Links | ✅ | 0 links markdown relativos rotos en `doc/**` y la raíz |
| INDEX | ✅ | Todos los archivos catalogados existen en disco |
| Versión Diligencia | ✅ | Proyecto v4.3.1 == global v4.3.1 |
| Shell global | ✅ | shell-lock 45/45 sin cambios; `PENDING.md` vacío |
| Tests | ✅ | 183 server + 33 web + 46 `scripts/` = 262, 11 live skip |
| Lint | ✅ | 0 errores, 0 warnings (`--max-warnings=0`) |
| Typecheck | ✅ | 0 errores en los 3 workspaces |
| CI | ✅ | Dos jobs verdes: `test` y `docker` (build de la imagen + compose + smoke + SQL contra la base del contenedor) |
| Temporales | ✅ | 0 versionados; los `.log` y `nppBackup/` locales están gitignored |
| Working tree | ✅ | Limpio, sincronizado con `origin/main` |
| Corpus en Postgres | ✅ | Verificado local: 1796 reglas · 751 items · 577 unidades · 3700 chunks, con `embedding_vec` poblado en los 3700 |
| Corpus traducido | ✅ | 1795/1796 reglas y 751/751 items en español. Las 577 unidades quedan en inglés por diseño, y `/sobre` lo dice con esos números |
| Retrieval del oráculo | ✅ | recall@5 35-36/41 en tres corridas (2026-12-16). Nombre exacto 6/6, pregunta en prosa 5/5, efecto sin nombrar la regla 19-20/24, items y unidades 5/6. Sin LLM: 18/41. Medido por `apps/server/src/eval-retrieval.ts` |
| Imagen Docker | ✅ | Construye, levanta y pasa el smoke — en CI. Nunca se probó en un servidor real |
| Config de producción | ✅ | Un deploy mal configurado no arranca y dice qué falta |
| `scripts/` | ✅ | Entra a lint y typecheck desde v2.0.0 |

## Gaps documentales

| Gap | Severidad | Nota |
|---|---|---|
| ADRs 001–004 no existen | P3 | La numeración arranca en ADR-005; las decisiones previas viven en `doc/plan/PLAN.md` (D1–D14) |
| `bugs.md` e `incidentes.md` vacíos | P3 | Inicializados desde el template, sin entradas propias todavía |
| `doc/plan/PLAN.md` y `PLAN-OLEADAS.md` describen el portal Astro | P3 | Son registro histórico, no estado actual. Se dejan como están a propósito: reescribir un plan viejo borra el contexto de por qué se decidió lo que se decidió |

## Deuda técnica conocida

| Item | Severidad | Nota |
|---|---|---|
| El oráculo falla en algunas preguntas ambiguas | P2 | Era el P1 "no entiende lo que no sabés nombrar" (0/4). Desde el 2026-12-16 DeepSeek elige las reglas por nombre antes de buscar: 19-20 de 24 preguntas por efecto. Las que siguen fallando describen algo que cumplen varias reglas ("volver a tirar un chequeo de liderazgo" → Veteran). El medidor evalúa si encuentra la regla, no si la respuesta es correcta |
| **La imagen nunca se probó fuera de CI** | **P1** | No hay Docker en la máquina del autor y esta ola no incluyó un servidor real. CI construye, levanta el compose y verifica cinco endpoints más dos consultas SQL — pero un runner no es un VPS con reverse proxy, TLS y un volumen que ya existía |
| El entorno local de Postgres no es reproducible | P2 | Sin Docker, la base corre como `postgresql-16` + `postgresql-16-pgvector` en WSL/Ubuntu, instalada a mano. Y WSL apaga la distro cuando no queda ningún proceso, llevándose Postgres puesto: hay que sostenerla con un proceso vivo mientras se trabaja |
| Restos de la traducción automática | P3 | Cuatro cosas que sólo se ven leyendo, ninguna bloqueante: 1 regla que no entra en el presupuesto de tokens ni de a una y queda en inglés; 3 perfiles donde el modelo disolvió la etiqueta dentro del valor ("Cuerpo a cuerpo, Strength S+2, AP -2"); errores de concordancia sueltos ("el mayor Fuerza de unidad"); y el modelo no fue consistente sobre qué nombres de item traducir (*Rune of Spellbreaking* sí, *Antlers of the Great Hunt* no) — eso último es decisión de glosario, no bug, y el normalizador no lo toca porque toma el título de la ficha como autoridad |
| Sin deploy automático ni registry | P3 | Decisión de alcance de la Ola 12: la ola entregó "desplegable y probado", no CD. El deploy es `git pull && docker compose up -d --build` |
| Sin monitoreo ni alerting | P3 | `deploy.md` sugiere un cron con curl a `/api/health/ready`; no hay nada montado |
| Sin escalado horizontal | P3 | El mutex de `kb-sync` y el job queue son in-memory: dos réplicas se pisarían |
| Las unidades no tienen UI en el Codex | P2 | Las 577 están en la base y en `/api/units`, pero la Ola 11 cubrió reglas e items |
| El unit picker no distingue Core/Special/Rare | P2 | El sitio de origen no publica la categoría de lista de ejército, así que `CompositionValidator` no puede verificar los topes de Special y Rare. Ver el mapeo explícito en `apps/web/src/lib/units-api.ts` |
| Los unfurls de Discord/WhatsApp no ven los meta tags | P3 | Esos bots no ejecutan JS y leen el `<head>` del `index.html`. Pide un middleware de Open Graph por user-agent en el server (ADR-011) |
| ROADMAP: todas las olas cerradas | — | 0–12. Lo que siga se decide con el proyecto andando |

## Archivos relacionados
- `ROADMAP.md` — plan por olas
- `INDEX.md` — catálogo de documentación
- `doc/arch/bugs.md` — bug tracker
- `doc/arch/bitacora.md` — índice de sesiones
