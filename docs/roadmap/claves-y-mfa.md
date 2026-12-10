---
tipo: roadmap
grupo: Seguridad técnica
estado: Pendiente
orden: 5
---
# Claves de Supabase y verificación en dos pasos

- Deshabilitar las claves viejas de Supabase.
- Verificación en dos pasos (MFA) en todas las cuentas del proyecto.
- Ninguna cuenta compartida.
- El conector de Supabase para Claude (ver [desarrollo.md](../desarrollo.md#agentes-de-ia)) tiene permisos de administración sobre todo el proyecto. Antes de cargar datos reales: dejarlo solo con lectura y solo con el proyecto de desarrollo, o desconectarlo.
- Desde el 2026-12-10 la PC del dueño tiene una sesión de la CLI de Supabase (`npx supabase login`, para las [migraciones](../desarrollo.md#base-de-datos-migraciones-de-supabase)) con un token que da acceso a toda la cuenta, «MotoYa Producción» incluido. Antes de cargar datos reales: cerrarla con `npx supabase logout` y usar un token con permisos limitados (*scoped*) a cada proyecto, o la contraseña de la base solo cuando se aplica una migración.

Parte del [camino hacia la certificación ISO](../roadmap.md#camino-hacia-la-certificación-iso).
