---
area: Operación
clase: Decisión
tipo: decision
estado: Aceptada
fecha: 2026-12-13
---
# 0041 — Registro independiente de bajas para restauraciones

## Contexto

Una copia anterior a la [baja](0034-baja-y-recuperacion.md) aún contiene la cuenta. La purga borra su fila de `privado.bajas`. La PC puede estar apagada.

## Alternativas y decisión

Se descartaron el control manual y la captura solo diaria. La [migración](../../supabase/migrations/20261213000900_registro_bajas.sql) registra altas, bajas, recuperaciones y eliminaciones en la transacción original. Guarda la huella SHA-256 del UUID, estado, fecha y plazo, sin FK al usuario. La huella sigue siendo un dato seudonimizado. La línea base cubre las cuentas existentes desde la instalación, no reconstruye bajas históricas.

La [tarea de Windows](../../infra/respaldos/programar.ps1) prepara una sincronización cada cinco minutos fuera de las carpetas diarias. El [script](../../infra/respaldos/respaldo.mjs) verifica continuidad, coincidencia con Auth y autenticidad del índice local AES-GCM. Si Windows estuvo apagado, incorpora los eventos al siguiente ciclo con conexión.

## Consecuencias

El último índice por sí solo no demuestra que esté actualizado. Sin origen confiable o con discrepancias se bloquea el flujo normal de extracción y control. El [control del clon](../../infra/respaldos/control-bajas.sql) se ejecuta antes de habilitarlo; no borra ni publica datos. Una restauración manual fuera de este procedimiento no queda protegida. Antes de producción definir retención de huellas y tratamiento de retiros individuales de contenido. Ver [procedimiento](../../infra/respaldos/README.md).
