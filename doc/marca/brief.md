# Marca dobleUno — Dirección C: Cartografía grabada

**Fecha:** 2026-12-18
**Estado:** DRAFT
**Versión:** 0.1

---

## Idea

dobleUno es la carta de campaña del jugador. Todo se ve como un mapa militar grabado en
cobre: tinta sobre papel de carta, líneas de sombreado en lugar de degradés, bordes con
graduación y letras de mapa. Nada de metal, sangre ni pergamino quemado: eso es el
imaginario de Games Workshop y no lo queremos copiar.

El nombre sale del **doble uno**: en Warhammer, sacar dos unos en un chequeo de Liderazgo
es el coraje demencial — la tirada que salva la batalla. Los dos puntos son la firma de la
marca y aparecen en el logo, el ícono y los estados de carga.

## Principio rector: mobile-first

dobleUno es un **asistente de batalla que se usa en el celular, en una mesa del club**.
Todo se diseña y se prueba primero en un teléfono (375 px de ancho) y recién después en
pantallas grandes:

- Una mano libre: la otra tiene dados, cinta o miniaturas. Acciones principales al
  alcance del pulgar, en la mitad de abajo.
- Objetivos táctiles de 44 px como mínimo y separados entre sí.
- Legible a distancia de brazo y con luz de salón: cuerpo de 16 px o más, contraste
  4.5:1 como piso (lo controla `src/test/tema.test.ts`).
- Nada que dependa de pasar el mouse por encima.
- Flujos cortos: lo que se hace durante la partida, en uno o dos toques.

## Paleta

| Nombre | Hex | Uso |
|---|---|---|
| Tinta de agrimensor | `#1E2B30` | Texto, trazos, fondo del tema oscuro (variante `#151E22`) |
| Papel de carta | `#E4E2D5` | Fondo del tema claro, texto del tema oscuro |
| Aguada de costa | `#9DB4AE` | Superficies secundarias, selección, agua en mapas |
| Ocre de relieve | `#B08A3E` | Acción principal, foco, lo que se puede tocar |
| Carmín de frontera | `#9B2335` | El rival, errores, borrar, los dos puntos del logo |

**El tema claro (crema) es el principal:** la app arranca en claro y todo se diseña y se
revisa primero así; el oscuro es la alternativa que se elige en el menú.

Reglas: el ocre es el único color de acción. El carmín nunca es un botón primario.
Sombras y volumen se dibujan con rayado a 45°, no con `box-shadow` difuso.

## Tipografía

- **Alegreya** — títulos y nombres propios (unidades, ejércitos, capítulos del Libro).
  Versalitas espaciadas (`Alegreya SC`) solo para regiones y nombres de mapa, nunca para
  etiquetas de interfaz.
- **Alegreya Sans** — interfaz, tablas, números de puntos. Cifras tabulares.
- Se empaquetan con `@fontsource` (la app funciona sin red).

Escala (1.25): 13 · 16 · 20 · 25 · 31 · 39 px. Interlineado 1.55 en serif, 1.45 en sans.

## Formas

- Esquinas rectas en páginas, tarjetas y barras.
- **Todo botón va redondeado** (`--radio-boton`: 0.75rem, clase `rounded-boton`): botones,
  enlaces con forma de botón, botones de ícono y pasos de cantidad.
- **Excepción: ventanas emergentes** (menú, índice de títulos, fichas en ventana, "Sumar
  unidad", generar crónica). Son flotantes, redondeadas y desenfocan el
  fondo, como una hoja suelta apoyada sobre el mapa:
  - Fondo: `rgba(0,0,0,.45)` + `backdrop-filter: blur(8px)`, aparece en 160 ms.
  - Panel: margen de 0.75rem más safe areas, `border-radius: 1rem`, borde
    `var(--codex-line)`, sombra `0 1.5rem 3rem rgba(0,0,0,.45)`; entra con fade y escala
    0.97→1 en 180 ms; respeta `prefers-reduced-motion`.
  - Variantes: centrada, `media` (índice), `completa` y `lateral` (menú, arriba a la
    derecha).
  - Al tocar o pasar el mouse por una lista: fondo `var(--codex-bg-elev)` y texto en acento;
    lo actual lleva una barra de acento a la izquierda.
  - Fuente única: `components/codex/Ventana.tsx` y el bloque "Ventana emergente" de
    `styles/codex.css`. Los cambios de radio, sombra o desenfoque van en esos tokens, no
    en cada ventana. Con la paleta C, el velo pasaría de negro a tinta
    (`rgb(21 30 34 / .45)`).
- Bordes de tarjeta: filete doble (1 px + 0.5 px a 3 px) como el marco de un mapa.
- Encabezados de sección con **graduación**: barra de segmentos alternados tinta/papel.
- Íconos de trazo fino (1.5 px), estilo grabado, sin rellenos planos de color.

## Logo

**Elegido (2026-12-18): dados en el sello** — `logo-dados-sello.svg`. Dos dados vistos en
planta, cada uno con un punto carmín, con sombra rayada, dentro de un sello redondo con
anillo graduado de mapa. Es el sigilo de la app (`public/sigil.svg`, `components/Sigil.tsx`)
y la base de los íconos de la PWA y del APK.

Descartados, quedan como referencia: `logo-rosa.svg`, `logo-dados.svg` (marco cuadrado) y
`logo-dados-iso.svg` (perspectiva). Comparación en `logos-dados.html`.

Tablero visual: `doc/marca/tablero.html`.

## Navegación (estado actual)

No hay barra de pestañas abajo. Arriba va el encabezado: el logo (lleva al inicio), el
acceso directo al Oráculo y el botón del menú, que abre la ventana lateral con tres grupos:

- **Reglamento:** Leer el reglamento, Buscar una regla, Unidades, Objetos, Erratas y
  preguntas, Favoritos, Oráculo.
- **Tu mesa:** Ejércitos, Batallas, Crónicas.
- **dobleUno:** Sobre la app.

Mesas del club está apagado (`CON_CLUB = false` en `lib/modules.ts`): no lleva imagen ni
diseño propio mientras siga así. La marca se escribe **dobleUno**, como en la app.

## Lo que queda afuera

Escudos de facción, la estrella del Caos, el grifo del Imperio, el logo y la tipografía de
The Old World, y cualquier figura reconocible de Citadel.
