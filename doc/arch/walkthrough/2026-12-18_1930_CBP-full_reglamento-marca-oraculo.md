# Walkthrough — Reglamento navegable, marca nueva y oráculo v0.2

**Fecha:** 2026-12-18 19:30 · **Comando:** `/CBP full` · **Modelo:** Claude Opus 5.5

---

## Qué se hizo

Release 2.3.0 que junta tres sesiones: la app instalable (.apk, olas 23 a 28) y la ola 29 del reglamento
(índice, ruta, buscador tolerante a errores, ventanas flotantes, reglas separadas de lo informativo y
erratas/FAQs dentro del libro); la identidad de cartografía (sesión Branding); y el prompt v0.2 del
oráculo (sesión Oraculo). Se suma la ola 30 (consultar con la voz) al roadmap.

## Cambios aplicados

| Archivo | Cambio |
|---|---|
| `packages/shared/src/buscador.ts`, `GET /api/buscar` | Buscador por palabras con prefijos y 1-2 letras de error |
| `apps/web/src/lib/formato.ts` | `clasificarCursiva`: aclaración, ejemplo o ambientación |
| `apps/web/src/components/codex/AclaracionesDeRegla.tsx`, `GET /api/book/:chapter` | Erratas y FAQs en cada regla del libro |
| `apps/web/src/components/shell/Encabezado.tsx` | Import de `FormattedMessage` repuesto (typecheck) |
| `ROADMAP.md` | Ola 30: consultar al oráculo con la voz |

## Decisiones

| Decisión | Fundamento |
|---|---|
| Erratas: mostrar "qué cambió" en vez del texto original | La fuente sólo publica el texto corregido y la instrucción; copiar el impreso no corresponde |
| Cursivas clasificadas por cómo empiezan | Los datos no distinguen ambientación de aclaraciones; la heurística coincide en ES y EN |
| Un solo `/CBP` para las tres sesiones | Comparten carpeta y rama: un push sube todo igual |

## Evidencia (R16)

- `npm run typecheck`: 0 errores; `npm run lint`: limpio; `npm test`: 240 + 11 salteados (server), 97 (web).
- 110 de 119 erratas comprobables ya aplicadas en el texto de las reglas.

## Pendientes

- [ ] 9 erratas sin confirmar en el texto (Ruby Ring of Ruin, Porko's Pigstikka, Skirmishers & Charging, …).
- [ ] Ola 30: voz.
- [ ] Shell global de Diligencia con 7 archivos cambiados sin versionar: correr `/CBP` en Diligencia.

## Commits

| Hash | Mensaje |
|---|---|
| 561c61a | feat(codex): buscador del reglamento tolerante a errores de tipeo (ola 29) |
| c118b21 | feat(codex): aclaraciones, ejemplos y ambientación separados (ola 29) |
| 39848dd | feat(codex): erratas y FAQs dentro del libro (ola 29) |
| 7d5dedc, e950335 | feat(marca): identidad de cartografía, Alegreya, app sin ingreso |
| 722f732 | feat(oraculo): prompt v0.2 |
