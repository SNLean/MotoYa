---
area: Comunidad
clase: Decisión
tipo: decision
estado: Aceptada
fecha: 2026-12-15
---
# 0050 — Moderación, avisos y resultados propios de MotoYa Ads

## Contexto

El [banco híbrido](0046-banco-ads.md) permitía consultar el estado de una solicitud, pero no entender un rechazo ni corregir el material con el mismo código. El [tablero de ADMIN](0048-estadisticas-ads.md) incluye datos de terceros que el emprendimiento no necesita.

## Decisión

En el [Banco](../../infra/admin/banco.js), ADMIN debe indicar un motivo de 5 a 500 caracteres al rechazar. El titular puede corregir la solicitud rechazada y reenviarla con el mismo código. Vuelve a pendiente y requiere una nueva decisión sobre esa versión. La edición de contenido no habilita cambios sobre fichas aprobadas o compartidas.

En [Mis solicitudes](../../infra/admin/solicitar.js) cada cuenta recibe avisos de aprobación, rechazo y vencimiento, con lectura sincronizada. Se actualizan al entrar, volver a la pestaña o actualizar el banco. Los resultados propios de los últimos 30 días incluyen impresiones, alcance único, clics y CTR por publicación. Pueden sumar versiones anteriores. Los consejos explican el criterio usado y no modifican el anuncio.

## Alternativas y consecuencias

La [migración](../../supabase/migrations/20261215001000_moderacion_ads.sql) limita la consulta del portal a solicitudes propias incluso para ADMIN. Programa el aviso de vencimiento a las 00:00 argentinas del día posterior al fin y lo reprograma si cambia la fecha. Ver [pruebas de permisos, versiones y aislamiento](../../supabase/pruebas/moderacion_ads.sql).

Se descarta duplicar la solicitud al corregirla: cambiaría su identificador y separaría el seguimiento. Se eligen avisos en el portal para no enviar motivos de rechazo por canales externos. El titular debe abrir el portal para consultarlos. El tablero global y los resultados de otras cuentas siguen reservados a ADMIN.

Ver [pruebas del banco](../../infra/admin/pruebas.mjs), [portal](../../infra/admin/pruebas-solicitar.mjs) y [recorrido beta](../pruebas-beta.md).
