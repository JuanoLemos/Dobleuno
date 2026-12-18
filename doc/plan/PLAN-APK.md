# Plan — dobleUno instalable en el teléfono (.apk)

**Fecha:** 2026-12-17 · **Estado:** instalado y andando en el teléfono; falta jugar una partida entera sólo con él · **Olas:** 23 a 28

## Qué se busca

Instalar dobleUno en el Android del usuario, con los datos adentro. Tiene que andar sin la computadora y, salvo
el oráculo, sin señal. Es para uso propio: no va a Google Play ni se comparte (ver "Límites").

## De dónde se parte

| Dato | Valor medido |
|---|---|
| Reglamento traducido (reglas, objetos, unidades, erratas, listas de ejército) | unos 6 MB en JSON |
| Figuras del reglamento | 26 MB |
| Arte de la app | 33 MB sin comprimir; 5 de las 9 imágenes (18 MB) no se usan |
| Código del servidor | unas 5.800 líneas; cerca de 1.000 son de mesas, club y reservas, que no van |
| Puerta de entrada a los datos en la web | una función, `api()`; sólo el club y la subida de fotos van por fuera |
| Reglas de composición de ejércitos | ya compartidas (`packages/shared`) |
| Herramientas de Android en la computadora | ninguna: faltan el JDK y el SDK |

## Decisiones

1. **Capacitor** envuelve la web que ya existe. Rehacerla en Kotlin o React Native sería tirar lo hecho.
2. **Una puerta con dos salidas.** `api()` sigue igual para las pantallas. En el teléfono contesta un módulo
   local; en la computadora, el servidor. Las pantallas no cambian.
3. **El reglamento viaja como archivo de sólo lectura**, se carga en memoria y se busca ahí. Con 6 MB no hace
   falta una base.
4. **Lo que escribe el usuario va a archivos JSON** en la carpeta privada de la app (listas, batallas,
   crónicas) y las fotos a la misma carpeta. No a IndexedDB: Android puede vaciarla si falta espacio.
   *Cambió el 2026-12-18:* el plan decía SQLite. Con decenas de listas y batallas, un archivo por colección
   alcanza, no suma un plugin nativo y el respaldo es copiar esos archivos. Cada archivo lleva su versión.
5. **La clave de DeepSeek la carga el usuario en Configuración** y queda en las preferencias de la app,
   que otras apps no pueden leer. Nunca va dentro del .apk: de ahí se puede extraer.
   *Cambió el 2026-12-18:* el plan decía almacén cifrado. Capacitor no trae uno oficial; queda pendiente si
   se quiere sumar uno.
6. **Sin cuentas.** El teléfono ya es de una sola persona.

**Descartado — llevar Postgres al teléfono (PGlite).** Conservaría las consultas, pero en el teléfono guarda en
IndexedDB, que es justo lo que se quiere evitar, y suma peso y arranque.

**Descartado — un .apk que se conecte a la computadora.** Es rápido, pero no cumple el pedido.

## Etapas

Cada una termina en algo que se puede probar y en un commit local. El orden pone primero lo que puede hacer
fracasar el plan.

### Ola 23 — Prueba de que se puede (chica)

- Instalar JDK y SDK de Android, previo ok del usuario. Elegir la versión de Capacitor según su documentación
  oficial del momento.
- Un .apk mínimo con la web actual, que además: escriba en SQLite y lo conserve al cerrar; lea un JSON de 6 MB;
  llame a DeepSeek con la clave guardada en el teléfono.
- Generar la clave de firma y respaldarla fuera del repo.

**Lista cuando:** las tres pruebas pasan en el teléfono del usuario. Si alguna falla, se revisa el plan acá.

### Ola 24 — El reglamento sin señal (grande)

- Un comando arma el paquete de datos desde `data/` (que sigue fuera de git) y copia las figuras.
- Versión local de las consultas del Codex: reglas, capítulos, objetos, unidades, erratas, facetas y búsqueda
  sin acentos en los dos idiomas.
- Pasar a `packages/shared` la lógica que usan los dos lados, para no tener dos versiones.
- Un test que hace los mismos pedidos al servidor y al módulo local y compara las respuestas.

**Lista cuando:** en modo avión se recorre todo el Codex, y el test comparativo da igual en los dos idiomas.

