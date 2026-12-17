---
area: Operación
clase: Decisión
tipo: decision
estado: Aceptada
fecha: 2026-12-13
---
# 0037 — Lanzamiento por tienda y actualizaciones compatibles

## Contexto

La instalación pública debe funcionar sin Expo Go ni el equipo de desarrollo. Las verificaciones y los plazos de las tiendas difieren.

## Alternativas y decisión

En vez de distribuir APK o TestFlight como vía pública, publicar gratis en Argentina por Google Play y App Store, cada una cuando esté aprobada. Primer alcance: Inicio con Historias, Market, Mapa, Chats y Perfil. [Configuración](../../eas.json) en `briwkzs-team`, canales separados y [huella del runtime](../../app.json) para limitar [EAS Update](https://docs.expo.dev/eas-update/runtime-versions/) a versiones compatibles.

## Consecuencias

Los cambios nativos requieren compilación nueva. Publicar una actualización es una operación explícita, no una consecuencia de fusionar un PR. Probar en el canal previo, comprobar variables y conservar una versión de retorno compatible. [Requisitos de tiendas](../roadmap/etapa-5-tiendas.md).
