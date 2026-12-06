---
tipo: dato-personal
donde: Supabase (tabla perfiles) y el teléfono
proveedores: "Supabase, AWS"
visibilidad: Solo la persona
finalidad: Presentarse en la comunidad
conservacion: Mientras exista la cuenta
obligatorio: No
sensible: No
base-legal: Por decidir
revisado: 2026-12-06
---
# Ciudad

La ciudad que la persona escribe en su perfil (hasta 60 caracteres). No es una ubicación precisa.

- **Dónde está:** en Supabase, en `perfiles.ciudad`, y en el teléfono, dentro del perfil propio.
- **Quién la ve hoy:** solo la persona. Cuando haya perfiles públicos ([etapa 1](../../roadmap/etapa-1-supabase.md)), la va a ver toda persona con sesión: `visibilidad` pasa a `Comunidad`.
- **La ubicación del teléfono** es otro dato, que llega con la [etapa 3](../../roadmap/etapa-3-mapa-y-ubicacion.md) y va a tener su propia nota.
