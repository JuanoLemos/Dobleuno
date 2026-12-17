# Plan — Olas 13 a 17

> Escrito el 2026-12-17. El pedido está en [`ROADMAP.md`](../../ROADMAP.md#próximas-olas); acá va el
> cómo. Todo se piensa primero para un celular de 360 px y en los dos idiomas.

## Orden y dependencias

**13 → 14 → 15 → 16 → 17.**

- La 13 corrige datos equivocados y la usan todas las demás.
- La 14 necesita los nombres confiables de la 13.
- La 15 cambia el marco de las pantallas. Va después de la 14 para no tocar el armador dos veces.
- La 16 y la 17 agregan pantallas nuevas sobre ese marco.

| Ola | ¿Se puede sin saldo de DeepSeek? |
|---|---|
| 13 | Sí, salvo la retraducción |
| 14 | Sí |
| 15 | Sí |
| 16 | Sí |
| 17 | Sí, salvo probar las respuestas del oráculo |

Cada ola cierra con lint, tipos, tests, recorrido a 360 px en los dos idiomas y un commit local.

---

## Ola 13 — Textos del reglamento confiables

**Objetivo:** que una regla diga qué hace, sin texto roto.

**Pasos**
1. `scripts/normalizar-glosario.ts`: el chequeo "¿ya está el nombre correcto?" usa `\b` al final, que
   nunca coincide después de un paréntesis. Por eso "Formación Cerrada (Orden Cerrado)" se reemplaza
   por sí misma en cada pasada. Cambiar el límite de palabra y proteger los nombres que se contienen.
2. `scripts/validate-corpus.ts`: cortar si un texto tiene un nombre anidado dentro de sí mismo.
3. Reparar las fichas ya afectadas, desde la caché o colapsando la repetición.
4. Reglas cortas: enlazar la ficha que las desarrolla, tomándola de los datos del origen
   (`crossReference`, `related`) y del nombre. Mostrar su texto dentro de la ficha corta.
5. Separar las reglas de la ambientación en la búsqueda.
6. Retraducir con DeepSeek, si hay saldo.

**Riesgos:** enlazar una regla con otra que no es. Se acepta sólo una relación del origen o un nombre
que coincida entero. **Verificación:** 0 anidados; "Orden Cerrado" explica su efecto; buscar
"cerrado" muestra primero las reglas.

## Ola 14 — Listas para todos los ejércitos

**Objetivo:** armar una lista de cualquiera de los 17 ejércitos con las condiciones de su lista.

**Pasos**
1. Lector de composición (`packages/shared`): convierte el texto de cada `*-army-list` en datos:
   porcentajes, "0-1 por cada 1.000 puntos", "1+", "por cada X elegido", "si tu General es X". Lee la
   base en el momento: el contenido de Games Workshop no entra al repositorio.
2. `GET /api/armies` y `GET /api/armies/:slug`, con cada entrada enlazada a sus unidades.
3. Categorías reales: personajes, básicas, especiales, singulares, mercenarios. "Señores" y "Héroes"
   no existen en The Old World; las listas guardadas con esas categorías se siguen leyendo.
4. Puntos de partida (por ejemplo 2.000) para calcular porcentajes y límites. Hoy se calculan sobre
   lo que se lleva sumado.
5. Costo por miniatura y opciones con costo, elegibles en la lista.
6. Selector agrupado por categoría; la tarjeta se agranda con perfil, equipo, opciones y reglas, y
   cada regla se abre en una ventana.

**Riesgos:** una condición que el lector no entiende. Se muestra como texto para que la controle el
jugador; nunca se da por cumplida ni por violada. **Verificación:** test por ejército (toda entrada
tiene unidad o está en una lista de excepciones conocida) y una lista armada a mano.

**A decidir:** los Ejércitos de Infamia y los aliados quedan fuera de esta ola.

## Ola 15 — Navegación y marca

**Objetivo:** una sola app, con el estilo del Codex, antes y después de ingresar.

**Pasos**
1. Encabezado único (`components/shell`) para el Codex y la app: un escudo y un menú.
2. Menú de tres líneas: secciones, idioma, cuenta (ingresar o salir), configuración.
3. Pasar las pantallas con cuenta a la paleta de tinta y oro del Codex, desde los tokens.
4. La información del club deja de repetir el escudo.
5. Bola de cristal como ícono del oráculo.

**Riesgos:** contraste y foco de teclado al cambiar la paleta. **Verificación:** todas las rutas a
360 px, sin desborde horizontal; menú usable con teclado.

## Ola 16 — Reglamento en modo libro

**Objetivo:** leer el reglamento de corrido, en el orden del libro y con sus figuras.

**Pasos**
1. `scripts/parse-tow.ts`: sumar orden y página; migración nueva con las columnas.
2. `GET /api/book`: capítulos en orden, con sus reglas.
3. Pantalla `/libro`: índice por capítulo, lectura continua, anterior y siguiente, recordar dónde se
   dejó.
4. Imágenes: bajarlas a `data/` (fuera de git), respetando `robots.txt` y las pausas del mirror; las
   sirve la API local.

**Riesgos:** derechos de las imágenes: uso local solamente, igual que el corpus. **Verificación:** el
orden coincide con las páginas del origen; una regla con figura la muestra.

**A decidir:** si el capítulo de listas de ejército va en el libro o sólo en el armador.

## Ola 17 — Favoritos y consultas al oráculo

**Objetivo:** juntar reglas y preguntarle al oráculo sobre ellas.

**Pasos**
1. Favoritos en el dispositivo, con filtro en Reglas.
2. Selección de varias reglas y "Consultar al oráculo".
3. `POST /api/ask` acepta las reglas elegidas y las usa como contexto, primero.
4. Dudas reales de foros: reescritas, con enlace a su origen y la regla que las responde verificada
   en el corpus. Van a `eval-retrieval.ts`.

**Riesgos:** repetir como cierto lo que opina un foro. La respuesta sale sólo del corpus.
**Verificación:** las reglas elegidas llegan al pedido; las preguntas nuevas se miden sin LLM.

**A decidir:** si los favoritos tienen que seguir a la cuenta en otros dispositivos. Se empieza por el
dispositivo, que no pide cuenta y anda sin señal.

---

## Decisiones tomadas durante la ejecución

- **Ola 13.** Hecha. La retraducción se corrió el 2026-12-17, ya con saldo. Respaldo de los textos
  anteriores en `data/translated/respaldo-2026-12-17/`.
- **Una sola migración (`0009`) para las olas 13, 14 y 16:** enlaces del texto, orden del libro, figuras y
  listas de ejército salen del mismo paso del parser.
- **"Ambientación" se decide por capítulo, no por regla:** escenarios, campañas, juego equilibrado y
  organización van después. Marcar ficha por ficha pedía leer las 1.796.
- **Ola 14.** Hecha. El tope de "una unidad no pasa el 50 %" no figura en el reglamento: se sacó.
- **Personajes con nombre:** las listas de composición no los mencionan. Se ofrecen en Personajes, una
  vez cada uno.
- **Monturas con entrada propia** (Altar de Guerra de Sigmar, Caldero de Sangre): se eligen en las opciones de su
  personaje, no como unidad.
- **El ejército no se cambia si la lista ya tiene unidades:** cambiarlo las invalidaría todas.
- **Ola 15.** Hecha. La portada dejó el fondo crema y usa la misma piel oscura que el resto. El rojo
  queda para errores, borrar y el rival; las acciones van en oro.
- El ingreso usa el escudo del encabezado en lugar del emblema iluminado.
- **Ola 16.** Hecha. Las listas de composición quedan en el capítulo "Ejércitos", además del armador.
- El origen numera las reglas de cada publicación desde 10. Por eso, dentro de un capítulo, las de cada
  ejército van en grupos aparte y plegados.
- El servidor de las figuras no tiene `robots.txt`; se bajaron con 2 segundos entre pedidos.
- Los 58 epígrafes se tradujeron a mano (`data/images/epigrafes.es.json`, fuera de git). Los de la
  Fig. 126 decían 162 en el original; en español van con el número correcto.
- La regla "Turn" figuraba como "Turno"; ahora es "Giro".
- **Ola 17.** Hecha. Con saldo se probaron las 13 dudas; dos fallaban y se corrigieron.
  Una estaba mal formulada: decía "retrocede", que lleva a otra regla que "cede terreno". Además, la búsqueda con el modelo
  encuentra la regla entre las 5 primeras en 49 de 58 preguntas (sin él, 24).
- Los favoritos y las reglas elegidas quedan en el dispositivo. No pasan a otros dispositivos.
- Se pueden elegir hasta 6 reglas: más texto encarece la consulta y dispersa la respuesta.
- Dudas de foros: las de Bugman's Brewery se leyeron en el tema. DakkaDakka no respondía, así que de sus
  4 temas se usó el título y el resumen del buscador. Ulthuan pedía pasar un control antibots y se dejó.
- Una de las dudas (salir de un combate en la fase de movimiento) no la cierra el reglamento cargado.
- Medición sin LLM: la búsqueda por palabras encuentra la regla entre las 5 primeras en 3 de las 13 dudas.
  Es lo esperado cuando no se nombra la regla; con el LLM eligiendo reglas falta medirlo.
