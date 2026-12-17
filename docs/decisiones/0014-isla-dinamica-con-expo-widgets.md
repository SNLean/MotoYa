---
area: Viajes
clase: Decisión
tipo: decision
estado: Aceptada
fecha: 2026-12-06
---
# 0014 — Isla dinámica con una Live Activity de expo-widgets

## Contexto

Quien lleva un viaje o un paquete necesita tenerlo a mano sin abrir la app. Los iPhone lo resuelven con las **Live Activities**: se ven en la isla dinámica (iPhone 14 Pro y posteriores) y en la pantalla bloqueada, que es lo que muestran también los iPhone sin isla. Piden iOS 16.1 o posterior.

Hay tres caminos:

- **`expo-widgets`**, que trae Expo SDK 58. Se escribe en TypeScript con las piezas de SwiftUI de `@expo/ui`, sin código nativo, y su plugin arma la extensión de iOS.
- Una extensión en Swift escrita a mano con un plugin de configuración propio. Es más código nativo para mantener, y `ios/` no se escribe a mano ([decisión 0001](0001-expo-y-expo-router.md)).
- Una librería de terceros. El proyecto prefiere los módulos oficiales de Expo.

Ninguno funciona en Expo Go: hace falta una app de prueba propia (*development build*), compilada con EAS y firmada con una cuenta paga de Apple Developer. Hasta tener esa cuenta, se sigue probando con Expo Go, y `expo-widgets` hace caer la app si se importa ahí (`requireNativeModule`).

La pantalla bloqueada la puede ver cualquiera que tenga el teléfono en la mano: lo que se muestre tiene que ser lo mínimo (ISO/IEC 27701, minimización, y control 5.34 de ISO/IEC 27001).

## Decisión

- **Una Live Activity, `ViajeEnCurso`, hecha con `expo-widgets`** (`src/widgets/viaje-en-curso.tsx`). Muestra el pedido que estás llevando: se prende al aceptarlo, cambia si cambia y se apaga al terminarlo («Llegamos» o «Lo entregué») o al cerrar sesión. Si hay varios aceptados, muestra uno.
- **Se maneja desde la app, sin servidor**: `enablePushNotifications` queda apagado hasta la etapa 4 del roadmap.
- **Muestra solo el primer nombre de quien pidió, el destino, si es viaje o envío, y el precio.** Nada de apellido, DNI, teléfono ni patente. Lo arma la función pura `datosDeLaIsla`, que tiene pruebas.
- **`expo-widgets` se carga solo en iOS y solo si el módulo nativo está** (`islaDisponible`, con `requireOptionalNativeModule`), con un `import()` dentro de `mostrarEnLaIsla`. Expo Go, Android y la web siguen como estaban.
- **Los pedidos suman el estado `terminado`**: lo marca quien lleva el pedido, y solo si estaba `aceptado`.
- **El identificador de la app es `com.motosargentina.app`**, en iOS y en Android: el dominio del proyecto al revés (`motosargentina.com`, [decisión 0013](0013-dominio-motosargentina-com.md)). Apple y Google no dejan cambiarlo después de publicar.
- **`eas.json` ya tiene los perfiles** `development`, `preview` y `production`. `expo-dev-client` se instala recién con la primera compilación: instalado, `npx expo start` deja de abrir Expo Go por defecto.

## Consecuencias

- La isla se ve recién con la app de prueba propia, que pide la cuenta de Apple Developer (USD 99 por año, la misma que hace falta para la App Store). Los pasos están en [desarrollo.md](../desarrollo.md#app-de-prueba-propia-development-build).
- El código de la isla corre aparte de la app, en la extensión de iOS. No puede usar nada de afuera de su función: ni el tema, ni constantes del archivo, ni hooks. Los colores de la paleta oscura van escritos adentro, y usa la letra del sistema porque Archivo no está en la extensión. Las reglas de diseño están en [identidad-visual.md](../identidad-visual.md#isla-dinámica).
- Sin push, la isla cambia solo cuando la app corre. Con la app cerrada sigue mostrando lo último hasta que se vuelve a abrir. Para actualizarla desde el servidor hace falta la etapa 4.
- No se guarda ni se manda ningún dato nuevo: la Live Activity vive en el teléfono, y Apple no recibe nada mientras no haya push. Al cerrar sesión se apaga en el momento.
- Android no tiene isla. Lo equivalente es una notificación fija con diseño propio (`createCustomNotification`, del mismo paquete), que queda para más adelante.
