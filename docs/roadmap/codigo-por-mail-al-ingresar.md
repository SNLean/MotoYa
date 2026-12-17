---
area: Cuentas
clase: Roadmap
tipo: roadmap
grupo: Seguridad técnica
estado: En curso
orden: 12
---
# Código por mail para ingresar a la app

**Decisión del dueño (2026-12-10):** las personas que usan MotoYa, además de la contraseña, confirman el ingreso con un código que llega por mail y vence a los **10 minutos**.

**Estado (2026-12-11):** armado según la [decisión 0029](../decisiones/0029-codigo-por-mail-con-la-base-como-guardia.md) (base, función `mandar-codigo` y pantalla *Poné el código del mail*). En «MotoYa» de prueba ya están el SMTP de Auth, el secreto `SMTP_CONTRASENA`, la función publicada y la migración aplicada. Falta probarlo con la app y, después, producción.

Cómo hay que armarlo, porque Supabase no lo trae como segundo paso (su MFA nativo es con app de códigos o SMS; el código por mail existe solo como forma de ingresar sin contraseña):

- Generar el código en el servidor (Edge Function o función de la base), guardar solo su hash, con el vencimiento y los intentos. Nunca en la app.
- Pocos intentos por código y por cuenta, y que pedir otro invalide el anterior.
- La sesión queda «sin verificar» hasta poner el código, y las reglas de seguridad por fila ([RLS](seguridad-por-fila-rls.md)) no dejan leer ni escribir nada hasta entonces.
- Mandarlo desde `no-reply@motosargentina.com` con el SMTP propio: el mail de Supabase en el plan gratis tiene un límite bajo por hora ([plan gratis](plan-pro-entornos-y-backups.md), [dominio y correo](dominio-y-correo-protegidos.md)).
- Pruebas del vencimiento, de los intentos y de que una sesión sin verificar no ve datos.

**Lo que no cubre** (controles 5.17 y 8.5): el mail para recuperar la contraseña llega a la misma casilla, así que quien entra al mail de una persona puede cambiarle la contraseña y recibir el código. No es un segundo factor independiente. Más adelante se puede sumar la app de códigos (TOTP, nativa de Supabase) como opción.

Parte del [camino hacia la certificación ISO](../roadmap.md#camino-hacia-la-certificación-iso).
