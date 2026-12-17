---
area: Cuentas
clase: Decisión
tipo: decision
estado: Aceptada
fecha: 2026-12-05
---
# 0006 — Cuentas con Supabase Auth, Google por el navegador y modo de prueba

## Contexto

Hacía falta pasar del perfil guardado solo en el teléfono a cuentas reales: ingresar con mail y contraseña o con Google, y pedir en el registro nombre completo, DNI, mail, teléfono y la moto. El roadmap ya preveía Supabase para la etapa 1, pero todavía no existe el proyecto de Supabase ni las credenciales de Google.

## Decisión

- Las cuentas las maneja **Supabase Auth**. El perfil va en una tabla `perfiles` con una fila por cuenta, con reglas para que cada persona solo lea y edite la suya.
- Los datos del registro con mail viajan con la cuenta (`user_metadata.registro`) y el perfil se crea **en el primer ingreso**. Así funciona igual con o sin confirmación de mail, sin funciones ni triggers en la base. Esos datos solo los usa la app para crear el perfil, nunca para decidir permisos. *(Agregado después, en la [0008](0008-perfil-en-almacenamiento-seguro.md): una vez creado el perfil, se borran de la cuenta.)*
- **Google se hace por el navegador** (`expo-web-browser` + PKCE) y no con la librería nativa de Google Sign-In: no suma código nativo, sirve igual en la web y en el teléfono (en principio también en Expo Go), y solo necesita un cliente de Google de tipo web.
- El nombre pasa a ser un solo campo, `nombreCompleto` (antes `nombre` y `apellido`), como pide el registro y como lo da Google.
- Si faltan las variables de Supabase, la app sigue en **modo de prueba**: el perfil se guarda solo en el teléfono, como antes.

## Consecuencias

- Las publicaciones, el market, los viajes y los chats siguen siendo datos de prueba locales hasta migrarlos a Supabase.
- Los perfiles de prueba guardados con la versión anterior se descartan (el store pasa a la versión 2) y hay que registrarse de nuevo.
- La librería nativa de Google daría una ventanita propia de Android/iOS en vez del navegador; se puede sumar más adelante sin cambiar la tabla ni el resto del flujo.
- Un DNI solo puede tener una cuenta (restricción `unique` en la tabla).
