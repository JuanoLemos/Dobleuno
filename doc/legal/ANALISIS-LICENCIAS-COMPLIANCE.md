# Análisis legal: licencias + compliance — Dobleuno

**Fecha original:** 2026-07-09 | **Última revisión:** 2026-12-16 (post-v2.0.0, commit `ca04ba3`)
**Scope:** `apps/web`, `apps/server`, `packages/shared`, `scripts`, `doc`
**Disclaimer:** esto NO es consejo legal formal. Para riesgos materiales (carta de GW, reclamo por datos personales, demanda de terceros), consultar un abogado real (IP de juegos de mesa + protección de datos AR/LATAM).

**Qué se verificó en esta revisión:** el código del repo y el `robots.txt` de tow.whfb.app. Los términos de Games Workshop y de DeepSeek **no** se volvieron a leer: lo que se cita de ellos es de julio.

---

## Decisión vigente: uso privado (2026-12-16)

El autor decidió usar Dobleuno **sólo para sí mismo, sin publicarlo**. Corresponde al primer escenario de la §3 (🟢 bajo): baja mucho la exposición, aunque no equivale a tener permiso de GW.

Mientras siga vigente:

- No se despliega en un servidor accesible desde internet ni se le da acceso a otras personas.
- El corpus (`data/`) y los dumps de la base no se comparten ni se suben al repo, que es público. Verificado el 2026-12-16: el historial no contiene `data/raw/`, `data/processed/` ni `data/translated/`.
- Las acciones de la §9 quedan en pausa, salvo la 2, ya hecha.

Abrirla a alguien más, aunque sea a un solo club, deja sin efecto esta decisión y reactiva la §9. La alternativa preferida para ese caso es la opción B: resúmenes propios y links a la fuente.

---

## TL;DR

1. **🔴 Games Workshop: el riesgo subió.** En julio la app parafraseaba. Desde la v1.2.0 el Codex muestra el texto completo de las reglas, y después de la v2.0.0 se le sumó una traducción al español. La defensa "no reproduce texto literal" **ya no existe**. Ver §3.

2. **✅ Corregido: la app y la licencia afirmaban algo falso.** Hasta el 2026-12-16, `/legal/terms` y `LICENSE.md` decían que Dobleuno "parafrasea" y "no reproduce texto literal extenso". Ahora describen lo que la app muestra.

3. **🟡 Datos personales: mejoró mucho, quedan huecos.** Ya hay política de privacidad, términos, consentimiento en el registro, borrado y exportación de cuenta. Pero la política no menciona fotos, crónicas, reservas ni Google Fonts, y el borrado deja las fotos en disco. Ver §4.

4. **🔴 `/api/ask` sigue abierto y sin límite.** Cualquiera puede gastar la cuota de DeepSeek sin cuenta, y sin haber aceptado que su pregunta viaja a China. Ver §6.

**Recomendación:** no abrir la app al público hasta resolver los puntos 1 a 8 de la §9. Para el punto 1, la consulta con un abogado va antes que cualquier arreglo técnico.

---

## 1. Qué cambió desde julio

| Hallazgo de julio | Estado | Detalle |
|---|---|---|
| Falta `LICENSE.md` | ✅ Resuelto | Existe, con atribuciones |
| Falta `NOTICE.md` | ❌ Abierto | Las atribuciones viven en `LICENSE.md` |
| Disclaimer de no afiliación en la UI | ✅ Resuelto | Footer de la app, footer del Codex, `/sobre` y `/legal/terms` |
| Disclaimer en el meta de `index.html` | ❌ Abierto | La descripción nombra la marca, sin aclaración |
| Repo llamado `old-world-builder` | ✅ Resuelto | Es `JuanoLemos/Dobleuno`, y es **público** |
| Privacy Policy y ToS | 🟡 Parcial | Existen, pero desactualizados (§3 y §4) |
| Consentimiento en el registro | ✅ Resuelto | Checkbox obligatorio que nombra a DeepSeek y OpenAI |
| `DELETE /api/account`, `GET /api/me/export` | 🟡 Parcial | Existen sin botón en la UI, y no cubren todo (§4) |
| Google Fonts desde el CDN | ❌ Abierto | `apps/web/index.html:14-19` |
| Rate limit en `/api/ask` | ❌ Abierto | Tampoco pide sesión (§6) |
| Sanitización de lo que va a DeepSeek | ❌ Abierto | Ahora también viajan datos de las crónicas (§5) |
| Backups de Notepad++ | 🟡 Parcial | `nppBackup/` está ignorado por git; la carpeta sigue en disco |
| Licencias de dependencias Apache-2.0 | ❌ Abierto | No hay listado en la app |

