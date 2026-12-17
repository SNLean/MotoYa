# Respaldos locales de MotoYa (Windows)

**Estado: [operación local](../../docs/roadmap/plan-pro-entornos-y-backups.md).** Para un proyecto por instalación. La tarea escribe en
`E:\MotoYa\Backups\DD-MM-AAAA-HH-MM-SS` (hora argentina). No hay subida, restauración
en producción ni cambios de sistema al correr las pruebas.

## Preparación del operador

1. Cuenta Windows dedicada, sin administración para la ejecución, con permiso de
   inicio por lotes. Proteger código, binarios, configuración y perfil contra escritura
   de terceros. Usar rutas estables, volúmenes NTFS cifrados, ACL privadas y letra E:
   fija disponible sin sesión (no una unidad de red mapeada). Crear `E:\MotoYa\Backups`
   vacía y `E:\MotoYa\Cuarentena` separada, fuera de sincronización. Reservar espacio
   para 31 copias completas más el ensayo. Una copia en la misma PC no cubre robo ni
    ransomware. Por decisión del titular, la única copia se guarda en esta PC.
2. Node 24 actualizado, Windows PowerShell 5.1 con ScheduledTasks, `ssh.exe` de
   OpenSSH y `tar.exe` para las pruebas. Clientes PostgreSQL compatibles con la versión
   del servidor (`psql.exe`, `pg_dump.exe`, `pg_restore.exe`). Conectividad directa a
   `db.<ref>.supabase.co:5432` (normalmente IPv6), CA del servidor en
   `%APPDATA%\postgresql\root.crt` y `%APPDATA%\postgresql\pgpass.conf` privado con
   `db.<ref>.supabase.co:5432:postgres:postgres:<contraseña escapada>`. Sin variables
   `PG*` heredadas. Verificar permisos de lectura completos, incluso Auth, Storage y
   `privado`; no se omiten tablas ante errores. No usar el pooler transaccional.
   Si no hay IPv6, usar el **Session pooler** de Connect en Supabase: agregar
   `"pooler": "aws-2-us-east-1.pooler.supabase.com"` al JSON solo si coincide con el
   destino verificado. En `pgpass.conf` usar `<pooler>:5432:postgres:postgres.<ref>:<contraseña escapada>`.
   Verificar el certificado con la CA descargada desde Database → Settings del proyecto.
   No usar el pool transaccional (6543) ni desactivar `verify-full`.
3. Configurar en `%USERPROFILE%\.ssh\motoya-respaldo.conf` el alias SSH `motoya-respaldo` con identidad
   dedicada, `IdentitiesOnly yes`, sin interacción, sin forwarding y con huella
   verificada por otro canal en `known_hosts`. En la VPS, instalar [lectura.sh](lectura.sh)
   como `/usr/local/sbin/motoya-respaldo` de root, modo 700. La entrada de la clave
   pública en `authorized_keys` debe comenzar por `restrict,command="/usr/local/sbin/motoya-respaldo"`.
   Solo admite las operaciones `historias` y `configuracion` (lista cerrada, sin `eval`), GNU tar y
   acceso exclusivamente de lectura. Confirmar rutas reales **antes** de activar:
   `/var/lib/motoya-historias` salvo `.carga-*`, `/etc/motoya-historias.env`,
    `/etc/systemd/system/motoya-historias.service`, `/etc/nginx/sites-available/motoya-landing.conf` y los dos
   módulos en `/opt/motoya-historias`. Si cambia el proxy o hay enlaces simbólicos,
   adaptar y probar el script. Para revocar, quitar únicamente la entrada de esa clave
   en la VPS y verificar que ya no autentique. No conceder shell de root. El TAR de configuración
   contiene secretos; rotarlos ante pérdida.
