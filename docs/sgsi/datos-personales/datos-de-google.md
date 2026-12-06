---
tipo: dato-personal
donde: Supabase Auth
proveedores: "Google, Supabase, AWS"
visibilidad: Nadie
finalidad: Ingresar con Google sin volver a pedir el nombre
conservacion: Mientras exista la cuenta
obligatorio: No
sensible: No
base-legal: Por decidir
revisado: 2026-12-06
---
# Datos de Google

Lo que Google le pasa a Supabase cuando una persona ingresa con Google: el mail, el nombre y la identificación de la cuenta de Google, y la dirección de la foto de perfil.

- **Dónde está:** en Supabase Auth, en los metadatos de la cuenta y en su identidad de Google.
- **Qué usa la app:** solo el nombre, para completar el formulario de *Completar perfil* ([cuentas y login](../../cuentas-y-login.md)). El mail pasa a ser el de la cuenta ([mail](mail.md)).
- **Lo que sobra:** la dirección de la foto de perfil de Google queda guardada aunque la app no la usa.
- **Quién lo ve:** nadie desde la app.
