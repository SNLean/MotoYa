---
area: Sitio
clase: Roadmap
tipo: roadmap
grupo: Seguridad técnica
estado: Pendiente
orden: 9
---
# Dominio y correo protegidos

`motosargentina.com` está en Hostinger desde el 2026-12-06, con la casilla `no-reply@motosargentina.com` ([decisión 0013](../decisiones/0013-dominio-motosargentina-com.md)). Quien controle el dominio controla la web y puede mandar mails como si fuera la app, incluidos los de recuperar la contraseña.

Así estaba el 2026-12-06, según el registro de Verisign (RDAP) y el DNS público:

| Qué | Cómo está | Qué falta |
| --- | --- | --- |
| Bloqueo de transferencia | Activo (`client transfer prohibited`) | Nada |
| DNSSEC | Apagado | Activarlo en Hostinger |
| SPF | `v=spf1 include:_spf.mail.hostinger.com ~all` | Pasar de `~all` a `-all`, para que se rechace lo que no salga de Hostinger |
| DKIM | No aparece con los selectores de Hostinger (`hostingermail1` a `3`) | Activarlo en Hostinger y comprobarlo |
| DMARC | `v=DMARC1; p=none`, sin informes | Sumar una casilla que reciba los informes (`rua`), y después de unas semanas sin problemas pasar a `p=quarantine` y luego a `p=reject` |
| Vencimiento | 2027-12-06 | Renovación automática activa, con un medio de pago vigente |

Además:

- Verificación en dos pasos en la cuenta de Hostinger (hecho: el dueño confirmó el 2026-12-10 que todas sus cuentas personales tienen la verificación en dos pasos activa), y ninguna cuenta compartida.
- Una contraseña larga y única para `no-reply@`. Se guarda solo en el panel de Supabase, cuando se configure el SMTP: nunca en `.env`, en la app ni en el repositorio.
- Datos del titular ocultos en la consulta pública del dominio (protección de privacidad de Hostinger).
- Cuando se publique la web, un registro CAA que diga qué autoridades pueden emitir certificados para el dominio.
- Sumar Hostinger al registro de proveedores y el dominio y el correo al inventario de activos ([Armar el SGSI](armar-el-sgsi.md)).

Toca estos controles:

- 5.9: inventario de activos;
- 5.14: transferencia de información, por los mails;
- 5.17 y 8.5: autenticación;
- 5.19 a 5.22: proveedores;
- 8.20 y 8.21: seguridad de las redes y de los servicios de red.

Parte del [camino hacia la certificación ISO](../roadmap.md#camino-hacia-la-certificación-iso).