4. Crear `C:\ProgramData\MotoYa\respaldo.json` UTF-8 **fuera del repo**, solo
   legible por la cuenta y administradores. Ejemplo de estructura, sin valores reales:

   ```json
   {
     "proyecto": "<referencia de 20 caracteres>",
     "pgBin": "C:\\Program Files\\PostgreSQL\\17\\bin",
     "recuperacion": {
       "revision": "<commit desplegado y migración aplicada>",
       "versiones": "<PostgreSQL, extensiones, Node, ffmpeg, sistema>",
       "auth": "<URLs, OAuth, SMTP, MFA, plantillas y políticas>",
       "infra": "<DNS, proxy, puertos, tareas, Edge Functions y despliegue>",
       "custodia": "<identidad de Windows y referencia al registro de bajas>"
     }
   }
   ```

   Las credenciales de Storage y la clave AES no van en el JSON. Para una instalación
   nueva, desde PowerShell con Supabase CLI autenticada, ejecutar
   `.\clave.ps1 -Crear -ProyectoStorage <ref>` con la referencia verificada.
   Importa la clave administrativa `default` existente en `storage-secret-<ref>.dpapi`,
   protegida por Windows para el perfil y asociada al proyecto. No ejecutar de nuevo
   si ya está configurada. La tarea solo hace GET y envía `apikey` sin seguir redirecciones;
   la clave tiene privilegios administrativos, no está limitada a lectura. Si se rota,
   detener la tarea, reemplazar solo la credencial de Storage e iniciar una verificación.

   Al preparar una instalación nueva con `Backups`
   vacío, ejecutar **una sola vez** `.\clave.ps1 -Crear` desde Windows PowerShell
   con la identidad de la tarea. En esta PC ya se hizo. Para comprobarla ejecutar
   `.\clave.ps1` sin parámetros. El modo interno de lectura se reserva al proceso
   de respaldo. No redirigirlo a archivos ni registros.
   DPAPI protege `%LOCALAPPDATA%\MotoYa\respaldo.dpapi` para el usuario actual.
   Sin duplicado externo: antes de reinstalar Windows o eliminar el perfil hay que
   resolver la continuidad de las copias. Perder ese acceso puede inutilizarlas.
   El bloque `recuperacion` es un inventario **manual**: actualizar en cada cambio,
   conservar el código de esa revisión y los secretos necesarios en custodia aparte.
   No se exportan roles globales, claves internas de Vault ni ajustes del panel.
5. Aplicar la [migración de bajas](../../supabase/migrations/20261213000900_registro_bajas.sql)
   al proyecto autorizado antes de la primera copia. Los triggers registran los cambios
   en la misma transacción, incluso con Windows apagado. La tarea `MotoYa-Bajas`
   sincroniza cada cinco minutos `E:\MotoYa\RegistroBajas\<ref>\indice.gcm`,
   fuera de la purga de respaldos. El primer `iniciar-bajas` exige Backups vacío y
   nunca reemplaza un índice. `bajas` comprueba el historial previo y la concordancia
   con Auth. No borrar el índice ni reiniciarlo ante una discrepancia. Si queda
   `en-curso` tras un corte, comprobar que no haya procesos activos antes de retirar
   el bloqueo. Sin fuente vigente no habilitar acceso. Las bajas pendientes excluyen
   la cuenta. Los retiros individuales de contenido requieren un control adicional.

## Copia puntual de base previa a migrar

`basePrevia` en [respaldo.mjs](respaldo.mjs) usa la misma clave DPAPI y TLS.
Sin fecha crea una copia en `E:\MotoYa\PreMigracion\<ref>\<fecha>`.
Con fecha verifica ambos archivos y, si recibe un tercer argumento, entrega el
dump a ese flujo privado. Para inspección usar la entrada de `pg_restore --list`
sin imprimir datos. No enviar a una base activa. Esta copia no incluye objetos
de Storage ni archivos de la VPS. No forma parte de la rotación automática:
retirarla manualmente al cumplir 30 días y conciliar las bajas posteriores
antes de habilitar cualquier clon. La copia previa no contiene el nuevo registro.

