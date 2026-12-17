---
area: Comunidad
clase: Roadmap
tipo: roadmap
grupo: Etapas
estado: En curso
orden: 4
---
# Etapa 4 — Notificaciones push

Mensajes, solicitudes de amistad y pedidos aceptados.

La [campana y la bandeja](../../src/components/notificaciones.tsx) ya muestran actividad del muro dentro de la app. Las [amistades](../../supabase/pruebas/amistades_en_vivo.sql) se actualizan por Realtime. Sigue pendiente el envío con la app cerrada: para probar [push remoto](https://docs.expo.dev/versions/v58.0.0/sdk/notifications/) en Android hace falta una compilación propia.

Hecho:

- **Isla dinámica** ([decisión 0014](../decisiones/0014-isla-dinamica-con-expo-widgets.md)): el pedido que estás llevando se ve en la isla dinámica y en la pantalla bloqueada del iPhone. La maneja la app, sin servidor. El código, la configuración y `eas.json` están listos.

Falta:

- Confirmar la activación de Apple Developer y compilar la app de prueba propia ([pasos](../desarrollo.md#app-de-prueba-propia-development-build)). La isla de Viajes queda fuera de la beta.
- Las notificaciones push (`expo-notifications`): guardar el código de push de cada teléfono en Supabase, borrarlo al cerrar sesión y mandar los avisos desde el servidor con el servicio de push de Expo.
- Actualizar la isla desde el servidor con push (`enablePushNotifications` en el complemento de `expo-widgets`).
- En Android, que no tiene isla, una notificación fija con diseño propio para el pedido en curso.

Parte de las [etapas del roadmap](../roadmap.md#etapas).
