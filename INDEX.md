INSTRUCCIÓN: NO modificar este archivo sin entender el catálogo. CONTIENE el mapeo completo de documentación del proyecto. ACTUALIZADO por /version (docs críticos) y /updoc (docs informativos).

# INDEX — Dobleuno

Catálogo de documentación del proyecto. Mantenido por /version y /updoc.

Última actualización global: 2026-12-17 (v2.2.0)

## Docs críticos

Gestionados por /version. La versión se actualiza al cerrar sesión.

| Archivo | Versión | Última actualización | Resumen (L0) |
|---|---|---|---|
| ROADMAP.md | v2.2.0 | 2026-12-17 | Olas 0–12 cerradas; uso privado, sin publicar |
| CHANGELOG.md | v2.2.0 | 2026-12-17 | Historial de versiones + bitácora por ola |
| DILIGENCIA.md | v4.3.1 | 2026-09-14 | Sello de metodología del proyecto |
| CLAUDE.md | v1.0.1 | 2026-09-14 | SSOT: variables de ruta, stack, reglas |
| doc/MODULES.md | v2.2.0 | 2026-12-17 | Qué ve el usuario en cada módulo |

## Guías

Gestionadas por /updoc. La versión se actualiza tras sync exitoso.

| Archivo | Versión | Última actualización | Resumen (L0) |
|---|---|---|---|
| doc/guias/deploy.md | v2.0.0 | 2026-09-14 | Un VPS, un compose: configurar, levantar, cargar el corpus, backups |
| doc/guias/APK.md | — | 2026-12-18 | Armar, firmar, instalar y respaldar la app del teléfono |
| doc/guias/identidad.md | template | 2026-09-14 | Identidad del sistema (canónica de Diligencia) |
| doc/RELEASING.md | v2.2.0 | 2026-12-17 | Convención de versionado, tabla de releases y fundamento del major |
| doc/Sources.md | v1.2.0 | 2026-09-14 | Atribución de fuentes y qué se almacena del corpus |

## Mecánicas

Gestionadas por /updoc. Las 4 canónicas vienen del template y las sincroniza /adaptar Fase 2.5
vía `diligencia-lock.json`; las de dominio (TOW) son del proyecto.

| Archivo | Versión | Última actualización | Resumen (L0) |
|---|---|---|---|
| doc/mecanicas/MECANICA-COMBATE.md | — | 2026-07-08 | Resolución de combate de TOW |
| doc/mecanicas/MECANICA-COMPOSICION.md | — | 2026-07-08 | Reglas de composición de ejército |
| doc/mecanicas/MECANICA-MAGIA.md | — | 2026-07-08 | Fase de magia |
| doc/mecanicas/MANDATO.md | template | 2026-09-14 | Mandato del Director (canónica) |
| doc/mecanicas/MECANICA-AUDIO.md | v1.0.0 | 2026-09-14 | Síntesis de voz ElevenLabs (canónica) |
| doc/mecanicas/MECANICA-CALIDAD.md | v1.3 | 2026-09-14 | Estándares de calidad documental + DoD (canónica) |
| doc/mecanicas/MECANICA-LOCK.md | v1.2.0 | 2026-09-14 | Manifiestos de sincronización por huella (canónica) |

## Arquitectura

| Archivo | Versión | Última actualización | Resumen (L0) |
|---|---|---|---|
| doc/arch/SISTEMA.md | v2.2.0 | 2026-12-17 | Arquitectura, stack, endpoints, pipeline del oráculo y del Codex |
| doc/arch/ADR_SUMMARY.md | template | 2026-09-14 | Índice de decisiones arquitectónicas |
| doc/arch/ADR-005-llm-provider.md | — | 2026-07-09 | DeepSeek como proveedor LLM |
| doc/arch/ADR-006-react-single-source.md | — | 2026-07-10 | React app como single source of truth |
| doc/arch/ADR-007-tabs-naming.md | — | 2026-07-10 | Naming de módulos en español |
| doc/arch/ADR-008-club-info-model.md | — | 2026-07-10 | Modelo de datos del club (single-row) |
| doc/arch/ADR-009-calendar-data-model.md | — | 2026-07-10 | Mesas / sesiones / reservas |
| doc/arch/ADR-010-cronicas-data-model.md | — | 2026-09-14 | Crónicas: datos, storage y generación |
| doc/arch/ADR-011-codex-react-noindex.md | — | 2026-09-14 | Codex en React, `noindex`, portal retirado |
| doc/arch/ADR-012-topologia-un-contenedor.md | — | 2026-09-14 | Un contenedor, migraciones como servicio, config exigente |
| doc/arch/ADR-013-app-instalable-modo-local.md | — | 2026-12-17 | .apk con Capacitor y modo local, sin servidor; clave de DeepSeek fuera del .apk |
| doc/arch/ADR-014-una-sola-persona-sin-ingreso.md | — | 2026-12-16 | Uso privado de una persona: sin publicar y sin ingreso |
| doc/arch/ADR-015-logica-compartida-cliente-servidor.md | — | 2026-12-18 | Búsqueda y palabras enlazadas en `@dobleuno/shared` |
| doc/arch/bugs.md | template | 2026-09-14 | Bug tracker (P1/P2/P3) |
| doc/arch/incidentes.md | template | 2026-09-14 | Incidentes runtime y crashes |
| doc/arch/backups.md | template | 2026-09-14 | Estado de backups y pruning |
| doc/arch/status-salud.md | v2.2.0 | 2026-12-17 | Diagnóstico de salud y deuda técnica conocida |
| doc/arch/bitacora.md | v2.2.0 | 2026-12-17 | Índice de sesiones (append-only) |
| doc/arch/walkthrough/_template.md | template | 2026-09-14 | Plantilla de detalle por sesión |

## Plan y QA

| Archivo | Versión | Última actualización | Resumen (L0) |
|---|---|---|---|
| doc/plan/PLAN.md | — | 2026-09-13 | Plan de ejecución de alto nivel |
| doc/plan/PLAN-OLEADAS.md | — | 2026-09-13 | Brief por ola (0.5 → 7.1) |
| doc/plan/PLAN-APK.md | — | 2026-12-17 | App instalable (.apk), olas 23 a 28 |
| doc/qa/prompt-v0.1-results.md | — | 2026-07-09 | Resultados de la suite live del prompt |

## Legal

| Archivo | Versión | Última actualización | Resumen (L0) |
|---|---|---|---|
| doc/legal/ANALISIS-LICENCIAS-COMPLIANCE.md | v2.1.0 | 2026-12-16 | Licencias, derechos de GW, datos personales y pendientes antes de publicar |
| LICENSE.md | — | 2026-12-16 | CC BY 4.0 + atribución de fuentes; excluye las reglas de GW |

## Archivos relacionados
- `CLAUDE.md` — variables de ruta y reglas del proyecto
- `DILIGENCIA.md` — sello de metodología
- `diligencia-lock.json` — manifiesto de sincronización con el template
