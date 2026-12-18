# Guía — dobleUno en el teléfono (.apk)

**Fecha:** 2026-12-18 · Para uso propio: el .apk lleva el reglamento de Games Workshop adentro. No se publica,
no se sube al repo ni se pasa a otros.

## Qué es

La misma app web, envuelta con Capacitor, que contesta todo sin servidor:

| Parte | Dónde vive en el teléfono |
|---|---|
| Reglamento, objetos, unidades, erratas, listas de ejército y figuras | Dentro del .apk (`/datos/`), sólo lectura |
| Listas, batallas, crónicas | Archivos JSON en la carpeta privada de la app |
| Fotos de las crónicas | Archivos en la misma carpeta |
| Clave de DeepSeek | Preferencias de la app. La carga el usuario en Menú → Clave de DeepSeek y respaldo |

El oráculo y la redacción de crónicas necesitan internet y la clave. Lo demás anda en modo avión.

El código está en `apps/web/src/local/`. Se activa cuando la app corre en el teléfono o con
`VITE_LOCAL=1` (`npm run dev:local -w @dobleuno/web`, para probarlo en el navegador sin servidor).

## Qué hace falta en la computadora

- Node 24 o más (lo pide Capacitor 9).
- JDK 21 y el SDK de Android, sin Android Studio. En esta máquina:

  | Qué | Dónde |
  |---|---|
  | JDK 21 (Eclipse Temurin) | `C:\Users\jlemo\dev\jdk-21` |
  | SDK: plataforma 37.0, build-tools 37.0.0, platform-tools | `C:\Users\jlemo\dev\android-sdk` |
  | Ruta del SDK para Gradle | `apps/web/android/local.properties` (fuera de git) |

  Antes de compilar: `$env:JAVA_HOME = "C:\Users\jlemo\dev\jdk-21"`.
- La base local con el reglamento traducido, para armar el paquete de datos.

## Armar el .apk

1. **Paquete de datos** (cada vez que cambia el reglamento o se traduce algo). Necesita la base levantada:

   ```powershell
   npm run exportar:local -w @dobleuno/server
   ```

   Escribe `apps/web/public/datos/reglamento.json` y copia las figuras. Esa carpeta está en `.gitignore`.

2. **Web en modo local y copia al proyecto Android:**

   ```powershell
   npm run build:apk -w @dobleuno/web
   ```

   Compila sin service worker ni mapas de código, saca el arte que ninguna pantalla usa
   (`scripts/podar-apk.mjs`) y corre `cap sync android`.

3. **Ícono y pantalla de arranque** (sólo si cambia el escudo, o después de regenerar `android/`):

   ```powershell
   python apps/web/scripts/iconos-apk.py
   ```

4. **Compilar el .apk**, desde `apps/web/android`:

   ```powershell
   .\gradlew.bat assembleRelease
   ```

   Sale en `app/build/outputs/apk/release/app-release.apk`, firmado. Pesa unos 48 MB: 13 del reglamento,
   25 de figuras y 16 del arte. La primera vez tarda unos 5 minutos porque Gradle baja lo que necesita.

## Firma

Un .apk sólo se puede instalar encima de otro firmado con la misma clave. Si la clave se pierde, para
actualizar hay que desinstalar, y desinstalar borra los datos: antes, guardar un respaldo.

- La clave está en `C:\Users\jlemo\dev\firma\dobleuno.jks` y sus contraseñas en `firma.properties`, al lado.
  **Hay que copiar esa carpeta a otro lado** (un pendrive, otra nube): sin ella no se actualiza encima.
- `app/build.gradle` encuentra la firma por `dobleunoFirma` en `~/.gradle/gradle.properties`. Sin esa línea,
  `assembleRelease` arma un .apk sin firmar, que no se instala.
- Nada de la firma entra al repo. `.gitignore` además ignora `*.jks` y `*.keystore`.

## Instalar y actualizar

- Primera vez: pasar el .apk al teléfono y permitir instalar apps de origen desconocido, o con cable USB y
  `adb install`.
- Actualizar: instalar el .apk nuevo encima (`adb install -r`). Los datos quedan.
- Antes de cualquier cambio grande, Menú → Clave de DeepSeek y respaldo → **Guardar respaldo**. El archivo
  trae listas, batallas, crónicas y fotos. **Recuperar respaldo** reemplaza todo lo del teléfono.

## Cómo se verificó

| Prueba | Resultado |
|---|---|
| 249 pedidos del Codex, servidor contra local (`apps/web/scripts/comparar-local.ts`) | 249 iguales |
| Búsqueda del oráculo, 58 preguntas, sin DeepSeek (`eval-local.ts --sin-llm`) | entre las 5 primeras: 25 en los dos |
| Búsqueda del oráculo, 58 preguntas, con DeepSeek | entre las 5 primeras: 50 en los dos |
| Palabras reducidas a su raíz, contra `to_tsvector` de Postgres | idénticas en español e inglés |
| `apps/web/src/test/modo-local.test.ts` | 9 tests: Codex, listas, batallas, crónicas y respaldo de ida y vuelta |
| Recorrido en el navegador sin servidor, a 375 px | Codex, lista, batalla, crónica con foto, oráculo, clave y respaldo |

| `apksigner verify` del .apk | firmado (esquema v2) |

Falta probarlo en el teléfono: arranque, modo avión, botón atrás, compartir el respaldo e instalar encima.
