---
tipo: dato-personal
donde: Supabase Auth, en los metadatos de la cuenta
proveedores: "Supabase, AWS"
visibilidad: Nadie
finalidad: Crear el perfil después de confirmar el mail
conservacion: Hasta que se crea el perfil
obligatorio: Sí
sensible: No
base-legal: Por decidir
revisado: 2026-12-06
---
# Datos del registro

Copia del nombre completo, el DNI, el teléfono y la moto (con la patente) que viaja con la cuenta (`user_metadata.registro`) mientras se confirma el mail. Así el perfil se crea en `perfiles` al primer ingreso.

- **Cuánto dura:** cuando el perfil ya existe, la app borra la copia. Si no puede, lo intenta de nuevo en el próximo ingreso ([decisión 0008](../../decisiones/0008-perfil-en-almacenamiento-seguro.md)).
- **Mientras existe,** viaja dentro del token de sesión y la persona la puede cambiar, por eso no se usa para nada más.
- **Las cuentas viejas** que ya tenían perfil y no volvieron a entrar pueden conservarla: la consulta para limpiarlas está en [cuentas y login](../../cuentas-y-login.md).
- **Solo con mail:** con Google no hay copia, porque el perfil se completa con la sesión abierta.
