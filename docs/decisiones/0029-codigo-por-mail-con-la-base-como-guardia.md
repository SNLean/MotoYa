---
area: Cuentas
clase: Decisión
tipo: decision
estado: Aceptada
fecha: 2026-12-11
---
# 0029 — Código por mail al ingresar, con la base como guardia

## Contexto

El dueño decidió el 2026-12-10 que cada ingreso a MotoYa se confirme con un código que llega por mail y vence a los 10 minutos ([nota del roadmap](../roadmap/codigo-por-mail-al-ingresar.md)). Supabase no lo trae como segundo paso: su MFA es con app de códigos o SMS, y su código por mail sirve para entrar *sin* contraseña, no además de ella. Si solo la app pidiera el código, cualquiera con la contraseña podría hablar directo con la API y saltearlo. El plan gratis de Supabase manda muy pocos mails por hora, así que hace falta un SMTP propio: la casilla `no-reply@motosargentina.com` de Hostinger ([decisión 0013](0013-dominio-motosargentina-com.md)), elegida por el dueño el 2026-12-11.

## Decisión

La base es la que exige el código. Cada sesión de Supabase (el `session_id` del token) empieza «sin verificar», y una política restrictiva en cada tabla y en las fotos del Market no deja leer ni escribir nada hasta que esa sesión ponga el código; las funciones `security definer` cortan con `privado.exigir_sesion_verificada()`. El código lo genera la base (`nuevo_codigo_de_ingreso`, que solo puede llamar la clave secreta), que guarda solo su hash, con 10 minutos de vencimiento, 5 intentos y 5 códigos por hora; pedir otro reemplaza al anterior. Lo manda la función de Supabase `mandar-codigo` por el SMTP de Hostinger (puerto 465), con la contraseña de la casilla como secreto `SMTP_CONTRASENA`. La app lo pide en la pantalla *Poné el código del mail*, antes de cargar el perfil. Vale para toda sesión nueva, también con Google y después de confirmar el mail o recuperar la contraseña.

## Consecuencias

- Saltear la app no sirve: sin el código, la API no devuelve datos ni deja escribir, Realtime incluido (respeta la RLS).
- Cerrar la sesión borra su verificación (la fila cuelga de `auth.sessions`); renovar el token no, porque la sesión es la misma.
- Toda tabla nueva tiene que sumar la política «Solo con el código del mail», y toda función `security definer` nueva, el corte. Las pruebas de `supabase/pruebas/` crean sesiones ya verificadas.
- Al aplicar la migración, las sesiones abiertas tienen que poner el código. La app vieja (sin la pantalla) queda sin datos: hay que publicar la app nueva junto con la migración.
- No es un segundo factor independiente (controles 5.17 y 8.5): quien entra al mail de una persona puede recuperar la contraseña y recibir el código. Más adelante se puede sumar la app de códigos (TOTP) de Supabase.
- La contraseña de la casilla queda en dos lugares de Supabase: el SMTP de Auth (mails de confirmación y recuperación) y el secreto de la función. Nunca en `.env`, en la app ni en el repositorio.
- Sin conexión, la app sigue entrando con el perfil guardado, como antes, pero la base no le da datos nuevos hasta poner el código.
