---
area: Operación
clase: Roadmap
tipo: roadmap
grupo: Seguridad técnica
estado: En curso
orden: 6
---
# Plan Pro, entornos separados y backups

**13/12/2026:** [decisión 0036](../decisiones/0036-entornos-y-recuperacion.md). El [programador de Windows](../../infra/respaldos/programar.ps1) y el [respaldo](../../infra/respaldos/respaldo.mjs) están preparados, sin activar. Antes de programar, configurar credenciales restringidas, clientes PostgreSQL, espacio, clave y [ensayo de restauración](../../infra/respaldos/README.md). No se contrató un plan nuevo.

- Plan Pro de Supabase.
- Proyectos separados para desarrollo y producción.
- [x] Ensayo PostgreSQL 17 aislado: con los permisos predeterminados de Supabase, las primeras 26 migraciones reproducen las 658 firmas de producción del [comparador](../../supabase/comparar-esquema.sql). Tras las siete del 13/12 coinciden las 809 de Frankfurt. Se conservaron dos perfiles ficticios activos, un consentimiento histórico y ninguna fecha inventada. Auth y Storage simulados; no se probaron correo, cron, red ni ingreso real.
- [x] [Historial reparado](https://supabase.com/docs/reference/cli/supabase-migration-repair) en producción sin repetir SQL. La simulación mostró solo las siete migraciones previstas; tras aplicarlas, 33 versiones y cero pendientes. La [validación del alta](../../supabase/migrations/20261213000500_privacidad.sql) exige comprobante para registros por correo.
- [x] Ensayo local con datos ficticios: PostgreSQL 17.11, `pg_dump`, cifrado, verificación, cuarentena y `pg_restore` en otra base vacía. El [control de bajas](../../infra/respaldos/control-bajas.sql) permitió el listado vigente y bloqueó el que omitía la cuenta restaurada.
- [ ] Completar la restauración integral de ensayo con Auth, Storage, VPS y un registro independiente de bajas y retiros. La prueba local no cubre estos servicios.
- [x] Preparación en Windows: `E:\MotoYa\Backups` y `E:\MotoYa\Cuarentena` creadas con ACL restringidas, 47,7 GB libres al comprobar. CA y credencial de PostgreSQL configuradas en el perfil local. Conexión al [pool de sesión con TLS](../../infra/respaldos/README.md) verificada con `verify-full`. `pg_dump` completado descartando la salida. Inventario SQL: ocho objetos de Storage; falta comprobar la descarga.
- [x] VPS: clave SSH dedicada y [comando forzado](../../infra/respaldos/lectura.sh) instalados. Se validaron ambos TAR en memoria (Historias sin medios y cinco archivos de configuración), el rechazo de comandos ajenos y de sesión sin comando.
- [x] [Custodia local](../decisiones/0039-clave-local.md) con DPAPI. Cifrado y recuperación de datos ficticios comprobados entre procesos bajo el mismo usuario de Windows.
- [x] [Storage incremental](../decisiones/0040-storage-incremental.md): ensayo en E: con tres fechas, una descarga simulada y restauración después de vencer las primeras dos. En producción se verificaron en memoria 8 objetos (3.724.251 bytes), tamaños e inventario estable. [Credencial administrativa existente](../../infra/respaldos/README.md) protegida por DPAPI, separada de la clave AES.
- [x] [Registro independiente de bajas](../decisiones/0041-registro-de-bajas.md) en desarrollo: migración aplicada, índice cifrado inicial comprobado en E: y ensayo de clon local con titulares permitidos y excluidos.
- [x] [Copia puntual de PostgreSQL](../../infra/respaldos/README.md#copia-puntual-de-base-previa-a-migrar) de producción del 13/12/2026 a las 18:45:05 de Argentina. Verificados cifrado, integridad y catálogo con `pg_restore --list`. Retiro manual el 12/01/2027. Sin restauración real.
- [x] Registro de bajas de producción instalado. Índice independiente cifrado inicializado y vuelto a comprobar en E: con dos cuentas activas.
- [x] Primera copia integral verificada el 13/12/2026 a las 19:09:33 de Argentina: PostgreSQL, ocho objetos de Storage, Historias sin medios, configuración VPS, inventario e índice. Configuración restringida en `C:\ProgramData\MotoYa\respaldo.json`. Actualizar el inventario tras cambiar versiones, configuración o código desplegado.
- [x] Ensayo de la primera copia en PostgreSQL en memoria (PGlite) sin servicios externos: 38 tablas de datos, Auth limitado a identificadores y confirmación, sin sesiones ni códigos. Dos perfiles conciliados con el índice actualizado; ocho objetos por tamaño, propietario, versión, ruta y SHA-256. Lectura de ambos TAR (cinco entradas de servidor, Historias vacío). No se arrancaron Auth, Storage ni VPS.
- [x] Tareas [registradas](../../infra/respaldos/programar.ps1) desde `C:\ProgramData\MotoYa\respaldos`, actualizadas de `Interactive` a `Password` para funcionar sin sesión iniciada, mismo usuario y permisos limitados. Diario a las 03:00 de Argentina, tres reintentos, recuperación de ejecución pendiente, bajas cada cinco minutos. Retención 30 días tras copia válida. 47,7 GB disponibles, suficientes con el tamaño actual.
- [ ] Confirmar primera ejecución después de reiniciar sin iniciar sesión. BitLocker sin protección en C: y E:; se mantienen AES-GCM y DPAPI, evitar extracción en claro. Falta ensayo de servicios completos en destino protegido.
- Registro de conexiones.
- Servidor de mail propio.
- CAPTCHA.

**Por ahora, plan gratis** (decisión del dueño, 2026-12-10): los dos proyectos («MotoYa» de prueba y «MotoYa Producción») siguen en el plan gratis mientras se pasan los datos a Supabase. Lo que eso deja abierto, a cerrar antes de cargar datos reales o al pasar a Pro:

- **Backups (control 8.13):** el plan gratis no da backups diarios para restaurar desde el panel. Mientras tanto, hacer copias a mano con `npx supabase db dump` y guardarlas cifradas fuera del repositorio.
- **Pausa por inactividad:** Supabase pausa los proyectos gratis que pasan un tiempo sin uso. Sirve para desarrollar, no para tener gente usando la app.
- **Límites de base, archivos y transferencia** más bajos que en Pro: confirmarlos en `https://supabase.com/pricing` antes de subir las fotos a Storage.

Parte del [camino hacia la certificación ISO](../roadmap.md#camino-hacia-la-certificación-iso).