---

## 2. Licencias

### Licencia del proyecto

`LICENSE.md` declara CC BY 4.0:

- **✅ Corregida la afirmación falsa** de que la app no reproduce el texto de las reglas (2026-12-16).
- **🟡 "No comercial" no está en la licencia.** README, footer y `/sobre` presentan el proyecto como de uso no comercial, pero CC BY 4.0 permite expresamente el uso comercial, y `/legal/terms` lo repite. Lo no comercial es la intención del autor, no una condición para terceros. Si se quiere exigir, hace falta otra licencia.
- **🟡 CC BY no está pensada para software.** Creative Commons recomienda no usar sus licencias para código. Lo habitual es MIT, Apache-2.0 o AGPL para el código, y CC para la documentación y el arte propio.

La licencia del proyecto **no puede cubrir el texto de las reglas**: es de GW, y Dobleuno no tiene derechos para otorgar sobre él. `LICENSE.md` lo excluye de forma explícita.

### Dependencias

El inventario de julio dio todo permisivo (MIT, Apache-2.0, BSD, ISC), sin GPL ni AGPL. **No se rehízo en esta revisión**, y desde entonces entraron dependencias nuevas (por ejemplo `multer` y `react-helmet-async`). Regenerarlo con `npx license-checker --production` antes de publicar.

Las Apache-2.0 piden conservar el texto de la licencia al redistribuir. Alcanza con un archivo de avisos de terceros dentro de la app o de la imagen.

---

## 3. 🔴 Contenido de Games Workshop — riesgo principal

### Qué hace la app hoy

| | Julio (v0.8) | Hoy (post-v2.0.0) |
|---|---|---|
| Contenido | 9 unidades y 5 reglas escritas a mano | 1796 reglas, 751 ítems y 577 unidades |
| Forma | Paráfrasis | Texto tal como lo publica la fuente |
| Traducción | No | 1795 reglas y 751 ítems al español, con DeepSeek |
| Acceso | — | `/reglas`, `/items` y la API de lectura, **sin login** |
| Copias | — | Base del servidor y caché en el dispositivo de cada usuario |

### Por qué importa

- **Reproducción completa.** Las mecánicas de un juego en general no se protegen por derecho de autor, pero el texto que las expresa sí. Parafrasear se apoyaba en esa diferencia; mostrar el texto completo la pierde.
- **La traducción es un acto aparte.** Traducir una obra es, en principio, un derecho exclusivo del titular (en Argentina, Ley 11.723 art. 2). No es un atenuante: suma una segunda cuestión.
- **"Fair use" es una defensa débil acá.** Es doctrina de Estados Unidos y se evalúa caso por caso. Argentina no tiene un equivalente general: el derecho de cita (Ley 11.723 art. 10) es acotado. Y aun con criterio estadounidense, publicar el reglamento entero, para el mismo uso que el original, juega en contra.
- **"Nominative use" cubre otra cosa.** Ayuda a justificar que se *nombre* la marca. No autoriza a reproducir el texto.
- **No ser comercial ayuda, pero no habilita.** Puede influir en el daño y en la voluntad de GW de actuar.
- **El disclaimer evita confusión de marca.** No otorga permiso sobre el contenido.
- **Que la fuente sea otro sitio no lo resuelve.** tow.whfb.app es comunitario, no oficial. No consta que tenga licencia de GW ni que pueda cederla.

### Uso con IA

En julio, los términos del sitio de GW decían:

> "Any use of website content to train generative artificial intelligence (AI) technologies is expressly prohibited."

