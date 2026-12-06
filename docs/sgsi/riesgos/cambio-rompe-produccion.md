---
tipo: riesgo
probabilidad: 2
impacto: 2
tratamiento: Reducir
controles: "8.31, 8.32, 8.33"
estado: Pendiente
revisado: 2026-12-06
---
# Un cambio rompe producción porque no hay un entorno de prueba separado

- **Qué puede pasar:** con un solo proyecto de Supabase, un cambio en la base o en Auth se prueba con los datos reales. Si sale mal, la app deja de andar o se dañan datos, y las pruebas pueden usar datos de personas reales.
- **A qué afecta:** a todos los datos que guarda [Supabase](../proveedores/supabase.md).
- **Cómo se trata:**
  - un proyecto de Supabase para desarrollo y otro para producción ([Plan Pro, entornos separados y backups](../../roadmap/plan-pro-entornos-y-backups.md));
  - los datos de prueba son inventados, como la semilla de la app;
  - todo cambio pasa por un PR con la revisión automática.
- **Riesgo que queda:** con los entornos separados: probabilidad 1, nivel 2.
