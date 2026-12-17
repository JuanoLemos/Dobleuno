# Walkthrough — Codex para celular y v2.2.0

**Fecha:** 2026-12-17 00:55 · **Comando:** `/CBP version` · **Modelo:** Claude Opus 5.5

---

## Qué se hizo

Las 577 unidades estaban en la base y en la API, pero sin pantalla. Se agregaron la lista y la ficha,
diseñadas primero para celular, y después se llevaron los mismos filtros a Reglas e Items. La v2.2.0
también libera el selector de reglas del oráculo, hecho después de la v2.1.0.

## Cambios aplicados

| Archivo | Cambio |
|---|---|
| `apps/web/src/routes/CodexUnidades.tsx`, `CodexUnidad.tsx` | Lista y ficha de unidades |
| `apps/web/src/components/codex/SelectorFaceta.tsx` | Filtro compartido por Unidades, Reglas e Items; reemplaza a `FacetNav` |
| `apps/server/src/lib/unidades.ts`, `routes/rules.ts` | Reglas de cada unidad con link, `/api/units/facets` y filtro `association` |
| `scripts/parse-tow.ts` | `opcionesAPlano` conserva la jerarquía de las opciones |
| `apps/web/src/styles/codex.css` | Contraste, sección activa y márgenes verticales |
| `apps/server/src/lib/selector-reglas.ts` | DeepSeek elige las reglas antes de buscar |

## Decisiones

| Decisión | Fundamento |
|---|---|
| Nombre del perfil en su propia fila | Como primera columna, los nueve atributos no entran en 375 px sin scroll horizontal |
| `<select>` nativo para filtrar | 31 secciones como enlaces ocupaban la primera pantalla entera |
| Función aparte para las opciones | Cambiar `richTextToPlain` altera los hash de reglas e items y obliga a retraducirlos |
| `association` en vez de cambiar `army` | El armador de listas usa `army`, y quedaba fuera del alcance |

## Evidencia (R16)

- 3722 links de unidad a regla comparados con los del sitio de origen: 0 diferencias. 32 menciones sin ficha.
- 329 unidades con opciones corregidas, sin texto perdido respecto de la versión anterior.
- 19 fichas, entre ellas las más cargadas, sin desborde a 360 px.
- Tests antes del release: 207 del server (11 live salteados), 44 del cliente y 48 de scripts.

## Pendientes

- [ ] Probar en un teléfono real: se verificó emulando el tamaño en el navegador.
- [ ] Abrir la app sin conexión desde el celular necesita HTTPS; por la red local no funciona.
- [ ] Extraer Core/Special/Rare de las reglas `*-army-list`, que las detallan en prosa.

## Commits

| Hash | Mensaje |
|---|---|
| `1166b08` | feat(oraculo): entender preguntas que no nombran la regla |
| `4765aad` | feat(codex): agregar la pantalla de unidades, pensada para celular |
| `2e91e5b` | feat(codex): filtrar reglas e items con un selector |

## Archivos relacionados
- `walkthrough/_template.md` — plantilla del detalle por sesión
- `MECANICA-CALIDAD.md` — Definición de Hecho (el walkthrough es parte del DoD)
