---
tipo: roadmap
grupo: Etapas
estado: En curso
orden: 4
spec: Borrador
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

## Qué hace

El teléfono avisa cuando:

- llega un mensaje;
- llega o se acepta una solicitud de amistad;
- alguien acepta un pedido propio.

## Casos

- **Mensajes:** el aviso llega si ese chat no está abierto en la pantalla.
- **Permiso de notificaciones:** se pide en un momento con sentido, por ejemplo después del primer chat o del primer pedido, no al abrir la app por primera vez.
- **Al tocar el aviso,** se abre la pantalla que corresponde: el chat, la solicitud o el pedido.
- **Contenido del aviso:**
  - nunca lleva datos privados (DNI, teléfono, mail ni patente);
  - propuesta: dice "Nuevo mensaje de Juan" sin el texto, porque se ve con el teléfono bloqueado.
- **Preferencias:** en *Mi perfil* se puede apagar cada tipo de aviso.
- **Al cerrar la sesión o borrar la cuenta,** se borra el registro de ese teléfono, y deja de recibir avisos.
- **Cómo se mandan:**
  1. Cuando cambia algo en la base, una Edge Function de Supabase arma el aviso.
  2. Lo manda por el servicio de avisos de Expo.
  3. El token de acceso de Expo queda en los secretos de Supabase, nunca en la app.

## Fuera de alcance

- Avisos de publicidad.
- Avisos por mail.

## Datos que toca

- **Tabla nueva de dispositivos:** por cada teléfono, la persona, el token de Expo, la plataforma y la fecha. Con RLS: cada persona ve y borra solo los suyos.
- **Preferencias de avisos:** en `perfiles` o en una tabla aparte.
- **Código nuevo:** una Edge Function en `supabase/functions/`.
- **Dependencias,** con `npx expo install`: `expo-notifications`, más su complemento en `app.json`.
- **Proyecto de EAS:** hace falta para los tokens de Expo, y en Android también las credenciales de Firebase. Se comparte con la [etapa 5](etapa-5-tiendas.md).
- **Documentos:** [arquitectura.md](../arquitectura.md), [modelo-de-datos.md](../modelo-de-datos.md) y [desarrollo.md](../desarrollo.md).

## Controles ISO y ley

- **Privacidad:** control 5.34 (privacidad y protección de datos personales) e ISO/IEC 27701. El token es un dato personal, y el aviso lleva lo mínimo.
- **Proveedores:** los avisos pasan por Expo, Apple y Google, que ya están en el [registro de proveedores](../sgsi/README.md#proveedores): se actualizan sus datos y su contrato, y se suman a la [política de privacidad](politica-de-privacidad-y-consentimiento.md). Controles 5.14 (transferencia de información) y 5.19 a 5.22 (proveedores).
- **Secretos:** el token de acceso de Expo queda solo en Supabase. Control 5.17 (información de autenticación).
- **Acceso:** RLS en la tabla de dispositivos. Control 8.3 (restricción del acceso a la información).

## Cómo se prueba

- **Jest:**
  - armar el texto del aviso sin datos privados;
  - decidir si se avisa según las preferencias y el chat abierto.
- **A mano, en teléfonos de verdad:**
  - con la app abierta, en segundo plano y cerrada;
  - tocar el aviso;
  - apagar un tipo de aviso;
  - cerrar la sesión.

## Preguntas abiertas

- **¿El aviso de un mensaje muestra el texto?**
- **¿Hay avisos en la web?**
- **¿Se avisa de los pedidos nuevos cerca?** Necesita la [etapa 3](etapa-3-mapa-y-ubicacion.md).

Parte de las [etapas del roadmap](../roadmap.md#etapas).
