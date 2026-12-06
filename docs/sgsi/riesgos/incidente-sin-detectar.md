---
tipo: riesgo
probabilidad: 2
impacto: 3
tratamiento: Reducir
controles: "5.24, 5.25, 5.26, 6.8, 8.15, 8.16"
estado: Pendiente
revisado: 2026-12-06
---
# Un incidente no se detecta o no se avisa

- **Qué puede pasar:** hay un acceso indebido o una filtración y nadie se entera, o se entera y no sabe qué hacer ni a quién avisar. La AAIP tuvo en cuenta la falta de aviso al sancionar casos parecidos ([informe ISO](../../informe-normas-iso.md#notificar-una-brecha-no-es-obligatorio-pero-callarla-agrava-el-caso)).
- **A qué afecta:** a todos los datos personales.
- **Cómo se trata:** un procedimiento de incidentes con responsable y registro ([Procedimiento de incidentes](../../roadmap/procedimiento-de-incidentes.md)), y los [registros de acceso](../datos-personales/registros-de-acceso.md) de Supabase guardados el tiempo suficiente ([Plan Pro, entornos separados y backups](../../roadmap/plan-pro-entornos-y-backups.md)). Mientras tanto, la [política de seguridad](../politica-de-seguridad.md#incidentes) dice a quién avisar.
- **Riesgo que queda:** con el procedimiento y los registros: probabilidad 1, nivel 3.
