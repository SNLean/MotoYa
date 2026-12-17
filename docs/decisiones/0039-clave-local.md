---
area: Operación
clase: Decisión
tipo: decision
estado: Aceptada
fecha: 2026-12-13
---
# 0039 — Custodia de la clave de respaldos solo en la PC

## Contexto

La tarea de [respaldos locales](0036-entornos-y-recuperacion.md) necesita cifrar y verificar sin intervención a las 03:00. La clave debe permanecer fuera de las copias de E: y del repositorio.

## Alternativas y decisión

El titular eligió custodia exclusiva en la PC, sin duplicado en pendrive ni gestor de contraseñas. [Windows PowerShell](../../infra/respaldos/clave.ps1) genera 32 bytes aleatorios y los protege con [DPAPI](https://learn.microsoft.com/dotnet/api/system.security.cryptography.dataprotectionscope) para el usuario actual. El [proceso de respaldo](../../infra/respaldos/respaldo.mjs) los recibe por una tubería local en memoria.

## Consecuencias

Usar el mismo perfil para ejecutar la tarea y extraer copias. Un proceso con sus permisos puede descifrar la clave. Perder el perfil, el archivo protegido o la instalación puede dejar todas las copias irrecuperables. [Procedimiento de operación](../../infra/respaldos/README.md).
