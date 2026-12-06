---
tipo: dato-personal
donde: Supabase Auth
proveedores: "Supabase, AWS"
visibilidad: Nadie
finalidad: Ingresar con mail
conservacion: Mientras exista la cuenta
obligatorio: No
sensible: No
base-legal: Por decidir
revisado: 2026-12-06
---
# Contraseña

De 8 a 72 caracteres, con letras y números.

- **Dónde está:** Supabase Auth la guarda como hash, no el texto. La app no la guarda en ningún lado: solo la manda al crear la cuenta, al ingresar y al cambiarla.
- **Obligatoria solo con mail:** quien ingresa con Google no tiene contraseña.
- **Quién la ve:** nadie, ni quien administra Supabase.