### Ola 25 — Ejércitos y batallas (mediana)

- Guardar, editar y borrar listas y batallas en SQLite, con la misma validación de composición.
- Versión del esquema desde el primer día, para que actualizar la app no pierda datos.
- **Respaldo:** exportar e importar todo en un archivo. Va acá y no al final, porque desde esta ola hay datos
  que perder: desinstalar la app los borra.

**Lista cuando:** se arma una lista, se juega una batalla, se desinstala, se reinstala y se recupera todo.

### Ola 26 — Oráculo (grande, la de más riesgo)

- Pasar el armado de la respuesta (`rag.ts`, selector de reglas, instrucciones) a código compartido.
- Reemplazar la búsqueda de Postgres. Su tratamiento del español (raíces de palabras) y su puntaje no existen en
  el teléfono: hay que hacer un índice propio.
- Pantalla para cargar, probar y borrar la clave. Sin clave o sin señal, decirlo claro.

**Lista cuando:** las 41 preguntas de `eval-retrieval.ts` encuentran por lo menos lo mismo que hoy
(35-36 de 41 entre las primeras 5) y las erratas siguen saliendo. Correrlo gasta saldo de DeepSeek.

### Ola 27 — Crónicas y fotos (mediana)

- Crónicas en SQLite, con la redacción por DeepSeek.
- Fotos desde la cámara o la galería, reducidas antes de guardar e incluidas en el respaldo.

**Lista cuando:** se hace una crónica con fotos y vuelve entera desde un respaldo.

### Ola 28 — Terminación (chica)

- Botón "atrás" de Android, ícono, pantalla de arranque, barras del sistema en los dos temas y compartir listas.
- Comprimir el arte y dejar afuera el que no se usa. Meta: un .apk de menos de 60 MB.
- Guía corta: actualizar el reglamento, armar el .apk e instalarlo encima sin perder datos.
- Decidir si el servidor se conserva. Hasta acá sigue funcionando como siempre.

**Lista cuando:** se juega una partida entera sólo con el teléfono.

## Cómo va (2026-12-18)

Se hizo en otro orden que el de las olas: primero todo lo que no necesita instalar herramientas.

| Ola | Estado |
|---|---|
| 23 | Hecha. Instalado en el teléfono del usuario el 2026-12-18; todo anda, oráculo incluido |
| 24 | Hecha. 249 de 249 pedidos del Codex iguales entre servidor y local |
| 25 | Hecha, con respaldo en archivo. Falta la prueba de desinstalar y reinstalar en el teléfono |
| 26 | Hecha. Con las 58 preguntas actuales (las 41 originales más las de efectos y foros), entre las 5 primeras: 50 en el servidor y 50 en local |
| 27 | Hecha, en el navegador. Las fotos no se reducen antes de guardar: límite de 8 MB cada una |
| 28 | Botón atrás, ícono, arranque y arte sin uso fuera. El .apk pesa 48 MB (meta: menos de 60). Guía en [`doc/guias/APK.md`](../guias/APK.md). Falta jugar una partida sólo con el teléfono |

## Riesgos

| Riesgo | Qué se hace |
|---|---|
| El oráculo encuentra peor que hoy | Medir con las mismas 41 preguntas antes de dar por hecha la ola 26 |
| Dos versiones de la misma consulta se separan | Código compartido y test comparativo (ola 24) |
| Se pierde el teléfono o se desinstala la app | Respaldo en archivo desde la ola 25 |
| Se pierde la clave de firma | Sin ella no se puede actualizar encima: habría que desinstalar. Respaldarla en la ola 23 |
| El arranque se hace lento por cargar 6 MB | Medirlo en la ola 23, en el teléfono real |

## Límites

- El .apk lleva adentro el reglamento de Games Workshop. Es para el teléfono del usuario: no se publica, no se
  sube al repo (que es público) ni se pasa a otros.
- Cuando salga una errata nueva hay que bajar y traducir en la computadora, y armar otro .apk.
- Mesas, reservas y datos del club no van.
- Sólo Android.

## Qué hace falta del usuario

1. Ok para descargar e instalar el JDK y el SDK de Android.
2. Modelo y versión de Android del teléfono, y un cable USB o permitir instalar apps de origen desconocido.
3. Cargar la clave de DeepSeek en el teléfono con sus propias manos.
