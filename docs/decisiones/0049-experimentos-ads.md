---
area: Comunidad
clase: Decisión
tipo: decision
estado: Aceptada
fecha: 2026-12-15
---
# 0049 — Comparar anuncios sin aumentar el cupo del emprendimiento

## Contexto

El [registro de emprendimientos](0047-emprendimientos-ads.md) permite reutilizar una ficha. El [historial](0048-estadisticas-ads.md) mezcla públicos y períodos distintos, por lo que comparar sus totales no equivale a repartir dos variantes durante una prueba.

## Decisión

[Mis solicitudes](../../infra/admin/solicitar.js) registra la ficha al enviar la primera publicación desde una cuenta existente. Actualiza el seguimiento al volver a la pestaña sin reemplazar el formulario. La revisión sigue siendo manual por pieza.

[ADMIN](../../infra/admin/experimentos.js) compara dos piezas de la misma ficha, vigentes y con enlace. El lector mantiene su variante durante la prueba. El panel muestra alcance, impresiones, clics y CTR. Con menos de 100 impresiones o 50 lectores por variante indica muestra insuficiente. Superar ambos mínimos permite una comparación descriptiva, no una conclusión estadística. Finalizar no apaga la variante con menos clics.

## Alternativas y consecuencias

El [motor SQL](../../supabase/migrations/20261215000900_experimentos_ads.sql) asigna una variante por hash de prueba y cuenta, con probabilidad 50/50, sin garantizar grupos de igual tamaño. No sustituye una variante oculta por la otra. Solo atribuye reservas de la prueba confirmadas mientras esté abierta. Dura hasta 30 días. Al retirar una pieza se interrumpe, pero se conservan los recuentos por lector y la referencia de las variantes hasta 90 fechas argentinas desde el inicio. La eliminación definitiva de la cuenta purga los datos vinculados. Ver [pruebas de reparto, permisos y purga](../../supabase/pruebas/experimentos_ads.sql).

Fuera de A/B, primero se elige la ficha y después se comparan sus piezas de igual cercanía. Con al menos 30 impresiones de la versión vigente en siete fechas se usa `(clics + 1) / (impresiones + 20)`. En el 20 % de las oportunidades se prioriza explorar las menos vistas.

Se descarta premiar a una marca frente a otras por acumular más clics o crear más piezas. Fuera de la prueba, la adaptación se limita a elegir contenido de una misma ficha. Durante la comparación se evita favorecer a la variante que arrancó mejor. Cambiar una pieza invalida la comparación. Para interpretar los resultados conviene variar un solo elemento y conservar el destino.

Ver [pruebas del portal](../../infra/admin/pruebas-solicitar.mjs), [integración del panel](../../infra/admin/pruebas.mjs) y [pruebas beta](../pruebas-beta.md).