Dobleuno no entrena modelos, pero **sí envía el texto de las reglas a DeepSeek**: el corpus de reglas e ítems para traducirlo, y los fragmentos recuperados en cada pregunta al oráculo. Según lo relevado en julio, DeepSeek puede entrenar por defecto con lo que recibe por API. El texto se tomó de tow.whfb.app y no del sitio de GW, así que no está claro que esa cláusula aplique. Es una pregunta para el abogado.

### Modelo de riesgo

| Escenario | Riesgo |
|---|---|
| Uso local del autor, sin publicar | 🟢 Bajo |
| Club con acceso cerrado (login para ver el Codex) | 🟡 Medio |
| **App pública y gratuita, Codex sin login — configuración actual si se despliega** | 🔴 Alto |
| Cualquier monetización (ads, suscripción, donaciones atadas a funciones) | 🔴 Muy alto: no hacerlo sin licencia de GW |

### Mitigantes vigentes

- `noindex` y `robots.txt` en las páginas del Codex ([ADR-011](../arch/ADR-011-codex-react-noindex.md)). Son pedidos a los buscadores, **no control de acceso**.
- El corpus no está en el repo ni en el bundle: `data/raw/`, `data/processed/` y `data/translated/` están en `.gitignore`. Esto reduce la exposición del repo público, **no la de la app**, que sirve el texto a quien lo pida.
- Disclaimer de no afiliación y reconocimiento de marca visibles.
- Sin monetización.
- No hay constancia de un deploy público: la imagen sólo corrió en CI.

### Opciones para bajar el riesgo

| Opción | Efecto | Costo |
|---|---|---|
| **A. Login obligatorio para el Codex y su API** | Deja de ser publicación abierta. No elimina el problema | Bajo |
| **B. Mostrar resumen propio y link a la fuente** | Recupera la posición de julio. Es la que más baja el riesgo | Alto: reescribir el contenido |
| **C. Pedir permiso a GW** | La única que lo resuelve de fondo | Incierto, y expone el proyecto |
| **D. Seguir igual y publicar** | Ninguno | Riesgo 🔴 asumido a conciencia |

**Recomendación:** A antes de cualquier deploy, y evaluar B con un abogado. Con A sola, la app sigue reproduciendo el texto completo.

### Si llega un reclamo

1. No contestar en caliente ni discutir el fondo.
2. Sacar de línea el Codex, el oráculo y `/api/{rules,items,units,kb}`. Conservar registro de qué se publicó y cuándo.
3. Frenar el mirror y las traducciones.
4. Consultar a un abogado antes de responder.

Hoy no hay un interruptor para apagar sólo el Codex: habría que bajar la app entera o desplegar un cambio. Conviene tenerlo antes de publicar.

### La fuente: tow.whfb.app

`scripts/mirror-tow.ts` se identifica con User-Agent propio, consulta `robots.txt`, espera 2 s entre pedidos y no vuelve a bajar lo que ya tiene. El `robots.txt` (verificado el 2026-12-16) no cambió desde julio: permite todo salvo `/api/*`, `/apps/*`, `/public/apps/*` y `/regenerate`.

Tres correcciones al análisis de julio:

- **Ya no son unas 125 URLs escritas a mano.** El manifest sale de los sitemaps y cubre el sitio completo (3124 páginas).
- **`hiQ v. LinkedIn` no respalda este uso.** Ese caso trató sobre acceso a datos públicos bajo la ley estadounidense de delitos informáticos, no sobre derecho de autor. Cumplir `robots.txt` habla de buena conducta técnica, no de permiso para republicar.
- **Si `robots.txt` no responde, el script asume que todo está permitido.** Sería más prudente que se detuviera.

No hay registro de contacto con quienes mantienen el sitio. Avisarles es cortesía básica: se replica su trabajo de compilación entero. Si publican términos que lo prohíban o piden frenar, parar.

---

## 4. 🟡 Datos personales (Ley 25.326 AR / GDPR / LGPD)

### Qué se guarda

| Dato | En la política de privacidad |
|---|---|
| Email, nombre, avatar, contraseña (hash) | ✅ |
| IP y user-agent de cada sesión | ✅ |
| Listas y batallas | ✅ |
| Reservas de mesas (quién juega y cuándo) | ❌ |
| Crónicas y fotos, que pueden mostrar a **otras personas** | ❌ |

