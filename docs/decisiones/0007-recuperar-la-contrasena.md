---
area: Cuentas
clase: Decisión
tipo: decision
estado: Reemplazada por 0038
fecha: 2026-12-05
---
# 0007 — Recuperar la contraseña con un enlace del mail, sin revelar cuentas

## Contexto

Con cuentas de mail y contraseña hacía falta *¿Olvidaste tu contraseña?*. Supabase manda un mail con un enlace; con PKCE (el mismo flujo que Google y la confirmación) el enlace vuelve a la app con un código que solo se puede canjear en el dispositivo donde se pidió. Al canjearlo, Supabase abre una sesión y avisa `PASSWORD_RECOVERY`. Había tres cosas para resolver: que esa sesión no entre directo a la app sin elegir la contraseña, que el pedido del mail no sirva para averiguar qué mails tienen cuenta, y que en la web Supabase canjea el código apenas abre la página, antes de que la app empiece a seguir la sesión.

## Decisión

- El mail se pide con `resetPasswordForEmail` y el enlace vuelve a `auth-callback?tipo=recuperar`. La marca `tipo` solo sirve para explicar bien el error si el enlace no sirve (venció, ya se usó o se abrió en otro dispositivo).
- Pedir el mail **responde siempre lo mismo**: "si hay una cuenta con ese mail, te mandamos un enlace". Supabase ya contesta igual a los mails sin cuenta, pero frena los pedidos repetidos solo a las cuentas que existen (`over_email_send_rate_limit`); ese error también se responde como un envío. Los errores que no dicen nada de la cuenta (demasiados pedidos desde el mismo lugar, mail inválido, sin conexión) sí se muestran.
- Con la sesión del enlace la app muestra *Elegí una contraseña nueva* y **no entra** hasta guardarla. Lo decide un estado nuevo de la sesión (`nueva-contrasena`) a partir de `PASSWORD_RECOVERY`, que se escucha desde que se carga `src/lib/sesion.ts` para no perderlo en la web. *Cancelar* cierra la sesión del enlace.
- Esa marca vive solo en memoria, no se guarda en el teléfono.

## Consecuencias

- El enlace hay que abrirlo en el mismo dispositivo (o navegador) donde se pidió; si no, la app avisa y ofrece pedir otro.
- Si se cierra la app (o se recarga la página) antes de elegir la contraseña, al volver se entra con la sesión del enlace y hay que pedir otro mail para cambiarla. Guardar la marca en el teléfono obligaría a subir la versión del store (que hoy borra los datos guardados) o a sumar otra clave guardada; por ahora no vale la pena.
- Para publicar la app hace falta un servidor de mails propio en Supabase: el que trae manda muy pocos mails por hora.
- Al sumar estas pantallas apareció que, sin `redirectTo` en los `Stack.Protected`, Expo Router mandaba a `auth-callback` cuando la pantalla que tocaba era `completar-perfil` o `nueva-contrasena`, y la navegación se repetía sin fin. Ahora cada guarda lleva `redirectTo` (ver [arquitectura.md](../arquitectura.md#navegación)).
