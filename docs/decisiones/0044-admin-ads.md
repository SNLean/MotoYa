---
area: Comunidad
clase: Decisión
tipo: decision
estado: Aceptada
fecha: 2026-12-15
---
# 0044 — Administración web de Ads

## Contexto

El titular quiere administrar las [promociones gratuitas](0043-promociones.md) en `admin.motosargentina.com`, separado del perfil de la app.

## Decisión

El [panel web](../../infra/admin/index.html) usa [contraseña de Supabase Auth](https://supabase.com/docs/guides/auth/passwords), código de ingreso por correo y el rol del perfil en el servidor. Una clave compartida no identifica al responsable. No se incluye una clave de servicio ni se guarda una contraseña en el sitio. La decisión inicial de mantener la sesión en memoria y cerrarla a los 30 minutos se reemplaza por [0045](0045-sesion-admin.md). Las RPC vuelven a verificar el rol en cada operación.

## Consecuencias

Se retira la administración de Perfil; el Muro sigue mostrando promociones. La [compilación](../../infra/admin/armar.mjs) separa los entornos y rechaza referencias cruzadas. `npm run admin` sirve Frankfurt en `http://127.0.0.1:4175`. `npm run admin:armar` solo genera `infra/admin/dist/produccion`. El [sitio nginx](../../infra/admin/nginx.conf) requiere un certificado propio y raíz `/var/www/motoya-admin`. No se mezcla con la web pública.

El 15/12/2026 se publicó la prueba web en Hostinger con DNS A y HTTPS de Let's Encrypt. `node --env-file=.env.desarrollo.local infra/admin/armar.mjs --prueba-web` genera `infra/admin/dist/prueba-web` para `/var/www/motoya-admin-frankfurt`; nginx usa esa raíz y la referencia de Frankfurt en ambas directivas de la CSP. Antes de pasar a producción: validar con el titular, aplicar la migración y permisos en el proyecto de destino y confirmar allí la cuenta administradora. Cambiar juntos raíz y CSP. Para retirar el servicio, deshabilitar el sitio y revocar el permiso en el entorno correspondiente.
