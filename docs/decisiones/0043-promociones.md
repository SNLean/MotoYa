---
area: Comunidad
clase: Decisión
tipo: decision
estado: Aceptada
fecha: 2026-12-15
---
# 0043 — Promociones gratuitas en Inicio

La [decisión 0046](0046-banco-ads.md) amplía la rotación a anuncios independientes y comparte el cupo por marca entre ambas fuentes.

## Contexto

El titular elige publicaciones de negocios y emprendimientos. La distribución debe respetar la visibilidad del original y un límite diario compartido entre dispositivos.

## Decisión

El [panel privado](0044-admin-ads.md) opera sobre publicaciones originales. El rol se asigna explícitamente por UUID de perfil en `privado.administradores_promociones`; nunca por correo, orden de registro o una condición visual. [PostgreSQL](../../supabase/migrations/20261215000200_promociones.sql) comprueba la sesión verificada y los permisos. La selección usa una vista con los permisos del lector: respeta bajas y bloqueos.

[Inicio](../../src/lib/promociones.ts) separa los originales activos para no duplicarlos. Al llegar a cada octava publicación normal pide un candidato. La rotación prioriza la misma ciudad pública si está informada, menos asignaciones al lector y menos impresiones. Sin GPS ni SDK publicitario. Solo una marca activa por perfil y una cuenta activa por nombre de marca. No se repite el último autor del día ni el mismo aviso en la misma carga; si no hay candidato no queda espacio vacío.

## Alternativas y consecuencias

Sortear en cada teléfono no asegura el cupo entre sesiones. El servidor reserva hasta dos lugares por lector y autor por día argentino bajo bloqueo transaccional. Una reserva no vista también consume cupo. Los datos individuales se purgan al cambiar el día, por tarea y antes de asignar. El [cliente](../../src/hooks/use-promociones.ts) confirma visibilidad según la lista y registra el toque en la marca, no cada interacción social. El alcance suma lectores únicos diarios por publicación, no personas únicas históricas. Son métricas orientativas, no facturación.

Pausar devuelve el original a la cronología normal al actualizar. Quitar borra la promoción y sus estadísticas, no la publicación. La insignia expresa selección editorial, no verificación legal del negocio.
