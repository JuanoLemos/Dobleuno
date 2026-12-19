# ADR_SUMMARY.md — Resumen de Decisiones Arquitectónicas

**Sistema:** Dobleuno
**Propósito:** Resumen ejecutivo de todas las ADRs activas del proyecto.

---

## Reglas del Sistema ADR

1. Toda decisión significativa debe tener un ADR.
2. Los ADRs deben referenciarse donde corresponda (código, docs, tareas).
3. Ciclo de vida: Proposed → Accepted → Deprecated → Superseded.
4. Mantener contexto actualizado en DILIGENCIA.md.

---

## ADRs Activos

| ADR | Decisión | Estado | Fecha | Impacto |
|---|---|---|---|---|
| [ADR-005](ADR-005-llm-provider.md) | DeepSeek como LLM; SDK `openai` | Aceptado | 2026-07-08 | Oráculo |
| [ADR-006](ADR-006-react-single-source.md) | La app React es la única fuente de la lógica | Aceptado | 2026-07-10 | Cliente |
| [ADR-007](ADR-007-tabs-naming.md) | Módulos con nombre en español | Aceptado | 2026-07-10 | Navegación |
| [ADR-008](ADR-008-club-info-model.md) | Club en una sola fila, single-tenant | Aceptado | 2026-07-10 | Mesas |
| [ADR-009](ADR-009-calendar-data-model.md) | Modelo de mesas, sesiones y reservas | Aceptado | 2026-09 | Mesas |
| [ADR-010](ADR-010-cronicas-data-model.md) | Crónicas: datos, storage y generación | Aceptado | 2026-09 | Crónicas |
| [ADR-011](ADR-011-codex-react-noindex.md) | Codex en React, sin indexar; fuera Astro | Aceptado | 2026-09-14 | Codex |
| [ADR-012](ADR-012-topologia-un-contenedor.md) | Un contenedor, un origen (sin despliegue público desde ADR-014) | Aceptado | 2026-09-14 | Deploy |
| [ADR-013](ADR-013-app-instalable-modo-local.md) | .apk con modo local, sin servidor; clave de DeepSeek fuera del .apk | Aceptado | 2026-12-17 | Cliente, Android |
| [ADR-014](ADR-014-una-sola-persona-sin-ingreso.md) | Uso privado de una persona, sin ingreso ni publicación | Aceptado | 2026-12-16 | Todo |
| [ADR-015](ADR-015-logica-compartida-cliente-servidor.md) | Búsqueda y enlaces en `@dobleuno/shared` | Aceptado | 2026-12-18 | Codex, servidor |

---

## Estadísticas

| Métrica | Valor |
|---|---|
| **Total ADRs** | 11 (005 a 015) |
| **Aceptados** | 11 |
| **Propuestos** | 0 |
| **Obsoletos** | 0 |

---

## Template

Usar [adr-template.md](adr-template.md) para nuevas decisiones.

## Referencias

- `doc/arch/adr-template.md` — template para nuevas ADRs
- `DILIGENCIA.md` — convención de estructura del proyecto

## ADR-010 — Crónicas: modelo de datos, storage y generación

**Aceptado** · 2026-09-14 · Ola 10. Tablas propias en vez de campos en `battles.data`; una crónica por batalla; visibilidad elegida por el autor; storage en disco con volumen propio y capability URLs; el relato se ancla a unidades y hitos reales y se valida en el server. Ver [ADR-010](ADR-010-cronicas-data-model.md).

## ADR-011 — Codex en React, sin indexar, y retiro del portal Astro

**Aceptado** · 2026-09-14 · Ola 11. El Codex se sirve desde la app React con piel propia por ruta y datos de la API (no bundleados); las rutas son públicas pero llevan `noindex` por el riesgo legal del contenido de GW; `portal/` se retira (última versión en el tag `v1.1.0`). Supersede la cláusula de SEO del ADR-006, cuyo fundamento suponía un portal con reglas publicadas que nunca existió. Ver [ADR-011](ADR-011-codex-react-noindex.md).

## ADR-012 — Topología de un contenedor y despliegue consolidado

**Aceptado** · 2026-09-14 · Ola 12. Un solo contenedor sirve la API y el cliente desde el mismo origen (`VITE_API_URL` vacío, para que la imagen no quede atada a un dominio); las migraciones son un servicio one-shot y no un paso manual; el corpus se copia al volumen porque hornearlo en la imagen sería redistribuirlo (`Sources.md`); y producción exige la configuración que hasta ahora era toda opcional. La imagen se verifica en CI, que es el único lugar donde se puede. Ver [ADR-012](ADR-012-topologia-un-contenedor.md).
