---
area: Comunidad
clase: Decisión
tipo: decision
estado: Aceptada
fecha: 2026-12-15
---
# 0048 — Alcance único y recomendaciones de MotoYa Ads

## Contexto

La [rotación gratuita](0047-emprendimientos-ads.md) conserva contadores acumulados. Sumar alcances diarios duplica lectores y no permite comparar períodos. Tampoco se puede reconstruir el historial anterior a la activación.

## Decisión

El [histórico privado](../../supabase/migrations/20261215000800_estadisticas_ads.sql) registra las transiciones de vista y clic ya validadas en el servidor. Agrupa por cuenta, fecha argentina, pieza y versión reservada. No guarda coordenadas, sesión ni hora de interacción en el historial. Se conservan 90 fechas, incluida hoy, con purga diaria a las 03:00 UTC. Al eliminar una cuenta o promoción se borran las filas vinculadas. La desactivación temporal no prolonga el plazo. Solo administradores verificados consultan agregados.

El [tablero](../../infra/admin/estadisticas.js) cuenta lectores distintos por período, día y pieza. CTR = clics / impresiones; frecuencia = impresiones / alcance único. Sin denominador se muestra «—». Los acumulados previos siguen separados. Una reserva sin vista no suma una impresión. El registro conserva el criterio previo de última reserva de la pieza en esa sesión; los originales del Muro tienen versión 1.

El [centro de optimización](../../infra/admin/analisis.js) compara dos períodos de siete días completos sin incluir hoy. Cada uno necesita al menos 100 impresiones de la versión actual en tres días distintos. La señal de posible fatiga requiere al menos cinco clics iniciales, descenso relativo del CTR de al menos 30 %, frecuencia de al menos dos en 14 días y ausencia de otras versiones en esas impresiones. Sin enlace en el banco se recomienda revisar el contacto. No se alteran automáticamente la rotación ni los estados.

## Alternativas y consecuencias

Se descartó guardar eventos individuales indefinidamente o inferir lectores únicos a partir de totales. El alcance exacto exige asociar temporalmente los recuentos a una cuenta. El borrado puede reducir cifras de períodos anteriores. Las señales son orientativas: no explican causalidad ni miden ventas. Revisar umbrales con tráfico real y publicar la [privacidad actualizada](../../sitio-fuente/paginas/privacidad.html) antes del lanzamiento.

Ver [pruebas SQL](../../supabase/pruebas/estadisticas_ads.sql), [filtros y fatiga](../../infra/admin/pruebas-analisis.mjs) y [tablero](../../infra/admin/pruebas-estadisticas.mjs).
