---
tipo: roadmap
grupo: Etapas
estado: En curso
orden: 4
---
# Etapa 4 — Notificaciones push

Mensajes, solicitudes de amistad y pedidos aceptados.

Hecho:

- **Isla dinámica** ([decisión 0014](../decisiones/0014-isla-dinamica-con-expo-widgets.md)): el pedido que estás llevando se ve en la isla dinámica y en la pantalla bloqueada del iPhone. La maneja la app, sin servidor. El código, la configuración y `eas.json` están listos.

Falta:

- Sacar la cuenta paga de Apple Developer y compilar la app de prueba propia ([pasos](../desarrollo.md#app-de-prueba-propia-development-build)), y recién ahí mirar la isla en un iPhone.
- Las notificaciones push (`expo-notifications`): guardar el código de push de cada teléfono en Supabase, borrarlo al cerrar sesión y mandar los avisos desde el servidor con el servicio de push de Expo.
- Actualizar la isla desde el servidor con push (`enablePushNotifications` en el complemento de `expo-widgets`).
- En Android, que no tiene isla, una notificación fija con diseño propio para el pedido en curso.

Parte de las [etapas del roadmap](../roadmap.md#etapas).
