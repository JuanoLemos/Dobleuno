# ADR-013 — App instalable (.apk) con modo local, sin servidor

| Campo | Valor |
|---|---|
| **Decisión** | La app se instala como .apk (Capacitor 9) y funciona sin servidor: la API se contesta en el teléfono con el reglamento empaquetado, y el oráculo llama a DeepSeek directo con la clave que carga el usuario. |
| **Estado** | Aceptado |
| **Fecha** | 2026-12-17 |
| **Olas** | 23 a 28 |
| **Supersedes** | N/A (ADR-012 sigue valiendo para el modo servidor, que hoy no se despliega) |
| **Impacto** | `apps/web/src/local/`, `apps/web/android/`, `lib/api.ts`, `doc/guias/APK.md` |

## Contexto

Con la decisión de uso privado del 2026-12-16 (el reglamento es de Games Workshop y no se publica), el
despliegue en un VPS dejó de tener sentido: la app la usa una sola persona, en la mesa, muchas veces sin
señal. Mantener un servidor prendido para eso cuesta plata y atención, y la app ya era una PWA mobile-first.

## Decisión

1. **Capacitor 9** envuelve el mismo cliente React; no hay una segunda app. El proyecto Android vive en
   `apps/web/android` y se arma con `npm run build:apk` + `gradlew assembleRelease`.
2. **Modo local** (`MODO_LOCAL`: nativo o `VITE_LOCAL=1` para probar en la PC). `api()` no sale a la red:
   delega en `local/rutas.ts`, que contesta las mismas rutas con las mismas formas que el servidor.
3. **El reglamento va empaquetado** (`public/datos/reglamento.json`, ~45 MB), generado desde la base y
   **nunca versionado**: es contenido de Games Workshop.
4. **Búsqueda del oráculo rehecha para el teléfono** (`local/busqueda.ts`): mismo stemmer Snowball, mismas
   palabras vacías y mismo puntaje que `ts_rank_cd` de Postgres, medida con `npm run eval:local` contra
   el set de preguntas del servidor. Sin pgvector ni embeddings en el teléfono.
5. **DeepSeek desde el teléfono** (`local/deepseek.ts`) con el HTTP nativo de Capacitor (sin CORS). La
   **clave la carga el usuario** en Ajustes y queda en el almacenamiento privado: nunca dentro del .apk,
   del que se puede extraer cualquier texto.
6. **Datos propios en archivos** de la carpeta privada (`local/archivos.ts`): Android no la vacía por falta
   de espacio, cosa que sí puede hacer con el almacenamiento del navegador. Respaldo manual en un archivo
   (`local/respaldo.ts`), que desde la ola 31 incluye consultas al oráculo y favoritos.
7. **Firma fuera del repo:** keystore y contraseñas en `C:\Users\…\dev\firma`, enlazadas por la propiedad
   Gradle `dobleunoFirma`.

*Alternativas descartadas:*
- **Seguir con servidor + PWA:** depende de señal y de un VPS para una sola persona.
- **Embeddings en el teléfono:** un modelo local pesa cientos de MB y la búsqueda por texto, medida, alcanza.
- **Clave de DeepSeek embebida:** cualquiera que tenga el .apk la extrae y gasta el saldo.

## Consecuencias

- ✅ Anda sin señal salvo el oráculo, que necesita internet para DeepSeek.
- ✅ Sin servidor que mantener ni pagar; el modo servidor sigue intacto para desarrollo.
- ✅ Una sola base de código para web y teléfono.
- ⚠️ Dos implementaciones de la API (servidor y `local/`) que deben dar lo mismo: lo cuidan los tests de
  modo local y la lógica compartida de ADR-015.
- ⚠️ El .apk pesa ~50 MB por el reglamento adentro.
- ⚠️ Reinstalar (desinstalando) borra los datos si no hay respaldo; instalar encima no.
