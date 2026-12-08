---
tipo: dato-personal
donde: Supabase (tabla perfiles y Supabase Auth)
proveedores: "Supabase, AWS"
visibilidad: Nadie
finalidad: Identificar la cuenta y saber desde cuándo existe
conservacion: Mientras exista la cuenta
obligatorio: Sí
sensible: No
base-legal: Por decidir
revisado: 2026-12-06
---
# Id y fecha de alta de la cuenta

El identificador de la cuenta (un UUID que asigna Supabase Auth, el mismo en `perfiles.id`) y la fecha en que se creó el perfil (`perfiles.creado_en`).

- **Quién los ve:** nadie desde la app. El id se usa por dentro para relacionar los datos de cada persona.
- **Cuando haya perfiles públicos,** el id va a viajar con `PerfilPublico`, pero no se muestra.
