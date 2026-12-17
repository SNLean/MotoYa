---
area: Ingeniería
clase: Decisión
tipo: decision
estado: Aceptada
fecha: 2026-12-05
---
# 0005 — Forzar versiones parcheadas de `glob` y `minimatch` con `overrides`

## Contexto

GitHub (Dependabot) marcó 4 alertas de seguridad moderadas en `glob` y `minimatch`, dos librerías para buscar archivos por patrones. No las usamos directamente: llegan a través de Jest, ESLint y `@expo/fingerprint` (la herramienta de Expo que calcula la "huella" del proyecto al compilar). Ninguna termina dentro de la app que se instala en el teléfono, y los fallos solo se aprovechan si alguien controla los patrones de búsqueda, cosa que no pasa en este proyecto.

Expo SDK 58 y Jest 30 todavía no publicaron versiones que traigan las librerías corregidas, así que `npx expo install --fix` no las resuelve. No queremos usar `npm audit fix --force` ni cambiar de versión mayor de Expo o React Native.

## Decisión

Usar `overrides` en `package.json` para que npm instale `glob` ^14.0.6 en lugar de 10.x/13.x y `minimatch` ^11.0.8 en lugar de 7.x–11.0.7. Los rangos son acotados: no tocan `minimatch` 3.x (no afectada) ni `glob` 7.x (su forma de uso cambió por completo en versiones nuevas).

## Consecuencias

- Se cierran las alertas de `minimatch` y la de `glob` sobre patrones de `ignore`; las pruebas, la cobertura, el lint, el typecheck, `@expo/fingerprint` y `expo-doctor` siguen funcionando.
- Queda abierta la alerta de `glob` 7.2.3 (la usa Jest a través de `@react-native/jest-preset` para medir cobertura): actualizarla rompería esa herramienta y el código con el fallo no existe en esa versión. Se puede descartar en GitHub como "el código vulnerable no se usa". *(Agregado después, en la [0009](0009-test-exclude-7-sin-glob-7.md): la alerta se cerró forzando `test-exclude` 7, que ya no usa `glob` 7.)*
- Al subir de SDK de Expo o de Jest hay que revisar si estos `overrides` siguen haciendo falta y quitarlos cuando las dependencias ya traigan las versiones corregidas.
