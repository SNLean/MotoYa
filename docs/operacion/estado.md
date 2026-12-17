---
area: Operación
clase: Estado
fecha: 2026-12-13
---
# Qué está disponible y dónde

[Inicio](../README.md) · [Código](../codigo/indice.md) · [Pruebas entre teléfonos](../pruebas-beta.md) · [Salida de la beta](../beta.md)

**Corte del 13 de diciembre de 2026.** La beta instalable aún no se distribuye. Los datos de las cuentas conectadas son reales. Esta nota reúne las últimas comprobaciones registradas; no monitorea servidores en vivo.

## App y entregas

| Entorno | Evidencia | Qué queda por confirmar |
| --- | --- | --- |
| Integrado en `main` | [#64](https://github.com/SNLean/MotoYa/pull/64) tipografía, [#65](https://github.com/SNLean/MotoYa/pull/65) muro, [#66](https://github.com/SNLean/MotoYa/pull/66) citas, [#67](https://github.com/SNLean/MotoYa/pull/67) Guardados y [#68](https://github.com/SNLean/MotoYa/pull/68) primera entrega de Historias. Última referencia revisada: [8efca74](https://github.com/SNLean/MotoYa/commit/8efca74c608a2a3a9a5bcb68523572534a6a98eb). | Verificar la rama antes de atribuir cambios posteriores a `main`. |
| Desarrollo local | `beta/historias-privadas`: perfil beta, Historias privadas, comunidad en vivo y navegación. Expo Go usa el túnel que emite el QR. | Pruebas con dos teléfonos, aprobación visual, PR y CI. |
| Distribución | Proyecto [@briwkzs-team/motoya](https://expo.dev/accounts/briwkzs-team/projects/motoya) creado y vinculado. Variables públicas de Supabase, Historias y alcance configuradas en `preview` y `production`. [Canales y runtime](../decisiones/0037-distribucion-argentina.md) preparados localmente. | Identidad Google en revisión, teléfono pendiente, Apple pendiente. Sin build, publicación ni OTA de esta revisión. |

## Servicios con evidencia de producción

**Respaldos locales:** [estado y límites](../roadmap/plan-pro-entornos-y-backups.md). Tareas `MotoYa-Respaldo` y `MotoYa-Bajas` en modo `Password`, sin requerir sesión interactiva. Requieren PC encendida, red y acceso a E:. Al cambiar la contraseña de Windows, actualizar las credenciales de ambas tareas y verificar la lectura de una copia anterior. Los scripts instalados no se actualizan al cambiar de rama.

| Componente | Última comprobación registrada | Referencia operativa |
| --- | --- | --- |
| Supabase | Registro habilitado con confirmación de correo. Migraciones de comunidad hasta `20261211002000`. Realtime y purga de avisos cada 15 min. | [Persistencia por función](../codigo/persistencia.md) y [pruebas](../pruebas-beta.md#qué-está-desplegado). |
| `calcular-ruta` | Versión 12 activa el 12/12, verificación JWT habilitada y respuesta 401 sin sesión. Esto acredita el control de acceso, no el recorrido completo. | [Función](../../supabase/functions/calcular-ruta/index.ts) · [pruebas pendientes](../mapa-y-ubicacion.md#pruebas). |
| Historias | Servicio privado en Brasil, con procesamiento de medios y acceso por `/historias`. | [Instalación](../../infra/historias/README.md) · [unidad](../../infra/historias/motoya-historias.service) · [pruebas](../../infra/historias/pruebas.mjs). |
| Photon | Índice argentino disponible en `/direcciones`. | [Operación del índice](../../infra/photon/README.md) · [unidad](../../infra/photon/motoya-photon.service). |
| Landing | El [proxy](../../infra/landing/nginx.conf) comparte el dominio con Historias y Photon. El 12/12 la [política pública](https://motosargentina.com/privacidad/) difería del texto local. | [Pendiente legal](../roadmap/politica-de-privacidad-y-consentimiento.md) · [publicación de la landing](../landing.md). |

## Antes del próximo despliegue

**Panel ADMIN de desarrollo:** desde el 15/12, el titular autoriza publicar directamente los cambios del panel en [ADMIN](https://admin.motosargentina.com/) tras aprobar las pruebas, manteniendo la conexión a Frankfurt. Verificar por HTTPS y registrar la versión anterior. Esta autorización se limita al panel de desarrollo.

1. Verificar el proyecto Supabase por referencia y contrastar el historial de [migraciones](../../supabase/migrations/). Verificar un respaldo y su restauración antes de aplicar SQL en producción. No ejecutar `--include-all` sobre tablas existentes.
2. Distinguir la [web de prueba](../desarrollo.md#app-web-de-prueba-en-la-vps) del sitio público. El [actualizador de la landing](../../infra/landing/actualizar.sh) publica `sitio/`, no despliega servicios Node ni cambia nginx.
3. Verificar qué proveedor se usa con el [interruptor de rutas](../motoya-maps.md#el-interruptor). El [Valhalla de prueba](../../infra/valhalla/compose.prueba.yaml) no acredita que el servidor propio procese tráfico de producción.
4. Al cerrar una entrega, registrar fecha, entorno, versión, resultado y cómo volver a la versión anterior. Enlazar evidencia sin copiar credenciales, coordenadas personales ni sesiones.

## Orden de integración del 13/12

1. **Desarrollo:** [Frankfurt](https://supabase.com/dashboard/project/dymrcirmlvkwwowwixls) sigue rotulado «MotoYa Producción». El 13/12 se aplicaron las 29 migraciones del plan: 31 versiones en total, sin diferencias al repetir la simulación. Se desplegaron `calcular-ruta`, `mandar-codigo` (ambas con JWT) y `gestion-cuenta` (pública por diseño), versión 1. Las redirecciones de Auth apuntan a `motoya://auth-callback` y `localhost:8081/auth-callback`, incluida recuperación. Registro por correo con confirmación obligatoria. EAS `development` usa la URL y clave publicable de este proyecto.
2. **Pruebas en Frankfurt:** tras la [auditoría de permisos](../roadmap/seguridad-por-fila-rls.md), 32 versiones instaladas, 18 archivos SQL aprobados con rollback, RLS en 21 tablas públicas y 14 privadas, dos buckets privados y cinco tablas en Realtime. `pg_net`, `pg_cron` y `project_url` configurados, dos tareas activas. Purga de cuentas ejecutada sin cuentas vencidas. El asesor pasó de 21 a 20 advertencias. Pendientes la IP del gateway, permisos de `net` y pruebas con archivos entre dispositivos.
3. **Producción:** `scjyqfnercafrgpzcsom` en `us-east-1`. Al 13/12, 33 versiones hasta [registro de bajas](../../supabase/migrations/20261213000900_registro_bajas.sql), RLS en 36/36 tablas de la app, `pg_net` y ambas purgas activas. `project_url` en Vault y [gestion-cuenta](../../supabase/functions/gestion-cuenta/) v1 activos. Cuatro ejecuciones correctas sin bajas pendientes; falta probar con archivos de prueba. Simulación SQL de lectura: dos cuentas con perfil accesible, ambas sin fecha y una pendiente de consentimiento. Usar cliente con [privacidad](../../src/lib/privacidad.ts) para las altas. [Recuperación](../../supabase/templates/recovery.html) por código de ocho dígitos (3600 s), plantilla verificada tras recargar. Pendiente prueba entre dispositivos. Antes del lanzamiento, reemplazar Site URL `http://localhost:3000` y revisar comodines de retorno de Auth.
4. **Salida:** una vez validados backend, términos, respaldo y teléfonos, revisar PR y CI. Generar candidatas firmadas por [EAS](../../eas.json). Usar `--environment` y canal coincidentes en cada actualización; una huella nativa distinta requiere otra compilación.

## Integraciones pendientes en desarrollo

- Alta e ingreso por código confirmados en desarrollo. Hostinger rechazaba la autenticación SMTP de las funciones (535) por caracteres en blanco en los extremos del secreto. Tras corregirlos, `mandar-codigo` y `gestion-cuenta` v3 activas en Frankfurt. Se comprobó la [desactivación y reactivación web](../roadmap/borrar-la-cuenta.md). `STADIA_MAPS_API_KEY` presente y `calcular-ruta` v3 activa con JWT. Falta probar una ruta desde una sesión iniciada y la visibilidad entre teléfonos.
- Google habilitado en Frankfurt con cliente web separado «MotoYa Desarrollo Frankfurt». Callback de Google: `https://dymrcirmlvkwwowwixls.supabase.co/auth/v1/callback`. Retorno exacto de Expo Go `exps://<host-del-túnel>/--/auth-callback`; reemplazarlo si cambia el túnel y retirarlo después de la prueba. Pendiente confirmar el regreso desde el teléfono.
- **17/12:** [Historias de desarrollo](../../infra/historias/README.md) activas en `admin.motosargentina.com/historias`, puerto interno 8061, con medios y credenciales separados. Respaldo de la configuración nginx anterior: `/etc/nginx/motoya-admin.bs6eFo1d`. Pendiente prueba entre celulares.
- El enlace predeterminado de la CLI sigue apuntando al proyecto real. Para desarrollo, usar siempre `--remote=dymrcirmlvkwwowwixls`. El [formulario de baja](../../sitio/gestion-cuenta.js) local usa Frankfurt.
