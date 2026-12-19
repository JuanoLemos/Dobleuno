# Walkthrough — Voz, palabras enlazadas, oráculo más rápido y ADR al día

**Fecha:** 2026-12-19 01:00 · **Comando:** `/CBP full` · **Modelo:** Claude Opus 5.5

---

## Qué se hizo

Release 2.4.0, de tres sesiones: consultar al oráculo con la voz (ola 30); palabras enlazadas en el libro
y en las fichas, respaldo de consultas y favoritos, flecha para bajar en el oráculo (ola 31); oráculo sin
razonamiento, prompt v0.3 y modo debug (sesión Oraculo); tema claro, transición de carga y viñetas
(sesión Branding). Se escribieron los ADR que faltaban desde septiembre.

## Cambios aplicados

| Archivo | Cambio |
|---|---|
| `apps/web/src/lib/voz.ts`, `BotonDeVoz.tsx` | Dictado con el reconocimiento de Android o de Chrome |
| `packages/shared/src/enlaces.ts`, `VentanaDeEnlace.tsx`, `BotonEnlaces.tsx` | Palabras enlazadas, un solo nivel |
| `apps/web/src/local/preferencias.ts`, `respaldo.ts` | Consultas y favoritos en el respaldo y al reinstalar |
| `doc/arch/ADR-013/014/015`, `ADR_SUMMARY.md` | Decisiones de diciembre registradas |

## Decisiones

| Decisión | Fundamento |
|---|---|
| Enlaces sólo hacia las reglas que el original ya enlaza | Buscar en todo el reglamento inventaría enlaces; así se cubre el 72 % sin falsos |
| Nombre de dos o más reglas: elegir, no adivinar | 90 casos ("Mercenarios"); priorizar por capítulo fallaría en silencio |
| Copia de preferencias en archivo, además del respaldo manual | El almacenamiento del navegador se borra al desinstalar; el archivo entra en la copia de Android |
| Commitear sólo los propios cambios en archivos compartidos | Las tres sesiones trabajan en la misma carpeta; se armó el índice a mano |

## Evidencia (R16)

- `npm run typecheck`: 0 errores; `npm run lint`: limpio; `npm test`: 240 + 11 salteados (server), 118 (web).
- Enlaces: 2.371 de 3.312 ubicados en el texto (ES), 90 tramos con más de un destino.

## Pendientes

- [ ] Probar en el teléfono los nombres del juego dictados por voz.
- [ ] Probar la recuperación al reinstalar (sólo se puede en el teléfono).
- [ ] Shell global de Diligencia con cambios sin versionar: `/CBP` en Diligencia.

## Commits

| Hash | Mensaje |
|---|---|
| fd8dae4 | feat(oraculo): consultar con la voz (ola 30) |
| b30410f, 786e870 | feat(codex): palabras enlazadas, respaldo, flecha; fichas sueltas (ola 31) |
| cae8aec | feat(oraculo): respuesta sin razonamiento, modo debug y saldo |
| 156b69d, d78196c, a37536f | feat(marca): tema claro, transición de carga, viñetas |