## Ensayo y activación manual

Desde `infra\respaldos`, con la identidad que hará las copias:

```powershell
node --test .\pruebas.mjs
.\programar.ps1
```

Las pruebas solo usan fixtures efímeras en este directorio, sin red, configuración
real ni PostgreSQL. Verifican bytes y TAR restaurado, integridad, clave incorrecta,
inventario cambiante, retención y protección de carpetas ajenas. El segundo comando
solo muestra la definición. Antes de producción hacer el circuito siguiente en un
proyecto y VPS de ensayo con datos ficticios, incluidas cuentas eliminadas después
de la copia. Mantener raíces y claves independientes por ambiente.

```powershell
node .\respaldo.mjs iniciar-bajas  # solo al preparar el proyecto por primera vez
node .\respaldo.mjs bajas
node .\respaldo.mjs copiar
node .\respaldo.mjs verificar 13-12-2026-03-00-00
node .\respaldo.mjs cuarentena 13-12-2026-03-00-00
```

Sustituir la fecha por la emitida. Verificar y extraer con el mismo perfil en esta PC;
solo `verificar` funciona sin consultar la fuente actual. Comprobar código de
salida cero en cada paso. Tras el ensayo completo y autorización, registrar una vez
con `.\programar.ps1 -Activar` (requiere permiso de registro y contraseña de Windows,
no PIN). Con `-Activar -SoloConSesion` usa el token interactivo del mismo usuario,
sin guardar contraseña, con privilegios limitados. Funciona con pantalla bloqueada,
no con la sesión cerrada. Instalar los cuatro archivos de ejecución (`programar.ps1`,
`respaldo.mjs`, `clave.ps1`, `control-bajas.sql`) en una carpeta estable y restringida
fuera del repositorio. Al actualizar, comprobar hashes y probar desde esa carpeta.
No sobrescribe otra tarea deliberadamente. Revisar con
`Get-ScheduledTaskInfo -TaskName MotoYa-Respaldo` y `Get-ScheduledTaskInfo -TaskName MotoYa-Bajas`.
Para detener ambas usar `Disable-ScheduledTask` con cada nombre.

Disparo diario 03:00 Argentina (06:00 UTC, independiente del huso de la PC;
reprogramar si Argentina cambia de offset). `StartWhenAvailable` recupera la
ejecución perdida al volver a estar disponible el equipo, sin reconstruir días
anteriores. Tres reintentos cada 30 min, límite 12 h, sin solapamiento de la tarea.
No iniciar copias manuales simultáneas. Probar un apagado planificado y revisar
historial, último resultado, antigüedad de la última copia y espacio diariamente.

## Garantías y fallos

- `pg_dump -Fc -Z0` de toda la base accesible, dos TAR por SSH e inventario de
  recuperación completos. Supabase Storage es incremental desde el segundo día.
  La primera copia descarga cada objeto por HTTPS. Después se contrasta con el
  último índice autenticado por proyecto, bucket, ruta, versión, tamaño, dueño y MIME.
  Si coincide, se comprueba la pieza cifrada y se crea un enlace físico NTFS.
  Si no tiene versión, cambia, falla la lectura o no se puede enlazar, se descarga.
  El índice v2 conserva la fecha y el nombre de cifrado originales; v1 sigue siendo
  legible. Cada fecha se restaura sola, sin recorrer una cadena de copias.
  **No modificar piezas en el lugar**: los enlaces comparten los mismos bytes y
  una corrupción puede afectar varias fechas. La purga quita enlaces, liberando
  espacio cuando vence la última referencia. Se compara
  la lista SQL antes/después (máximo 128 MiB), ruta, versión y tamaño; se guardan
  propietario y MIME. No hay instantánea atómica entre servicios: usar una ventana
  sin escrituras y conciliar referencias, tamaños y recuentos al recuperar.
