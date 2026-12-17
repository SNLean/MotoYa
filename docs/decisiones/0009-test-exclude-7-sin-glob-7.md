---
area: Ingeniería
clase: Decisión
tipo: decision
estado: Aceptada
fecha: 2026-12-06
---
# 0009 — Forzar `test-exclude` 7 para dejar de usar `glob` 7

## Contexto

La [decisión 0005](0005-overrides-de-dependencias-por-seguridad.md) forzó versiones corregidas de `glob` y `minimatch` con `overrides`, pero dejó afuera `glob` 7.2.3, porque forzarla a la 14 rompería la herramienta que mide la cobertura de las pruebas. Esa copia llega así: `jest-expo` → `@react-native/jest-preset` → `babel-jest` 29 → `babel-plugin-istanbul` 6.1.1 → `test-exclude` 6.0.0 → `glob` 7.2.3.

GitHub (Dependabot) la sigue marcando en la alerta 5 (GHSA-c6wh-w8c3-cv3g): un patrón absoluto de `ignore` deja de funcionar si la carpeta tiene llaves (`{}`) en el nombre. El aviso abarca todas las versiones hasta la 14.0.5, aunque el código con el fallo es de las nuevas. El riesgo real es nulo: `test-exclude` solo se usa al medir la cobertura, sobre las carpetas del proyecto. Pero es mejor cerrar la alerta con un cambio de verdad que descartarla a mano.

`test-exclude` 7 se usa igual que la 6 (`new TestExclude(...)` y `shouldInstrument`). Busca archivos con `glob` 10, que los `overrides` de la 0005 ya llevan a la 14. Jest 30 ya la usa, a través de `babel-plugin-istanbul` 8.

## Decisión

Sumar `"test-exclude@<7.0.0": "^7.0.2"` a los `overrides` de `package.json`. Así `babel-plugin-istanbul` 6.1.1 usa `test-exclude` 7, y en el proyecto no queda ninguna copia de `glob` 7.

## Consecuencias

- Se cierra la alerta: solo queda `glob` 14.0.7 y `npm audit` no encuentra vulnerabilidades.
- Del `package-lock.json` se van `glob` 7 y sus dependencias viejas: `inflight`, `once`, `wrappy`, `fs.realpath`, `path-is-absolute` y dos copias de `minimatch` 3. Todas son de desarrollo. Las copias de `test-exclude` 7 que traía Jest 30 quedan unificadas en una.
- La cobertura sigue funcionando: `npx jest --coverage` mide los archivos de `src/` y deja afuera las pruebas, tanto con `babel-plugin-istanbul` 6.1.1 como con la 8.
- Como los otros `overrides`, hay que revisarlo al subir de SDK de Expo o de Jest. Se quita cuando `@react-native/jest-preset` deje de usar `babel-jest` 29.
- La 0005 sigue vigente para `glob` y `minimatch`. Esta decisión solo cambia lo que decía sobre dejar abierta la alerta de `glob` 7.2.3.
