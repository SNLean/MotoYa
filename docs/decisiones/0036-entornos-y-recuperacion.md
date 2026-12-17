---
area: Operación
clase: Decisión
tipo: decision
estado: Aceptada
fecha: 2026-12-13
---
# 0036 — Separación de entornos y respaldos en Windows

## Contexto

Los nombres de los dos proyectos Supabase no coinciden con su uso. La app conectada ya tiene cuentas y archivos reales. Una migración destructiva ensayada allí puede afectar usuarios.

## Alternativas y decisión

En vez de compartir la base o trasladar usuarios, conservar `scjyqfnercafrgpzcsom` como producción. Destinar `dymrcirmlvkwwowwixls`, sin cuentas ni archivos al consultar, a desarrollo aislado. No copiar datos reales ni compartir servicios privados. Revisar las [transferencias](../roadmap/region-de-supabase.md).

En lugar de una copia externa de pago se eligió una única copia local diaria cifrada en `E:\MotoYa\Backups\DD-MM-AAAA-HH-MM-SS`, a las 03:00 de Argentina con retención de 30 días. Presupuesto adicional orientativo de USD 50 mensuales, no autorización de compra.

## Consecuencias

Si la PC está apagada se recupera la ejecución al encenderla, no los días perdidos. Pérdida del disco o clave puede inutilizar todas las copias. Seguir el [procedimiento](../../infra/respaldos/README.md), probar recuperación en cuarentena y [conciliar bajas](../../infra/respaldos/control-bajas.sql) antes de habilitar accesos.
