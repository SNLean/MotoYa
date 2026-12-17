---
area: Ingeniería
clase: Roadmap
tipo: roadmap
grupo: Seguridad técnica
estado: En curso
orden: 4
---
# Seguridad por fila (RLS) y Realtime

- **16/12, Frankfurt:** [Chats y perfiles](../decisiones/0051-chats-y-perfiles.md), pruebas de [reportes](../../supabase/pruebas/chats.sql), [adjuntos](../../supabase/pruebas/adjuntos_chat.sql), [avatares](../../supabase/pruebas/fotos_perfil.sql) y [cantidad de amigos](../../supabase/pruebas/cantidad_amigos.sql) aprobadas con reversión. Pendientes archivos reales entre teléfonos, revocación tras bloqueo y baja, y revisión legal previa a producción.

- Políticas de seguridad por fila (RLS) en cada tabla nueva, con pruebas de que una persona no lee los datos de otra. Hecho para `perfiles_publicos`, `solicitudes_amistad`, `amistades`, `publicaciones`, `me_gusta`, `comentarios`, `articulos`, el bucket `fotos-articulos`, `pedidos`, `chats`, `chat_miembros` y `mensajes` (pruebas en `supabase/pruebas/`); faltan las tablas que vienen ([decisión 0028](../decisiones/0028-datos-de-la-comunidad-en-supabase.md)).
- Permisos para los canales de Realtime de los chats.
- En la beta, revisar las pruebas de [Historias](../../supabase/pruebas/historias.sql), [notificaciones privadas](../../supabase/pruebas/notificaciones_muro.sql), [amistades en vivo](../../supabase/pruebas/amistades_en_vivo.sql), [lugares por cuenta](../../supabase/pruebas/lugares_privados.sql) y [avisos viales](../../supabase/pruebas/alertas_viales.sql). Complementar el aislamiento SQL con [pruebas de acceso entre teléfonos](../pruebas-beta.md), incluidos los medios servidos por la VPS.
- Revisar el Security Advisor de Supabase en cada entrega.

## Auditoría del 13/12/2026 — Frankfurt

La [migración 00800](../../supabase/migrations/20261213000800_permisos_internos.sql) trasladó `cuenta_activa` y `fotos_de_quien_vende` al esquema privado. La primera permitía consultar el estado de otra persona sin necesitarlo para la app; la segunda solo valida rutas en restricciones de la base. Ambas devolvieron HTTP 404 por REST tras el cambio. Se activó RLS también en campañas y avisos legales, que ya tenían permisos directos revocados.

**Asesor de seguridad: 21 → 20 advertencias, sin errores reportados.** Revisión de las funciones con privilegios del propietario según su finalidad. Se mantienen las siguientes excepciones en desarrollo:

| Cantidad | Funciones o extensión | Motivo y control |
|---|---|---|
| 1 | `preparar_registro` | Única RPC pública para anónimos. Antes del alta valida edad y versión; limita por IP y devuelve un comprobante temporal. Falta confirmar la sustitución de la cabecera de IP en el gateway. |
| 3 | `estado_de_cuenta`, `mi_sesion_esta_verificada`, `verificar_codigo_de_ingreso` | Consultan el estado propio o la sesión del token antes de habilitar los datos. Las pruebas cubren reuso, vencimiento e intentos. |
| 2 | `mi_privacidad`, `completar_privacidad` | Tras el código, leen pendientes o registran constancias propias sin dar acceso directo a las tablas privadas. |
| 3 | `abrir_chat_directo`, `crear_grupo`, `miembros_desactivados` | Controlan sesión, pertenencia y destinatarios. Mantienen el historial sin permitir mensajes directos a cuentas inactivas. |
| 2 | `gastar_pedido_de_ruta`, `leer_notificaciones` | Modifican el cupo propio o los avisos visibles del destinatario, sin conceder edición general. |
| 8 | `historias_listar`, `historias_permitida`, `historias_borrar`, `historias_ver`, `historias_reaccionar`, `historias_actividad`, `historias_ocultos`, `historias_ocultar` | Las tablas internas no se exponen. Se comprueban autoría, amistades, vigencia, exclusiones y bloqueos según la operación. |
| 1 | `pg_net` | Extensión administrada no reubicable instalada en `public`. Se usa para la purga con archivos. Los roles de API tienen permisos SQL amplios sobre `net`; REST rechazó `net` y `privado` con 406. Mantenerlos fuera de los esquemas expuestos y revisar permisos con Supabase antes de producción. No desinstalar con trabajos activos. |

La [prueba de permisos](../../supabase/pruebas/permisos.sql) controla RLS, privilegios efectivos de tabla y columna, firmas públicas, ruta de búsqueda y buckets privados. Pasaron 17 archivos SQL y [avisos legales](../../infra/avisos-legales/prueba.sql) con rollback, y cuatro pruebas del [servidor de Historias](../../infra/historias/pruebas.mjs). Al cierre, cero usuarios y archivos en desarrollo. Referencias: [funciones de base](https://supabase.com/docs/guides/database/functions) y [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security).

**Antes de publicar:** probar con dos teléfonos la entrega de Realtime, cachés, fotos, URLs firmadas hasta su vencimiento y archivos en la VPS aislada. Repetir la revisión en producción tras reconciliar migraciones y verificar restauración. No ejecutar allí los datos de prueba.

Parte del [camino hacia la certificación ISO](../roadmap.md#camino-hacia-la-certificación-iso).
