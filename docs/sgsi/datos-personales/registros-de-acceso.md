---
tipo: dato-personal
donde: Supabase (registros del proyecto)
proveedores: "Supabase, AWS"
visibilidad: Nadie
finalidad: Seguridad, detectar accesos indebidos y resolver fallas
conservacion: Según el plan de Supabase
obligatorio: Sí
sensible: No
base-legal: Por decidir
revisado: 2026-12-06
---
# Registros de acceso

Lo que Supabase registra de cada ingreso y de cada pedido a la base o a Auth: la cuenta, la fecha y hora, la dirección IP y el navegador o la app.

- **Quién los ve:** nadie desde la app. Quien administra Supabase los ve en el panel.
- **Cuánto duran:** depende del plan de Supabase. Falta revisar cuánto guarda cada registro y si se puede acortar ([plan Pro y backups](../../roadmap/plan-pro-entornos-y-backups.md)).
- **Para qué sirven:** son la base para detectar un incidente ([procedimiento de incidentes](../../roadmap/procedimiento-de-incidentes.md)).
