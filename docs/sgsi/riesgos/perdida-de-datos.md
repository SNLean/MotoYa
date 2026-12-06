---
tipo: riesgo
probabilidad: 2
impacto: 3
tratamiento: Reducir
controles: "8.13"
estado: Pendiente
revisado: 2026-12-06
---
# Se pierden datos y no hay un backup que se pueda restaurar

- **Qué puede pasar:** un error, un cambio mal hecho o un problema del proveedor borra datos de la base, y no hay una copia que se pueda restaurar. El plan gratuito de Supabase, además, pausa el proyecto después de una semana sin uso.
- **A qué afecta:** a todos los datos que guarda [Supabase](../proveedores/supabase.md).
- **Cómo se trata:** pasar al plan Pro, que hace backups diarios, y probar una restauración ([Plan Pro, entornos separados y backups](../../roadmap/plan-pro-entornos-y-backups.md)).
- **Riesgo que queda:** con backups diarios probados: probabilidad 1, nivel 3. Se puede perder hasta un día de datos.
