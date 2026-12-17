---
area: Cuentas
clase: Decisión
tipo: decision
estado: Aceptada
fecha: 2026-12-13
---
# 0038 — Cambiar la contraseña desde otro dispositivo

## Contexto

El enlace de [0007](0007-recuperar-la-contrasena.md) requiere el verificador PKCE del navegador original. Abrirlo en otra PC o celular impide continuar.

## Decisión

En lugar de trasladar la sesión, usar el [código de Supabase Auth](https://supabase.com/docs/guides/auth/auth-email-templates) en la [plantilla de recuperación](../../supabase/templates/recovery.html). La [pantalla](../../src/app/%28auth%29/recuperar-contrasena.tsx) admite mail y código sin pedir otro envío. [Verificar](../../src/lib/cuenta.ts) con `type: 'recovery'` genera `PASSWORD_RECOVERY` en el dispositivo elegido. Se conserva la respuesta neutra al solicitar el correo.

## Consecuencias

El código es de un uso y distinto del de ingreso y del de reactivación. Cambiar la contraseña no reactiva una cuenta. Para habilitarlo en cada entorno coordinar cliente y plantilla; para volver al enlace, restaurar la plantilla anterior. Se conserva el callback para enlaces previos.
