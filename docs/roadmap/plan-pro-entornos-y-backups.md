---
tipo: roadmap
grupo: Seguridad técnica
estado: Pendiente
orden: 6
---
# Plan Pro, entornos separados y backups

- Plan Pro de Supabase.
- Proyectos separados para desarrollo y producción.
- Una prueba de restauración del backup.
- Registro de conexiones.
- Servidor de mail propio.
- CAPTCHA.

**Por ahora, plan gratis** (decisión del dueño, 2026-12-10): los dos proyectos («MotoYa» de prueba y «MotoYa Producción») siguen en el plan gratis mientras se pasan los datos a Supabase. Lo que eso deja abierto, a cerrar antes de cargar datos reales o al pasar a Pro:

- **Backups (control 8.13):** el plan gratis no da backups diarios para restaurar desde el panel. Mientras tanto, hacer copias a mano con `npx supabase db dump` y guardarlas cifradas fuera del repositorio.
- **Pausa por inactividad:** Supabase pausa los proyectos gratis que pasan un tiempo sin uso. Sirve para desarrollar, no para tener gente usando la app.
- **Límites de base, archivos y transferencia** más bajos que en Pro: confirmarlos en `https://supabase.com/pricing` antes de subir las fotos a Storage.

Parte del [camino hacia la certificación ISO](../roadmap.md#camino-hacia-la-certificación-iso).
