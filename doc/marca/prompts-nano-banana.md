# Prompts para Nano Banana — Dirección C

Van en inglés porque el modelo responde mejor. Pegá primero el **ancla de estilo** y después
el prompt de cada pieza (o todo junto en un solo mensaje). Guardá lo que elijas en
`doc/marca/inbox/` con el nombre indicado.

Mesas del club está apagado, así que no lleva portada. La imagen de la mesa vista en
planta pasa a ser la portada de Batallas.

## Ancla de estilo (va en todos)

```
Style: 18th-century copperplate engraved military survey map. Fine ink linework and
cross-hatching only, no painterly shading, no gradients. Palette strictly limited to:
deep blue-grey ink #1E2B30, chart paper #E4E2D5, pale sea-green wash #9DB4AE used only
for water, ochre #B08A3E used sparingly for relief, and tiny accents of carmine #9B2335.
Flat, high contrast, crisp at small sizes. No text, no letters, no labels, no logos,
no heraldry, no coats of arms, no skulls, no recognizable miniatures or brands.
```

## Piezas

### 1. Fondo del ingreso — `ingreso.png` (9:16, 1080×1920)
```
A fictional fantasy region seen from above as an engraved campaign map: a river delta,
forested hills drawn with hatching, a walled town, a few roads, and a battlefield marked
with small rectangular regiment blocks in ink and carmine facing each other. Generous
empty paper in the upper third for UI. Vertical phone composition.
```

### 2. Portada del Codex — `portada-codex.png` (3:2, 1536×1024)
```
An open atlas lying flat, seen from directly above, its pages showing engraved diagrams:
a compass rose, a protractor arc, measuring lines in inches, and a pair of dice. Calm,
orderly, scholarly.
```

### 3. Portada de Ejércitos — `portada-ejercitos.png` (3:2)
```
An engraved order-of-battle plate: many small rectangular regiment blocks arranged in
neat formations on a map grid, with a few cavalry wedges and artillery symbols, viewed
from above like a historical battle plan. No figures, only cartographic symbols.
```

### 4. Portada de Batallas — `portada-batallas.png` (3:2)
```
A wooden gaming table seen from above, rendered as an engraved plan drawing: terrain
pieces (a hill, a ruin, a small wood, a river section) drawn as map symbols, with
measuring tape lines across the surface. Technical-drawing feeling.
```

### 5. Portada de Crónicas — `portada-cronicas.png` (3:2)
```
A sequence of three small engraved battle maps of the same valley, side by side, showing
regiment blocks advancing, clashing and one side retreating, connected by dotted
movement arrows. A visual chronicle of a battle.
```

### 6. Textura de papel — `papel.png` (1:1, 1024×1024, debe repetirse sin costuras)
```
Seamless tileable texture of old laid chart paper in #E4E2D5 with very faint chain
lines and subtle fibers. Extremely low contrast so text stays readable on top.
No stains, no burns, no vignette.
```

### 7. Viñetas para estados vacíos — `vacio-*.png` (1:1, 768×768, fondo papel liso)
Una por pantalla. Cambiá el objeto entre corchetes:
```
A single small engraved vignette centered on plain paper: [an empty map case with a
rolled chart | a lone compass on a blank sheet | an empty table with a measuring tape |
a closed campaign journal with a quill]. Lots of empty space around it.
```

### 8. Exploración de logo — `logo-*.png` (1:1, 1024×1024)
Solo para buscar ideas: el logo final se redibuja en SVG.
```
Minimal emblem for an app called dobleUno, engraved style: [a compass rose whose centre
holds two carmine dots | two dice seen from above, each showing a single carmine pip,
casting hatched shadows, inside a graduated map border]. Centered, flat, works at
32 pixels, plain chart-paper background.
```

## Qué evitar al elegir

- Cualquier cosa que recuerde a un escudo, estandarte o símbolo de facción de Warhammer.
- Texto inventado por el modelo (sale mal escrito y no se puede traducir).
- Degradés y brillos: rompen el grabado y pesan mucho en el APK.

## Viñetas de reglas (piloto, 2026-12-18)

Una viñeta grabada arriba de cada regla importante, para entender el «qué» de un vistazo.
Se procesan a un solo color (la tinta queda, el papel se vuelve transparente), así que sirven
en los dos temas. Van a `apps/web/public/reglas/<slug>.webp`. Las elegidas son reglas de las
más frecuentes en las unidades, sin nada propio de un ejército.

### Ancla de las viñetas

```
Style: a small 18th-century copperplate engraving vignette, like the ornament at the head
of a chapter in an old military manual. Ink only: fine linework and cross-hatching in a
single deep blue-grey ink (#1E2B30) on plain flat off-white paper. No colour, no wash, no
gradients, no grey fills, no background scenery beyond a few ground lines. One clear
subject, centered, with wide empty paper margins all around. Square 1:1. Must read clearly
at 160 pixels wide. Original design: no text, no letters, no heraldry, no coats of arms,
no skulls, nothing from Warhammer or any game, film or brand.
```

| Archivo | Regla | Prompt |
|---|---|---|
| `close-order.webp` | Orden Cerrado | A tight block of infantry seen from a low three-quarter angle: overlapping shields and upright spears in neat ranks, shoulder to shoulder. |
| `skirmishers.webp` | Hostigadores | Three light archers spread loosely among a few trees and rocks, kneeling and aiming in different directions, with space between them. |
| `large-target.webp` | Objetivo Grande | A towering winged beast (an original, generic wyvern-like creature) seen side-on, with a tiny foot soldier at its feet for scale. |
| `terror.webp` | Terror | A huge shadowy silhouette of a horned creature looming over a hill, while small soldiers below drop their spears and flee. |
| `stubborn.webp` | Tozudo | A lone veteran standard bearer planting a plain, blank banner pole into the ground, braced and immovable, cloak blown by the wind. |
| `first-charge.webp` | Primera Carga | A knight in full plate on an armoured horse charging at full gallop, lance lowered; a plain round cup engraved on his shield, no heraldic devices. |
| `furious-charge.webp` | Carga Furiosa | A bearded warrior with a raised axe leaping forward mid-charge, mouth open in a roar, motion lines behind him. |
| `poisoned-attacks.webp` | Ataques Envenenados | A curved dagger with three drops falling from the blade, a thin serpent coiled around the hilt. |
| `flammable.webp` | Inflamable | A burning torch whose flames catch the edge of a ragged creature's arm; flames drawn as engraved tongues of line. |
| `hand-weapon.webp` | Arma de mano | A plain arming sword and a simple hand axe crossed, lying flat, drawn like an armoury catalogue plate. |
