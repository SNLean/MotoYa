---
area: Cuentas
clase: Roadmap
tipo: roadmap
grupo: Seguridad técnica
estado: Hecho
orden: 5
---
# Claves de Supabase y verificación en dos pasos

- [x] Deshabilitar las claves viejas de Supabase (`anon` y `service_role`, las basadas en JWT):
  - [x] **«MotoYa» de prueba**, el 2026-12-10, en Settings → API Keys → Legacy. Antes se comprobó que nada las usa: la app y la web de prueba de la VPS usan la clave `sb_publishable_…`, y `calcular-ruta` valida la sesión de la persona con `@supabase/server` (con las claves apagadas sigue contestando; a un JWT viejo le responde 401 `INVALID_JWT`). Si algo falla, se vuelven a habilitar en la misma página (*Re-enable JWT-based API keys*).
  - [x] Confirmado en la app (Expo Go en el teléfono, cuenta de prueba), el 2026-12-10: «Ir hacia» sigue calculando la ruta con las claves viejas apagadas.
  - [x] **«MotoYa Producción»**, el 2026-12-10 (22:51 UTC), con su clave publicable y su clave secreta nuevas ya creadas. El panel puede seguir mostrando el botón *Disable* un rato después de aplicarlo: al confirmar de nuevo, Supabase contesta que ya estaban deshabilitadas.
- [x] Verificación en dos pasos (MFA) en todas las cuentas del proyecto. El dueño confirmó el 2026-12-10 que sus cuentas personales la tienen activa (GitHub, Hostinger y Google). En Supabase el panel la mostraba sin activar; ese mismo día se configuró en Account → Security con una app de códigos (Authy, nombre del autenticador «AuthyAU»), y la página Team de la organización «MotoYa» pasó a mostrarla activa (✓). Si se suma alguien al proyecto, también la tiene que tener.
- [x] Ninguna cuenta compartida: el 2026-12-10 la organización «MotoYa» de Supabase tenía un solo miembro, el dueño, con rol Owner (confirmado por el dueño y en Team).
- [x] El conector de Supabase para Claude (ver [desarrollo.md](../desarrollo.md#agentes-de-ia)) tenía permisos de administración sobre toda la organización. Se revocó el 2026-12-10: en claude.ai (Settings → Connectors) ya no está, la configuración de Claude Code no tiene ningún MCP de Supabase y, en el panel de Supabase (organización «MotoYa» → Organization Settings → OAuth Apps → Authorized apps), se quitó la app «Claude», que tenía acceso a nivel organización (proyecto de prueba y «MotoYa Producción»); la lista quedó vacía. Si hace falta de nuevo, se agrega como conector personalizado con `https://mcp.supabase.com/mcp?project_ref=<ref del proyecto de prueba>&read_only=true` (solo lectura y solo el proyecto de prueba), nunca con acceso a «MotoYa Producción».

Parte del [camino hacia la certificación ISO](../roadmap.md#camino-hacia-la-certificación-iso).
