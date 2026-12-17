---
area: Ingeniería
clase: Decisión
tipo: decision
estado: Aceptada
fecha: 2026-12-05
---
# 0001 — Expo y Expo Router para Android, iOS y web

## Contexto

MotoYa tiene que estar en Android y en iOS, y conviene poder verla también en el navegador. El equipo es chico y no quiere mantener dos apps nativas por separado.

## Decisión

Usar Expo (SDK 58) con React Native y TypeScript, y Expo Router para la navegación basada en archivos (`src/app/`).

## Consecuencias

- Un solo código para las tres plataformas, y se puede probar en el celular con Expo Go sin compilar.
- Las carpetas `ios/` y `android/` las genera Expo; lo nativo se configura en `app.json`.
- Expo cambia bastante entre versiones: antes de usar una API hay que revisar la documentación de la versión instalada.
- Una librería con código nativo que no viene en Expo Go obliga a usar una build de desarrollo.
- Para publicar en las tiendas se usa EAS Build (etapa 5 del [roadmap](../roadmap.md)).
