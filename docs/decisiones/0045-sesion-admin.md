---
area: Comunidad
clase: Decisión
tipo: decision
estado: Aceptada
fecha: 2026-12-15
---
# 0045 — Persistencia de sesión de ADMIN

## Contexto

La sesión en memoria de [0044](0044-admin-ads.md) obligaba a repetir el ingreso al recargar. El titular quiere volver desde el mismo navegador incluso después de reiniciarlo.

## Decisión

El [panel](../../infra/admin/admin.js) usa la [persistencia y renovación de Supabase Auth](https://supabase.com/docs/guides/auth/sessions), con claves separadas por entorno. No se guarda la contraseña. Se retira el temporizador local de 30 minutos. Al restaurar se consultan la verificación por código y el permiso del servidor antes de mostrar datos.

## Alternativas y consecuencias

El almacenamiento de pestaña no cubre el reinicio del navegador. La sesión persistente permite volver desde el mismo perfil del navegador hasta salir, perder acceso o vencer la sesión. En equipos compartidos hay que cerrar sesión. Se conserva la política de seguridad de contenido y no se habilita caché HTTP.
