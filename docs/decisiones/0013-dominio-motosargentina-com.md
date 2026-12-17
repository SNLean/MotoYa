---
area: Sitio
clase: Decisión
tipo: decision
estado: Aceptada
fecha: 2026-12-06
---
# 0013 — Dominio motosargentina.com, en Hostinger

## Contexto

El proyecto necesitaba un dominio propio para tres cosas:

- la versión web;
- las páginas que piden las tiendas (política de privacidad y borrar la cuenta);
- los mails de la app, desde una dirección propia. El servidor de mails que trae Supabase alcanza solo para probar ([cuentas-y-login.md](../cuentas-y-login.md#5-recuperar-la-contraseña)).

`motoya.com` está registrado desde 2002 por otra persona (en GoDaddy, vence el 2027-03-26) y `motoya.com.ar` también está tomado. El 2026-12-06 se consultaron 165 nombres `.com` en el registro de Verisign (RDAP), con palabras como moto, motoquero, viajes, market y Argentina, para ver cuáles estaban libres.

## Decisión

- **El dominio del proyecto es `motosargentina.com`.** Combina «motos» con el país, que es lo que la gente escribe al buscar.
- **Se registró el 2026-12-06 en Hostinger** (Hostinger operations, UAB, registrador acreditado ante ICANN con el ID 1636), por un año.
- **El correo también es de Hostinger.** La primera casilla es `no-reply@motosargentina.com`, para mandar los mails de la app.

## Consecuencias

- El dominio no lleva el nombre de la marca: quien busque «motoya» no lo va a encontrar por el nombre del dominio. La web tiene que mostrar MotoYa bien a la vista (título, logotipo y textos) para que los buscadores la asocien con la marca.
- Hostinger pasa a ser un proveedor del proyecto, y el dominio y el correo pasan a ser activos. Van al registro de proveedores y al inventario de activos cuando se arme el SGSI (controles 5.9 y 5.19 a 5.22).
- Quien controle el dominio controla la web y puede mandar mails como si fuera la app, incluidos los de recuperar la contraseña. Por eso protegerlo es parte de la seguridad. Lo que falta está en [Dominio y correo protegidos](../roadmap/dominio-y-correo-protegidos.md).
- `no-reply` no recibe respuestas. Los mails tienen que decir a dónde escribir, también para pedir acceso, rectificación o supresión de los datos (Ley 25.326).
- El dominio vence el 2027-12-06, así que la renovación automática tiene que quedar activa.
