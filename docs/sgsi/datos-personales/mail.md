---
tipo: dato-personal
donde: Supabase Auth y el teléfono
proveedores: "Supabase, AWS"
visibilidad: Solo la persona
finalidad: Ingresar, confirmar la cuenta y recuperar la contraseña
conservacion: Mientras exista la cuenta
obligatorio: Sí
sensible: No
base-legal: Por decidir
revisado: 2026-12-06
---
# Mail

El mail de la cuenta, en minúsculas. Es también el usuario para ingresar.

- **Dónde está:**
  - en Supabase Auth, con la cuenta (no en `perfiles`);
  - en el teléfono, dentro del perfil propio, en el almacenamiento seguro del sistema (en la web, en `sessionStorage`).
- **Para qué se usa:** Supabase manda desde ahí el mail para confirmar la cuenta y el de recuperar la contraseña. Pedir la recuperación responde igual exista o no la cuenta, para no revelar qué mails están registrados ([cuentas y login](../../cuentas-y-login.md)).
- **Con Google,** llega con los [datos de Google](datos-de-google.md).
- **Quién lo ve:** solo la persona. Nunca pasa a `PerfilPublico`.
