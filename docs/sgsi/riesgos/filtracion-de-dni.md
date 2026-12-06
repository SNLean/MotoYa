---
tipo: riesgo
probabilidad: 1
impacto: 3
tratamiento: Reducir
controles: "5.34, 8.11, 8.24"
estado: Pendiente
revisado: 2026-12-06
---
# Una filtración de la base expone los DNI

- **Qué puede pasar:** si la base se filtra por cualquier camino, los DNI quedan expuestos junto con el nombre. Con eso se pueden armar fraudes de identidad.
- **A qué afecta:** al [DNI](../datos-personales/dni.md) y al [nombre completo](../datos-personales/nombre-completo.md).
- **Cómo se trata:**
  - hoy: RLS en `perfiles`, cifrado en reposo de Supabase y el DNI fuera de los metadatos de la cuenta ([decisión 0008](../../decisiones/0008-perfil-en-almacenamiento-seguro.md));
  - propuesta del [informe ISO](../../informe-normas-iso.md#recomendación-priorizada-para-motoya): si el DNI solo sirve para que cada persona tenga una sola cuenta, guardar un hash con clave en vez del número. Todavía no tiene un punto del roadmap.
- **Riesgo que queda:** con el hash, el número deja de estar en la base: impacto 1, nivel 1.
