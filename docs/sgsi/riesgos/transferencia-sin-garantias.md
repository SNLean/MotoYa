---
tipo: riesgo
probabilidad: 3
impacto: 2
tratamiento: Reducir
controles: "5.20, 5.23, 5.31, 5.34"
estado: Pendiente
revisado: 2026-12-06
---
# Los datos van a un país sin protección adecuada y sin las garantías de la ley

- **Qué puede pasar:** la base de Supabase está fuera del país. Si está en un país que la AAIP no considera adecuado, como Brasil o Estados Unidos, y no hay cláusulas modelo ni consentimiento expreso, la transferencia no cumple el art. 12 de la Ley 25.326. La región no se puede cambiar después de crear el proyecto.
- **A qué afecta:** a todos los datos que guarda [Supabase](../proveedores/supabase.md), y a los proveedores con `transferencia: Pendiente`.
- **Cómo se trata:** elegir la región y el mecanismo de transferencia antes de cargar datos reales ([Región de Supabase y transferencia internacional](../../roadmap/region-de-supabase.md)), y aceptar el DPA ([DPA de Supabase](../../roadmap/dpa-de-supabase.md)).
- **Riesgo que queda:** con un destino adecuado o con garantías: probabilidad 1, nivel 2.