- Cada pieza se comprime con gzip y cifra en flujo con AES-256-GCM (IV aleatorio,
  fecha y nombre autenticados; límite por pieza comprimida inferior a 64 GiB).
  `indice.gcm` autentica inventario, tamaños y SHA-256. Se relee y verifica todo
  antes del renombrado final. No se escriben temporales en claro durante la copia.
- Solo tras publicar una copia válida se eliminan las de al menos 30 × 24 h desde
  su inicio, con índice autenticado y conjunto exacto de nombres. Un fallo de
  limpieza también devuelve error aunque la nueva copia exista. Si se interrumpe
  el proceso, revisar `.parcial-*`, carpetas desconocidas o vencidas y purgarlas
  manualmente tras confirmar origen e inactividad. Sin energía o con fallos no se
  garantiza borrado puntual. Al rotar clave separar generaciones y retirar las
  anteriores al vencer con su clave original. No adelantar el reloj.

## Restaurar sin reactivar bajas

1. Aislar el destino, sin clientes, salida de red, correo, trabajos ni webhooks.
   `cuarentena` verifica antes de extraer y crea una carpeta nueva en
   `E:\MotoYa\Cuarentena\<fecha>` con **datos en claro**. No monta servicios, no
   ejecuta el dump, no extrae rutas remotas ni publica objetos. Ante cualquier
   error descartar la extracción. Trabajar solo en un volumen protegido.
2. Inspeccionar `pg_restore --list base.dump` y `tar -tf` de ambos TAR. Revisar
   SQL, rutas, enlaces, permisos y secretos. Preparar un clon Supabase desechable
   compatible, con roles y extensiones requeridos. Ajustar una lista de restauración
   (`--use-list`) para evitar conflictos con esquemas administrados y metadatos
   Storage; no recrear sesiones, tokens, códigos ni tareas. Ensayar con
   `pg_restore --exit-on-error --single-transaction --use-list=lista.txt --dbname=clon_aislado base.dump`
   únicamente con conexión local verificada. Un dump completo no se importa a
   ciegas sobre un proyecto administrado.
3. Conciliar en aislamiento contra el registro **actual**, incluyendo cambios
   posteriores al respaldo. Excluir cuentas desconocidas, pendientes o eliminadas,
   perfiles, relaciones, contenido y medios asociados. Mantener pendientes y
   plazos originales en custodia independiente; nunca reiniciar el plazo. Invalidar
   sesiones. Preparar autenticación local en `pgpass.conf` para el clon en
   `127.0.0.1:<puerto>:clon_aislado:postgres`. Sin permitir cambios en el origen
   durante el corte, ejecutar `node .\respaldo.mjs controlar-clon <puerto>`.
   El proceso consulta el origen, comprueba el registro cifrado y pasa las huellas
   activas al [control SQL](control-bajas.sql) por entrada estándar, sin CSV.
   El control revierte su tabla temporal y falla si no hay lista válida, si quedan
   bajas, sesiones o titulares no admitidos. No publica ni modifica el clon.
4. `inventario.json` vincula `objeto-N` con bucket, ruta y titular. Reponer vía API
   Storage solo archivos con propietario activo **y** referencia aún válida, sin
   sobrescribir; comprobar privacidad de buckets, MIME, políticas y propietario.
   Para historias recuperar solo UUID presentes en `public.historias` saneada con
   autor activo, medio y miniatura; omitir huérfanos y retiros. No descomprimir
   masivamente sobre la VPS. Revisar configuración, permisos y rotar credenciales.
5. Repetir control, verificar RLS con dos usuarios, accesos denegados a bajas y
   medios privados, recuentos y lectura de muestras. Refrescar el registro hasta
   el corte final. Si hay dudas, mantener aislado. Documentar fecha, duración y
   resultado sin datos personales; destruir la cuarentena al terminar.
