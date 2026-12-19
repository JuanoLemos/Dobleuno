# ADR-014 — App de una sola persona, sin ingreso y sin publicar

| Campo | Valor |
|---|---|
| **Decisión** | Dobleuno es de uso privado de una sola persona: no se publica ni se despliega, y la app no pide cuenta ni contraseña. |
| **Estado** | Aceptado |
| **Fecha** | 2026-12-16 (uso privado) · 2026-12-18 (sin ingreso) |
| **Ola** | 22 y marca |
| **Supersedes** | Parcialmente el modelo de cuentas de la Fase 1 (better-auth sigue en el servidor) |
| **Impacto** | Rutas de ingreso, `Encabezado`, `USUARIO_UNICO` en el servidor, ADR-012 (sin despliegue público) |

## Contexto

La revisión legal del 2026-12-16 concluyó que el corpus (reglas traducidas de Warhammer: The Old World) es
contenido de Games Workshop: distribuirlo o servirlo públicamente no es defendible, aunque la app sea
gratuita y no comercial. Sin público, las cuentas, el registro y los permisos de administración no protegen
nada y sí agregan pasos en el teléfono.

## Decisión

1. **No se publica:** ni deploy público, ni .apk compartido, ni reglamento en el repo (`data/` y
   `public/datos/` fuera de git). El código sí está en GitHub.
2. **Servidor:** se entra sin contraseña con la cuenta de `USUARIO_UNICO` (env), que no da permisos de
   administración; el arranque en producción la rechaza si está cargada.
3. **Cliente:** fuera Login, Register y AuthLayout; menú, portada, Batallas y Crónicas se usan sin cuenta.
   En el .apk (ADR-013) no hay servidor ni sesión.

*Alternativa descartada:* mantener cuentas "por si se publica". Si algún día hay licencia o un corpus
propio, las cuentas se recuperan del historial; mantenerlas hoy es costo sin uso.

## Consecuencias

- ✅ Menos pantallas y ningún paso de ingreso en el teléfono.
- ✅ La postura legal queda escrita y aplicada en el código y en el `.gitignore`.
- ⚠️ El modo servidor queda para desarrollo; ADR-008 (club single-tenant) y ADR-012 (contenedor) siguen
  siendo válidos técnicamente pero sin uso en producción.
- ⚠️ Si se publicara en el futuro, hay que reintroducir autenticación y revisar ADR-012.
