---
area: Operación
clase: Decisión
tipo: decision
estado: Aceptada
fecha: 2026-12-13
---
# 0040 — Respaldo incremental de Supabase Storage

## Contexto

Las [copias diarias](0036-entornos-y-recuperacion.md) conservan 30 días en la misma PC. Descargar fotos sin cambios cada noche consume espacio y transferencia.

## Alternativas y decisión

En lugar de copias completas diarias o semanales de Storage, reutilizar piezas cifradas verificadas mediante [enlaces físicos NTFS](https://learn.microsoft.com/windows/win32/fileio/hard-links-and-junctions). El [script](../../infra/respaldos/respaldo.mjs) crea un inventario completo por fecha, incluye los cambios y omite los objetos eliminados. PostgreSQL y ambos TAR de la VPS siguen completos.

## Consecuencias

Restaurar una fecha no requiere las anteriores. El índice autenticado conserva la identidad del cifrado original. Cada ejecución verifica las piezas reutilizadas; la corrupción de una pieza compartida puede afectar varias fechas. Sin versión fiable se descarga de nuevo. Ver [pruebas](../../infra/respaldos/pruebas.mjs) y [procedimiento](../../infra/respaldos/README.md).
