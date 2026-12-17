---
area: Privacidad
clase: Roadmap
tipo: roadmap
grupo: Ley y tiendas
estado: En curso
orden: 6
---
# Borrar la cuenta y formularios de las tiendas

- [x] Implementación local en app y web ([0034](../decisiones/0034-baja-y-recuperacion.md)). Comprobar primero en desarrollo.
- [x] Desarrollo, 13/12: desplegar `gestion-cuenta` y configurar `pg_cron`, `pg_net` y `project_url` en Vault.
- [x] SMTP de Auth y secreto de las funciones configurados en desarrollo.
- [x] Desarrollo web: desactivación por código, cierre de sesiones, plazo de 360 días, reactivación por código y nuevo ingreso verificado. Perfil conservado y sin eliminación pendiente.
- [x] Desarrollo web: tras la eliminación definitiva de la cuenta de prueba, se verificó que no quedaron usuarios, perfiles, sesiones, nacimientos, consentimientos, códigos de gestión ni bajas pendientes. Sin archivos para probar la limpieza de medios.
- [ ] Verificar tareas y reintentos con archivos, incluyendo la limpieza de Historias, antes de pasar a producción.
- [ ] Ensayar con dos cuentas de prueba [baja](../../supabase/pruebas/gestion_cuenta.sql) y [visibilidad](../../supabase/pruebas/visibilidad_cuentas.sql): código cruzado, reutilizado y vencido, sesión previa en otro teléfono, chats directos y grupos, publicaciones, recuperación y eliminación de archivos. Comprobar que no se reactiva lo ya vencido ni una cuenta purgada tras restaurar un respaldo.
- Completar los formularios de privacidad de Google Play y Apple.

Parte del [camino hacia la certificación ISO](../roadmap.md#camino-hacia-la-certificación-iso).
