# Registro de cambios

Cada entrega suma una entrada arriba de todo: fecha, qué cambió y, si corresponde, qué documentos o decisiones se actualizaron.

## 2026-12-05 — Documentación lista para Obsidian

- Las decisiones (y la plantilla) llevan la fecha y el estado como propiedades al principio del archivo (`tipo`, `estado`, `fecha`) en lugar de viñetas. GitHub las muestra como tabla.
- Nueva [decisiones/decisiones.base](decisiones/decisiones.base): tabla de decisiones en Obsidian, con una vista agrupada por estado.
- `.obsidian/` queda fuera de git.
- Documentos: [README.md](README.md) suma cómo leer la carpeta en Obsidian y qué sintaxis usar; actualizado [decisiones/README.md](decisiones/README.md).

## 2026-12-05 — Revisión automática en GitHub (CI)

- Cada pull request y cada cambio en `main` corre en GitHub Actions la revisión de estilo (`npm run lint`), de tipos (`npm run typecheck`) y las pruebas (`npm test`). El archivo es `.github/workflows/ci.yml`.

## 2026-12-05 — Cuentas reales: registro, ingreso con mail y con Google

- Se conecta **Supabase Auth**. Se puede crear una cuenta con mail y contraseña, ingresar con mail y contraseña, o **continuar con Google**.
- El registro pide **nombre completo, DNI, teléfono, mail, contraseña** y **¿tenés moto?** (si tenés: marca, modelo, año y patente), en 4 pasos con validaciones argentinas.
- La primera vez que alguien entra con Google se le pide **completar el perfil** (DNI, teléfono y moto; el nombre viene de Google).
- El perfil se guarda en la tabla `perfiles` de Supabase (`supabase/schemas/perfiles.sql`); cada persona solo puede leer y editar el suyo y un DNI no se puede repetir.
- Pantallas nuevas: ingresar, revisá tu mail, completá tu perfil y regreso desde Google o desde el mail. *Mi perfil* muestra teléfono y mail entre los datos privados.
- El nombre pasa a ser un solo campo (`nombreCompleto`). Los perfiles de prueba guardados antes se descartan.
- Sin Supabase configurado, la app sigue en **modo de prueba** (perfil solo en el teléfono).
- Se probó el registro completo en la versión web en modo de prueba. El ingreso real con Supabase y Google todavía no se probó: falta crear el proyecto (pasos en [cuentas-y-login.md](cuentas-y-login.md)).
- Documentos: nuevo [cuentas-y-login.md](cuentas-y-login.md); actualizados producto, arquitectura, modelo de datos, validaciones y roadmap. Decisión nueva: [0006](decisiones/0006-cuentas-con-supabase-auth.md).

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