### Qué falta

1. **🔴 El borrado de cuenta deja las fotos.** `DELETE /api/account` borra las filas en cascada, pero nunca llama a `deleteUpload()`: los archivos quedan en el volumen, accesibles para quien conserve la URL. La respuesta le dice al usuario que sus datos fueron eliminados. Además, el log guarda su email después de borrarlo.
2. **🔴 La exportación está incompleta.** `GET /api/me/export` trae perfil, listas y batallas. Faltan reservas, crónicas y fotos.
3. **🟡 Los derechos no se pueden ejercer desde la app.** La política promete la descarga "desde la sección de tu cuenta", pero ninguna pantalla llama a esos endpoints. La alternativa que ofrece es GitHub, donde los issues son públicos: hace falta un contacto privado.
4. **🟡 Fotos de terceros.** Al hacer pública una crónica no se pide confirmar que las personas retratadas están de acuerdo. Especialmente delicado si hay menores en el club.
5. **🟡 Metadatos de las fotos.** El cliente reprocesa las imágenes grandes, lo que elimina los metadatos, pero deja pasar sin tocar las chicas y las que fallan. El servidor no los limpia, así que una foto puede publicar su ubicación GPS.
6. **🟡 Google Fonts.** Cada visita le pasa la IP a Google, incluso sin cuenta, y la política no lo dice. Un tribunal de Múnich lo consideró violatorio del GDPR (LG München I, 20/01/2022, 3 O 17493/20). Se arregla sirviendo las fuentes desde la app.
7. **🟡 Retención y backups.** [deploy.md](../guias/deploy.md) conserva 7 días los backups de la base. La política no informa plazos, ni aclara que lo borrado sobrevive en los backups hasta que rotan. Los de fotos no tienen rotación documentada.
8. **🟢 OpenAI figura de más.** La política y el consentimiento dicen que las preguntas van a OpenAI. En producción no pasa: la app no arranca si `OPENAI_API_KEY` está definida. Corregirlo, o dejarlo si se piensa usar.
9. **🟢 Ubicación del servidor.** La política afirma que los datos están en la UE (Hetzner). Todavía no hay servidor: confirmarlo al desplegar.

### Transferencia internacional

Las preguntas y los datos de las partidas van a DeepSeek, en China. Según el análisis de julio, sin nivel de protección adecuado hace falta consentimiento expreso (Ley 25.326 art. 12, Decreto 1558/01).

- **Usuarios registrados:** 🟡 aceptan el envío de *preguntas*. El texto no menciona las crónicas.
- **Visitantes sin cuenta:** 🔴 pueden usar el oráculo sin haber aceptado nada.

---

## 5. 🟡 Qué se envía a DeepSeek

| Función | Qué viaja | ¿Datos personales? |
|---|---|---|
| Traducción del corpus | Texto de reglas e ítems | No (pero ver §3) |
| Oráculo | La pregunta, tal cual, la lista de nombres de reglas y fragmentos de reglas | Sólo si el usuario los escribe |
| Crónicas | Nombre de la partida, unidades, hitos y preferencia de estilo | Posible: son campos de texto libre |

El servidor no agrega email, nombre ni ID del usuario a los pedidos. Las fotos tampoco se envían.

**Términos de DeepSeek (relevados en julio, reconfirmar):** datos en China, entrenamiento con datos de la API permitido por defecto, retención sin plazo definido, sin SOC 2.

**Recomendaciones:** avisar junto al campo del oráculo y al generar una crónica que el texto se envía a DeepSeek; filtrar emails y teléfonos antes de enviar; si el proyecto crece, evaluar un proveedor con acuerdo de tratamiento de datos.

---

## 6. 🔴 `/api/ask` abierto

`apps/server/src/routes/ask.ts` no usa `requireAuth` y el server no tiene ningún límite de uso, aunque ADR-005 promete 10 preguntas por minuto y 100 por día. Consecuencias:

- **Costo:** un script puede agotar el saldo de DeepSeek.
- **Privacidad:** se transfieren datos sin consentimiento (§4).
- **GW:** sirve contenido derivado de las reglas a cualquiera.

