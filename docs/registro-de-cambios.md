# Registro de cambios

Cada entrega suma una entrada arriba de todo: fecha, qué cambió y, si corresponde, qué documentos o decisiones se actualizaron.

## 2026-12-05 — Alertas de seguridad de dependencias

- GitHub marcó 4 alertas moderadas en `glob` y `minimatch` (librerías para buscar archivos por patrones). Llegan a través de Jest, ESLint y `@expo/fingerprint`; ninguna va dentro de la app instalada en el teléfono.
- Se agregan `overrides` en `package.json` para usar `glob` ^14.0.6 y `minimatch` ^11.0.8. Se cierran 3 de las 4 alertas.
- Queda abierta la de `glob` 7.2.3 (cobertura de Jest): actualizarla rompería la herramienta y el fallo no aplica a esa versión.
- Pruebas, cobertura, typecheck, lint, `@expo/fingerprint` y `expo-doctor` siguen pasando.
- Decisión nueva: [0005](decisiones/0005-overrides-de-dependencias-por-seguridad.md).

## 2026-12-05 — Carpeta de documentación

- Se crea `docs/` con el índice, producto, arquitectura, modelo de datos, validaciones, roadmap, registro de decisiones y este registro de cambios.
- Se agrega `CLAUDE.md` con la guía para trabajar en el código.

## 2026-12-05 — Base de la app (etapa 0)

- App comunitaria con Expo SDK 58, Expo Router y TypeScript, para Android, iOS y web.
- Registro en 3 pasos (nombre, apellido, DNI y moto) con validaciones para formatos argentinos.
- Muro con publicaciones, me gusta, comentarios y reposts.
- Perfiles públicos (sin DNI ni patente) y solicitudes de amistad.
- Marketplace entre personas con búsqueda, categorías y publicación.
- Chats directos y grupos.
- Pedidos de viajes y envíos que acepta quien tiene moto.
- Tema claro y oscuro; pruebas con Jest, ESLint y Prettier.
- Todo funciona con datos de prueba guardados en el teléfono; todavía no hay servidor.
