---
tipo: dato-personal
donde: Supabase (tabla perfiles) y el teléfono
proveedores: "Supabase, AWS"
visibilidad: Solo la persona
finalidad: Presentarse en la comunidad
conservacion: Mientras exista la cuenta
obligatorio: No
sensible: Puede
base-legal: Por decidir
revisado: 2026-12-06
---
# Bio

Texto libre del perfil, de hasta 300 caracteres.

- **Dónde está:** en Supabase, en `perfiles.bio`, y en el teléfono, dentro del perfil propio.
- **Puede tener datos sensibles:** es texto libre, así que alguien puede contar, por ejemplo, su religión o su salud.
- **Quién la ve hoy:** solo la persona. Cuando haya perfiles públicos ([etapa 1](../../roadmap/etapa-1-supabase.md)), la va a ver toda persona con sesión: `visibilidad` pasa a `Comunidad`.