**Acción:** exigir sesión y limitar por usuario. Si se lo deja abierto, limitar por IP y mostrar el aviso antes de preguntar.

---

## 7. 🟡 Marca y arte

- "Dobleuno" y el sigilo son propios. Nombrar el juego es uso descriptivo razonable mientras se aclare la no afiliación.
- La descripción de `index.html` es "El compañero de mesa para Warhammer: The Old World". El artículo "El" puede sonar a producto oficial; "Compañero de mesa no oficial para…" lo evita.
- El arte de `apps/web/public/brand/` se generó con IA, y al menos un prompt versionado (`.img-batch2.json`) pide explícitamente estética de "Warhammer The Old World". Revisar que ninguna pieza se parezca a arte, heráldica o personajes de GW, y confirmar los términos del generador.

---

## 8. 🟢 Secretos

`.env`, `nppBackup/` y el corpus están fuera de git. `apps/server/nppBackup/` sigue en disco: puede contener copias de `.env`, así que conviene borrarla. No entra en el alcance de esta revisión una auditoría de seguridad.

---

## 9. Qué hacer, en orden

| # | Acción | Esfuerzo | Prioridad | ¿Antes de publicar? |
|---|---|---|---|---|
| 1 | Consultar a un abogado de IP sobre el texto completo y la traducción (§3) | Externo | 🔴 | Sí |
| 2 | ✅ Corregir "parafrasea" en `/legal/terms` (es y en) y `LICENSE.md` | Hecho | — | — |
| 3 | Login obligatorio para el Codex y su API de lectura | Bajo | 🔴 | Sí |
| 4 | Sesión y límite de uso en `/api/ask` | Bajo | 🔴 | Sí |
| 5 | Borrar las fotos del disco al eliminar la cuenta, y no loguear el email | Bajo | 🔴 | Sí |
| 6 | Completar la exportación y sumar ambos botones en la UI | Medio | 🔴 | Sí |
| 7 | Actualizar política y consentimiento: fotos, crónicas, reservas, Google, plazos, contacto privado | Bajo | 🔴 | Sí |
| 8 | Servir las fuentes desde la app | Bajo | 🟡 | Sí |
| 9 | Limpiar metadatos de las fotos en el server | Bajo | 🟡 | Recomendado |
| 10 | Interruptor para apagar Codex y oráculo | Bajo | 🟡 | Recomendado |
| 11 | Confirmación sobre personas retratadas al publicar una crónica | Bajo | 🟡 | Recomendado |
| 12 | Resolver licencia: código vs. contenido, y "no comercial" | Decisión del autor | 🟡 | Recomendado |
| 13 | Avisar a quienes mantienen tow.whfb.app | Bajo | 🟡 | Recomendado |
| 14 | `NOTICE.md`, licencias de terceros e inventario actualizado | Bajo | 🟢 | No |
| 15 | Que el mirror se detenga si `robots.txt` no responde | Bajo | 🟢 | No |

---

## Fuera de scope

❌ Redacción definitiva de los términos (la hace el dueño con un abogado).
❌ Contratos comerciales y NDAs.
❌ Auditoría de seguridad técnica (CVE, XSS, CSRF, injection).
❌ Respuesta a un reclamo de GW.

Para esos, derivar a un abogado con experiencia en IP de entretenimiento y juegos de mesa, y en protección de datos en LATAM (Ley 25.326 AR, LGPD BR).

---

## Historial

| Fecha | Cambio |
|---|---|
| 2026-07-09 | Análisis inicial, sobre v0.8 |
| 2026-12-16 | Revisión contra el código post-v2.0.0: texto completo y traducción de las reglas, crónicas y fotos, estado de las 12 acciones de julio, corrección de `hiQ v. LinkedIn` |
| 2026-12-16 | Decisión del autor: uso privado, sin publicar |

---

*Disclaimer reiterado: análisis informativo, no consejo legal formal. Ante una carta de GW, una notificación de la AAIP o la ANPD, o si se considera monetizar, contratar un abogado antes de tomar decisiones materiales.*
