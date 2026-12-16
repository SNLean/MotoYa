# Registro de cambios

Cada entrega suma una entrada arriba de todo: fecha, qué cambió y, si corresponde, qué documentos o decisiones se actualizaron.

## 2026-12-16 — Marketplace

Rediseño de [Marketplace](market-y-fotos.md) con portadas cuadradas, filtros por texto, ubicación y estado, orden por precio o fecha, publicaciones propias y favoritos locales por cuenta. Aprobación visual del titular. Verificados lint, tipos, 14 pruebas de Market y paquetes de desarrollo iOS y Android.

## 2026-12-11 — Plan de funciones de comunidad, mapa y viajes

Se implementaron los [Guardados privados](muro.md#guardados-privados): se pueden guardar o quitar publicaciones, consultar la lista ordenada por guardado reciente desde Configuración y compartir publicaciones por mensaje privado a una persona o grupo. En chats, el enlace abre la publicación correspondiente. La pestaña Parejas queda deshabilitada por ahora.

La lista de Guardados usa persistencia local en modo de prueba y Supabase cuando está configurado; la migración necesaria todavía está pendiente de despliegue. Ver [muro](muro.md#guardados-privados) y [arquitectura](arquitectura.md#navegación).

Se agregó al [índice](README.md) el [plan de cinco entregas](plan-funciones-comunidad.md). Las cuatro etapas posteriores a Guardados siguen como propuestas.

## 2026-12-11 — Tipografía y cambios del muro

- **Tipografía:** títulos y precios en Archivo de ancho normal; el logotipo conserva su corte ancho. [Guía visual](identidad-visual.md) y [PR #64](https://github.com/SNLean/MotoYa/pull/64).
- **Muro:** fotos con texto, hashtags, actualización por gesto, doble toque para dar «Me gusta», corazón rojo con latido y panel inferior para eliminar, bloquear o reportar. La [guía del muro](muro.md) reúne el comportamiento, las pruebas, los enlaces al código y el estado de cada migración.


## 2026-12-11 — Política de privacidad al día con Supabase y el código por mail

La política y los términos dicen lo que la app hace ahora, antes de usar «MotoYa Producción». Siguen en la versión 1: todavía no tiene fecha de vigencia, así que se corrige sin subirla ([landing.md](landing.md#páginas-legales)).

- **Política** (`sitio-fuente/paginas/privacidad.html`, armada en `sitio/privacidad/`): qué se guarda para cuidar la cuenta y el servicio (la huella del código por mail, qué sesión lo puso y cuántas rutas por hora, sin lugares); para qué (entrar con contraseña y código; tope de rutas); quién ve los mensajes (solo quienes están en el chat) y las amistades; Supabase guarda también publicaciones, Market con fotos, amistades, pedidos y chats; Hostinger manda los mails de la app, incluido el código; cuánto se guarda el código (hasta usarlo o 10 minutos), la verificación de la sesión y las rutas (un día), y qué queda al borrar la cuenta (un pedido que llevaste, sin tu nombre; un grupo que creaste, sin tus mensajes); cómo se cuida (el código y los controles de la base, fotos con enlaces que vencen).
- **Términos** (`sitio-fuente/paginas/terminos.html`, armados en `sitio/terminos/`): cuidar también el acceso al mail, porque ahí llega el código.
- **Docs:** [landing.md](landing.md) y la nota [política de privacidad](roadmap/politica-de-privacidad-y-consentimiento.md).

## 2026-12-11 — Código por mail al ingresar

Paso 8 de la [decisión 0028](decisiones/0028-datos-de-la-comunidad-en-supabase.md), armado según la nueva [decisión 0029](decisiones/0029-codigo-por-mail-con-la-base-como-guardia.md): cada sesión nueva confirma el ingreso con un código de 6 cifras que llega por mail y vence a los 10 minutos, y la base no deja ver ni escribir nada hasta ponerlo.

- **Base:** `supabase/schemas/codigo_de_ingreso.sql`: en el esquema `privado`, las tablas `codigos_de_ingreso` (solo el hash, vencimiento e intentos), `envios_de_codigo` (tope de 5 por hora) y `sesiones_verificadas` (cuelga de `auth.sessions`: se borra al cerrar la sesión); funciones `privado.sesion_verificada` y `privado.exigir_sesion_verificada`, `public.mi_sesion_esta_verificada`, `public.nuevo_codigo_de_ingreso` (solo la clave secreta) y `public.verificar_codigo_de_ingreso` (5 intentos; responde `ok`, `incorrecto`, `vencido`, `sin-intentos` o `sin-codigo`). Política restrictiva «Solo con el código del mail» en las 12 tablas y en las fotos del Market. `abrir_chat_directo`, `crear_grupo` (`chats.sql`) y `gastar_pedido_de_ruta` (`limite_de_rutas.sql`) cortan sin el código. Migración `supabase/migrations/20261211000700_codigo_de_ingreso.sql`, aplicada en «MotoYa» de prueba con la CLI; las 8 pruebas de `supabase/pruebas/` dieron «todo bien». Security Advisor: suma `verificar_codigo_de_ingreso` como `security definer` llamable con sesión, aceptado. «MotoYa Producción», sin aplicar. Prueba nueva `supabase/pruebas/codigo_de_ingreso.sql`; las demás pruebas crean sesiones ya verificadas (`auth.sessions`, `privado.sesiones_verificadas` y `session_id` en el token).
- **Función nueva `mandar-codigo`:** pide el código a la base con la clave secreta y lo manda por el SMTP de Hostinger (`smtp.hostinger.com`, 465) desde `no-reply@motosargentina.com`, con `npm:nodemailer@6.10.1`. Secreto `SMTP_CONTRASENA`. Publicada en «MotoYa» de prueba (y `calcular-ruta` de nuevo, por el corte en `gastar_pedido_de_ruta`); el dueño cargó el SMTP de Auth y el secreto. En los registros, solo el tipo de error. `mail.ts` (puro) arma el mail, sin enlaces y con la casilla de privacidad, y lee el `session_id` del token.
- **App:** `src/lib/codigo-de-ingreso.ts` y la pantalla `src/app/verificar-codigo.tsx` (*Poné el código del mail*: lo manda al abrirse, *Entrar*, *Mandar otro código*, *Salir*). `src/lib/sesion.ts`: estado nuevo `verificar-codigo`, que `procesar()` pregunta antes del perfil, y `seguirDespuesDelCodigo()`. `src/app/_layout.tsx`: su `Stack.Protected` y el `redirectTo`. Modo de prueba sin cambios.
- **Pruebas:** `src/lib/__tests__/codigo-de-ingreso.test.ts` y `supabase/functions/mandar-codigo/__tests__/mail.test.ts`.
- **Docs:** decisión 0029 y su índice; [arquitectura.md](arquitectura.md) (carpetas, diagrama y tabla de estados), [cuentas-y-login.md](cuentas-y-login.md) (piezas, esquema, migración, qué pasa al entrar, pendientes), [modelo-de-datos.md](modelo-de-datos.md), [desarrollo.md](desarrollo.md) (el secreto), notas [código por mail](roadmap/codigo-por-mail-al-ingresar.md) (pasa a En curso), [etapa 1](roadmap/etapa-1-supabase.md) y [política de privacidad](roadmap/politica-de-privacidad-y-consentimiento.md) (contar el código en la versión nueva), [roadmap.md](roadmap.md) y `CLAUDE.md`.

## 2026-12-11 — Límite de rutas por persona

Paso 9 de la [decisión 0028](decisiones/0028-datos-de-la-comunidad-en-supabase.md): la función `calcular-ruta` ya no deja gastar créditos de Stadia sin tope.

- **Base:** `supabase/schemas/limite_de_rutas.sql`: tabla `pedidos_de_ruta` (persona, hora, cantidad; sin coordenadas, sin permisos para la API) y función `gastar_pedido_de_ruta()` (`security definer`), que suma un pedido a la hora de quien llama, borra las filas de más de un día y devuelve si sigue dentro de 30 por hora. Migración `supabase/migrations/20261211000600_limite_de_rutas.sql`, aplicada en «MotoYa» de prueba con la CLI; prueba `supabase/pruebas/limite_de_rutas.sql` en verde (anon no la llama, el pedido 31 queda afuera, nadie lee ni borra la tabla, el tope de una persona no toca a otra), sin dejar datos. Security Advisor: marca la función como `security definer` llamable con sesión, aceptado. «MotoYa Producción», sin aplicar.
- **Función `calcular-ruta`:** después de revisar el pedido, lo cuenta con `gastar_pedido_de_ruta` y la sesión de quien pide; si se pasa, contesta 429 `tope`; si no puede contar, 503 `tope-no-disponible` sin pedir la ruta. En el registro anota solo el código del error. Publicada de nuevo en «MotoYa» de prueba con la CLI.
- **App:** `src/lib/ruta.ts` suma el motivo `tope`, con su mensaje.
- **Pruebas:** `src/lib/__tests__/ruta.test.ts` suma el código `tope`.
- **Docs:** [modelo-de-datos.md](modelo-de-datos.md), [cuentas-y-login.md](cuentas-y-login.md) (esquema y migración), [mapa-y-ubicacion.md](mapa-y-ubicacion.md), notas [proveedores del mapa](roadmap/proveedores-del-mapa.md) y [etapa 1](roadmap/etapa-1-supabase.md), y `CLAUDE.md`.

## 2026-12-11 — Chats en Supabase, con los mensajes en vivo

Paso 7 de la [decisión 0028](decisiones/0028-datos-de-la-comunidad-en-supabase.md): con Supabase, los chats y sus mensajes salen de la base y los mensajes nuevos llegan en vivo. Con este paso termina la transición: con Supabase la semilla ya no se usa.

- **Base:** `supabase/schemas/chats.sql`: tablas `chats` (uno directo por par de personas), `chat_miembros` y `mensajes`. RLS: un chat, sus integrantes y sus mensajes los ven solo quienes están en él (función `privado.estoy_en_el_chat`, en un esquema que la API no expone); cada persona escribe en nombre propio y en sus chats; nadie edita ni borra. Los chats se crean solo con `abrir_chat_directo` (devuelve el existente; no con una misma) y `crear_grupo` (solo con amigas o amigos). `mensajes` va en la publicación `supabase_realtime`: los cambios en vivo respetan la RLS. Migración `supabase/migrations/20261211000500_chats.sql`, aplicada en «MotoYa» de prueba con la CLI; prueba de RLS `supabase/pruebas/chats.sql` en verde, sin dejar datos. Security Advisor: marca `abrir_chat_directo` y `crear_grupo` como `security definer` que se pueden llamar con sesión, aceptado porque son las RPC que crean chats y validan a quien llama (anotado en [modelo-de-datos.md](modelo-de-datos.md)). «MotoYa Producción», sin aplicar.
- **App:** `src/lib/datos/chats.ts` (`filaAChat` y `sumarMensaje`, puras; carga con los últimos 200 mensajes de cada chat; `escucharMensajes` por Realtime). `useCargaDeLaComunidad` también escucha los mensajes nuevos mientras la app está abierta. En el store, `abrirChatDirecto`, `enviarMensaje` y `crearGrupo` pasan a ser `async`; acciones nuevas `recibirChats` y `recibirMensaje` (sin repetir; si el chat no estaba, recarga). `semillaDeLaCuenta` y `estadoParaGuardar`: con Supabase la cuenta arranca sin nada de la semilla y en el teléfono queda solo la cuenta propia; `recibirUsuarios` ya no mezcla a las personas de prueba y `src/data/semilla.ts` deja de exportar `usuariosDePrueba`. Viajes, el perfil de otra persona, el artículo y el grupo nuevo esperan las acciones y avisan los errores. Modo de prueba sin cambios.
- **Pruebas:** `src/lib/datos/__tests__/chats.test.ts`; las de chats del store pasan a esperar las acciones, y suman `recibirMensaje` y `recibirChats`.
- **Documentación:** [modelo-de-datos.md](modelo-de-datos.md), [arquitectura.md](arquitectura.md#estado-de-la-app), [cuentas-y-login.md](cuentas-y-login.md#cambios-a-la-tabla-perfiles), las notas [Etapa 1](roadmap/etapa-1-supabase.md), [Seguridad por fila (RLS)](roadmap/seguridad-por-fila-rls.md) y [Política de privacidad](roadmap/politica-de-privacidad-y-consentimiento.md), y el párrafo de estado de `CLAUDE.md`.

## 2026-12-11 — Pedidos en Supabase, con las reglas en la base

Paso 6 de la [decisión 0028](decisiones/0028-datos-de-la-comunidad-en-supabase.md): con Supabase, los pedidos de viaje y de envío salen de la base, que valida las mismas reglas que el store.

- **Base:** `supabase/schemas/pedidos.sql`: tabla `pedidos` (las mismas validaciones que el formulario; un paquete dice qué se envía; aceptado o terminado tiene conductor), RLS (los que buscan los ve cualquier persona con sesión; el resto, solo quien pidió y quien lleva; se crea en nombre propio y buscando) y el disparador `reglas_de_pedido` (solo quien pidió cancela, mientras busca; acepta quien tiene moto y no es el propio; solo quien lleva termina; nada más del pedido cambia). Migración `supabase/migrations/20261211000400_pedidos.sql`, aplicada en «MotoYa» de prueba con la CLI; prueba de RLS `supabase/pruebas/pedidos.sql` en verde, sin dejar datos; Security Advisor sin avisos nuevos. «MotoYa Producción», sin aplicar.
- **App:** `src/lib/datos/pedidos.ts` (`filaAPedido`, pura; `cambiarEstado` avisa «Ese pedido ya cambió» si otra persona se adelantó). `cargarComunidad` trae los pedidos. En el store, `crearPedido`, `cancelarPedido`, `aceptarPedido` y `terminarPedido` pasan a ser `async` y con Supabase escriben primero en la base; acción nueva `recibirPedidos`; con Supabase los pedidos no salen de la semilla ni se guardan en el teléfono. La pestaña Viajes espera las acciones (el botón de pedir muestra que está cargando) y avisa los errores. Modo de prueba sin cambios.
- **Pendiente:** guardar el origen y el destino elegidos en el mapa (con su propia RLS); hoy el pedido guarda solo el texto que escribe quien pide.
- **Pruebas:** `src/lib/datos/__tests__/pedidos.test.ts`; las de pedidos del store pasan a esperar las acciones.
- **Documentación:** [modelo-de-datos.md](modelo-de-datos.md), [arquitectura.md](arquitectura.md#estado-de-la-app), [cuentas-y-login.md](cuentas-y-login.md#cambios-a-la-tabla-perfiles) y las notas [Etapa 1](roadmap/etapa-1-supabase.md), [Seguridad por fila (RLS)](roadmap/seguridad-por-fila-rls.md) y [Política de privacidad](roadmap/politica-de-privacidad-y-consentimiento.md).

## 2026-12-11 — Market y sus fotos en Supabase

Paso 5 de la [decisión 0028](decisiones/0028-datos-de-la-comunidad-en-supabase.md): con Supabase, el Market sale de la base y las fotos van a Storage.

- **Base:** `supabase/schemas/market.sql`: tabla `articulos` (las mismas reglas que el formulario; fotos de 1 a 10, todas en la carpeta de quien vende, comprobado por `fotos_de_quien_vende`), RLS (con sesión se ven los artículos; cada persona publica, edita, marca vendido y borra solo los suyos; un vendido de hace más de 10 minutos solo lo ve quien lo vende) y el disparador `reglas_de_articulo` (un vendido no se edita; la hora de la venta la pone la base). Bucket privado `fotos-articulos` (solo JPEG, hasta 2 MB) con políticas: leer con sesión, subir y borrar solo en la carpeta propia. Migración `supabase/migrations/20261211000300_market.sql`, aplicada en «MotoYa» de prueba con la CLI; prueba de RLS `supabase/pruebas/market.sql` en verde, sin dejar datos; Security Advisor sin avisos nuevos. «MotoYa Producción», sin aplicar.
- **App:** `src/lib/datos/market.ts` (artículos, subir y borrar fotos, direcciones firmadas de 12 horas). `src/lib/fotos.ts` suma la referencia `motoya-servidor:`. `src/lib/fotos-del-telefono.ts`: con Supabase, `guardarFotos` (ahora recibe la cuenta) sube las fotos ya recodificadas y sin EXIF, `uriDeFoto` usa la dirección firmada y `borrarFotos` borra también las subidas. `cargarComunidad` trae el Market. En el store, `publicarArticulo`, `editarArticulo`, `marcarVendido`, `desmarcarVendido` y `borrarArticulo` pasan a ser `async` y con Supabase escriben primero en la base; acción nueva `recibirArticulos`; con Supabase los artículos no salen de la semilla ni se guardan en el teléfono. `vender.tsx` y `articulo/[id].tsx` esperan las acciones y muestran sus errores; `use-limpieza-de-vendidos.ts` borra solo los vendidos propios (y, con Supabase, de la base). `cerrarSesion` olvida las direcciones firmadas. Modo de prueba sin cambios.
- **Pruebas:** `src/lib/datos/__tests__/market.test.ts`; las del Market del store pasan a esperar las acciones.
- **Documentación:** [market-y-fotos.md](market-y-fotos.md), [modelo-de-datos.md](modelo-de-datos.md), [arquitectura.md](arquitectura.md#estado-de-la-app), [cuentas-y-login.md](cuentas-y-login.md#cambios-a-la-tabla-perfiles), [decisión 0025](decisiones/0025-fotos-de-articulos-en-el-telefono.md) (consecuencia cumplida) y las notas [Etapa 1](roadmap/etapa-1-supabase.md), [Etapa 2 — Fotos](roadmap/etapa-2-fotos.md), [Seguridad por fila (RLS)](roadmap/seguridad-por-fila-rls.md) y [Política de privacidad](roadmap/politica-de-privacidad-y-consentimiento.md) (la línea de Supabase de la política queda para corregir al final de la migración).

## 2026-12-11 — Publicaciones, «me gusta» y comentarios en Supabase

Paso 4 de la [decisión 0028](decisiones/0028-datos-de-la-comunidad-en-supabase.md): con Supabase, el inicio sale de la base.

- **Base:** `supabase/schemas/publicaciones.sql`, con las tablas `publicaciones` (texto de 1 a 1000 caracteres, o un repost sin texto), `me_gusta` (uno por persona y publicación) y `comentarios` (1 a 1000). RLS: con sesión se ve todo; cada persona escribe solo en nombre propio y saca solo sus «me gusta»; nadie edita ni borra publicaciones ni comentarios. El disparador `repost_a_la_original` (security invoker, sin permiso de ejecución para nadie) rechaza un repost de un repost. Migración `supabase/migrations/20261211000200_publicaciones.sql`, aplicada en «MotoYa» de prueba con la CLI; prueba de RLS `supabase/pruebas/publicaciones.sql` en verde, sin dejar datos; Security Advisor sin avisos nuevos. «MotoYa Producción», sin aplicar.
- **App:** `src/lib/datos/publicaciones.ts` (las últimas 200, con sus «me gusta» y comentarios; `filaAPublicacion`, pura). `cargarComunidad` trae también las publicaciones. En el store, `publicar`, `alternarMeGusta`, `comentar` y `compartir` pasan a ser `async` y con Supabase escriben primero en la base; acción nueva `recibirPublicaciones`; con Supabase las publicaciones no salen de la semilla ni se guardan en el teléfono. El campo de publicar del inicio no se vacía hasta que la publicación se guardó (y muestra que está cargando); `MessageBar` devuelve el texto a la barra si el envío falla y acepta hasta 1000 caracteres; `PostCard` avisa los errores. Modo de prueba sin cambios.
- **Pruebas:** `src/lib/datos/__tests__/publicaciones.test.ts` y pruebas del store.
- **Documentación:** [modelo-de-datos.md](modelo-de-datos.md), [arquitectura.md](arquitectura.md#estado-de-la-app), [cuentas-y-login.md](cuentas-y-login.md#cambios-a-la-tabla-perfiles) y las notas [Etapa 1 — Supabase](roadmap/etapa-1-supabase.md) y [Seguridad por fila (RLS)](roadmap/seguridad-por-fila-rls.md).

## 2026-12-11 — Amistades y solicitudes de amistad en Supabase

Paso 3 de la [decisión 0028](decisiones/0028-datos-de-la-comunidad-en-supabase.md): con Supabase, mandar, aceptar, rechazar o cancelar una solicitud y terminar una amistad pasan por la base.

- **Base:** `supabase/schemas/amistades.sql`, con las tablas `solicitudes_amistad` (una sola entre dos personas) y `amistades` (cada par una vez), RLS (cada persona ve solo las suyas; la amistad solo nace de una solicitud recibida; no hay solicitud entre quienes ya son amigos) y la función `aceptar_solicitud` (security invoker: crea la amistad y borra la solicitud juntas). Migración `supabase/migrations/20261211000100_amistades.sql`, aplicada en «MotoYa» de prueba con la CLI; prueba de RLS `supabase/pruebas/amistades.sql` en verde (y la de perfiles públicos de nuevo), sin dejar datos; Security Advisor sin avisos nuevos. «MotoYa Producción», sin aplicar.
- **App:** `src/lib/datos/amistades.ts` (carga, mandar, aceptar, borrar y terminar; `amigosDe` y `filaASolicitud`, puras). `cargarComunidad` trae también las amistades. En el store, `enviarSolicitud`, `aceptarSolicitud`, `eliminarSolicitud` y `eliminarAmigo` pasan a ser `async` y con Supabase escriben primero en la base; acción nueva `recibirAmistades`; `semillaDeLaCuenta` hace que, con Supabase, una cuenta nueva arranque sin amigos ni solicitudes de prueba. Modo de prueba sin cambios.
- **Errores en pantalla:** `ErrorDatos` y `mensajeDeError` (`src/lib/datos/error.ts`: solo se muestran nuestros mensajes, nunca el texto de un error cualquiera), `src/lib/avisos.ts` (`conAviso`, `avisarError`) y el componente `src/components/aviso-de-error.tsx`, montado en `src/app/(app)/_layout.tsx`. Lo usan `chats.tsx` (Amigos) y `usuario/[id].tsx`.
- **Pruebas:** `src/lib/datos/__tests__/amistades.test.ts` y dos pruebas nuevas del store.
- **Documentación:** [modelo-de-datos.md](modelo-de-datos.md), [arquitectura.md](arquitectura.md#estado-de-la-app), [cuentas-y-login.md](cuentas-y-login.md#cambios-a-la-tabla-perfiles) y las notas [Etapa 1 — Supabase](roadmap/etapa-1-supabase.md) y [Seguridad por fila (RLS)](roadmap/seguridad-por-fila-rls.md).

## 2026-12-11 — Perfiles públicos en Supabase

Paso 2 de la [decisión 0028](decisiones/0028-datos-de-la-comunidad-en-supabase.md): con Supabase, las personas de la comunidad salen de la base, sin DNI, teléfono, mail ni patente.

- **Base:** tabla nueva `perfiles_publicos` (`supabase/schemas/perfiles_publicos.sql`): solo nombre, ciudad, bio y moto sin patente; RLS, sin permisos para `anon` y solo lectura para `authenticated`. La llena el disparador `copiar_perfil_publico` de `perfiles` (security definer, `search_path` vacío, sin permiso de ejecución para nadie). Migración `supabase/migrations/20261211000000_perfiles_publicos.sql`, que además copia los perfiles existentes. Aplicada en «MotoYa» de prueba con la CLI (`npx supabase db query --remote=<ref> -f …`): la prueba de RLS dio «todo bien» sin dejar datos y el Security Advisor no marca nada de estas tablas. «MotoYa Producción», sin aplicar. Comentario de `supabase/schemas/perfiles.sql` al día.
- **Prueba de RLS:** `supabase/pruebas/perfiles_publicos.sql`, carpeta nueva para correr a mano en el SQL Editor del proyecto de prueba (termina en `rollback`).
- **App:** `src/lib/datos/perfiles-publicos.ts` (`cargarPerfilesPublicos`, columnas por nombre, hasta 1000; `filaAPerfilPublico`), `src/lib/datos/comunidad.ts` (`cargarComunidad`), `src/hooks/use-carga-de-la-comunidad.ts` (al entrar y al volver al frente), montado en `src/app/(app)/_layout.tsx`. En el store, la acción `recibirUsuarios` y `estadoParaGuardar` (`partialize`): con Supabase, los perfiles de otras personas no se guardan en el teléfono. `src/data/semilla.ts` exporta `usuariosDePrueba()`. Modo de prueba sin cambios.
- **Pruebas:** `src/lib/datos/__tests__/perfiles-publicos.test.ts` (traducción de filas; ni la tabla ni la consulta tienen datos privados) y tres pruebas nuevas del store.
- **Documentación:** [modelo-de-datos.md](modelo-de-datos.md), [arquitectura.md](arquitectura.md#estado-de-la-app), [desarrollo.md](desarrollo.md#pruebas) (pruebas de RLS y `src/lib/datos`), [cuentas-y-login.md](cuentas-y-login.md#cambios-a-la-tabla-perfiles) (archivo y migración), las notas [Etapa 1 — Supabase](roadmap/etapa-1-supabase.md) y [Seguridad por fila (RLS)](roadmap/seguridad-por-fila-rls.md) (pasa a «En curso») y [roadmap.md](roadmap.md). `CLAUDE.md`: los perfiles públicos, cómo pasan los temas a Supabase y la carpeta de pruebas `src/lib/datos`.

## 2026-12-10 — Decisión: datos de la comunidad en Supabase, con el store como caché

Primer paso para llevar feed, amistades, Market, pedidos y chats de la semilla local a Supabase. Solo documentación; el código llega en un PR por tema.

- **Decisión nueva:** [0028](decisiones/0028-datos-de-la-comunidad-en-supabase.md), aceptada por el dueño: el store de Zustand queda como caché, se carga al entrar y sus acciones escriben primero en Supabase (pasan a ser `async`); la base valida las reglas; con Supabase no se guardan en el teléfono los datos de otras personas; el modo de prueba sigue igual; las pruebas de RLS son scripts para el SQL Editor (`supabase/pruebas/`) porque no hay Docker.
- **Documentación:** [decisión 0002](decisiones/0002-estado-local-con-zustand.md) (reemplazada en parte, con Supabase), [arquitectura.md](arquitectura.md#estado-de-la-app), índice de [decisiones](decisiones/README.md) y la nota [Etapa 1 — Supabase](roadmap/etapa-1-supabase.md).

## 2026-12-10 — Verificación en dos pasos activa en Supabase

El dueño configuró la verificación en dos pasos de su cuenta de Supabase con Authy (Account → Security). La página Team de la organización «MotoYa» la muestra activa.

- **Documentación:** [Claves de Supabase y verificación en dos pasos](roadmap/claves-y-mfa.md) pasa a `Hecho` (todos sus puntos cumplidos) y queda tildada en [roadmap.md](roadmap.md).

## 2026-12-10 — Supabase: una sola cuenta, y el MFA de Supabase sin activar

- **Ninguna cuenta compartida:** la organización «MotoYa» tiene un solo miembro, el dueño (Owner), según el dueño y la página Team del panel.
- **Corrección:** la misma página muestra la verificación en dos pasos **sin activar** en esa cuenta de Supabase. [Claves de Supabase y verificación en dos pasos](roadmap/claves-y-mfa.md) deja de darla por hecha en Supabase hasta que se active y se compruebe.

## 2026-12-10 — Claves viejas de Supabase deshabilitadas en producción

A pedido del dueño, después de confirmar en la app que la ruta sigue andando en el proyecto de prueba, se deshabilitaron las claves `anon` y `service_role` de «MotoYa Producción» (Settings → API Keys → Legacy), que ya tenía su clave publicable y su clave secreta nuevas.

- **Documentación:** [Claves de Supabase y verificación en dos pasos](roadmap/claves-y-mfa.md), con los dos proyectos hechos.

## 2026-12-10 — Claves viejas de Supabase deshabilitadas en el proyecto de prueba

A pedido del dueño, en «MotoYa» de prueba (Settings → API Keys → Legacy) se deshabilitaron las claves `anon` y `service_role`. Antes se comprobó que la app (`src/lib/supabase.ts`), la web de prueba de la VPS y la función `calcular-ruta` no las usan; después, que la función sigue contestando. El dueño probó «Ir hacia» en la app (Expo Go, cuenta de prueba) y la ruta se calcula bien. «MotoYa Producción» queda como siguiente paso.

- **Documentación:** [Claves de Supabase y verificación en dos pasos](roadmap/claves-y-mfa.md), con lo hecho, cómo volver atrás y lo que falta.

## 2026-12-10 — Conector de Supabase para Claude revocado

- **Revocado** el acceso del conector de Supabase: en claude.ai ya no hay conector de Supabase, la configuración de Claude Code no tiene MCP de Supabase y, en el panel de Supabase (organización «MotoYa» → Organization Settings → OAuth Apps → Authorized apps), se quitó la app «Claude», que tenía acceso a nivel organización (proyecto de prueba y «MotoYa Producción»). La lista quedó vacía.
- **Regla si se vuelve a necesitar:** conector personalizado con `https://mcp.supabase.com/mcp?project_ref=<ref del proyecto de prueba>&read_only=true`, nunca con acceso a «MotoYa Producción».
- **Documentos:** [Claves de Supabase y verificación en dos pasos](roadmap/claves-y-mfa.md) marca el punto del conector como hecho; [desarrollo.md](desarrollo.md#agentes-de-ia) pasa el párrafo del conector a pasado; [mapa-y-ubicacion.md](mapa-y-ubicacion.md) ya no dice que Claude publica la función con el conector.

## 2026-12-10 — DPA de Supabase: incluido en los términos

- **Roadmap:** [DPA de Supabase](roadmap/dpa-de-supabase.md) pasa a `Hecho`: el DPA está incorporado a los Términos de Servicio de Supabase, no hay nada que firmar; la nota anota la fecha, dónde se verificó y que los informes SOC2 e ISO 27001 requieren el plan Team.
- **Índice:** [roadmap.md](roadmap.md) marca el ítem como hecho.
- **Transferencia internacional:** [Región de Supabase y transferencia internacional](roadmap/region-de-supabase.md) anota que el TIA del Trust Center de Supabase sirve para el análisis del mecanismo.

## 2026-12-10 — Roadmap: verificación en dos pasos

- **Cuentas de administración:** el dueño confirmó que todas sus cuentas personales tienen la verificación en dos pasos activa. Marcado en [Claves de Supabase y verificación en dos pasos](roadmap/claves-y-mfa.md), [Landing publicada](roadmap/landing-publicada.md) y [Dominio y correo protegidos](roadmap/dominio-y-correo-protegidos.md).
- **Usuarios de la app:** nota nueva [Código por mail para ingresar a la app](roadmap/codigo-por-mail-al-ingresar.md), con la decisión del dueño (código por mail que vence a los 10 minutos), cómo armarlo y lo que no cubre; sumada a [roadmap.md](roadmap.md).

## 2026-12-10 — Roadmap: Supabase sigue en el plan gratis por ahora

El dueño decidió empezar por todo lo de Supabase sin pasar al plan Pro por el momento.

- **Documentación:** [Plan Pro, entornos separados y backups](roadmap/plan-pro-entornos-y-backups.md) anota la decisión y lo que deja abierto: backups (control 8.13, copias a mano con `npx supabase db dump` mientras tanto), la pausa por inactividad y los límites más bajos.

## 2026-12-10 — Roadmap: los datos legales del responsable, al final

El dueño pidió dejar los nombres y datos legales para lo último del camino a producción.

- **Documentación:** [roadmap.md](roadmap.md#camino-hacia-la-certificación-iso) lo anota en «Ley y tiendas»; [Política de privacidad y consentimiento](roadmap/politica-de-privacidad-y-consentimiento.md) y [Términos y condiciones](roadmap/terminos-y-condiciones.md) marcan completar `[NOMBRE O RAZÓN SOCIAL]`, `[CUIT]`, `[DOMICILIO]`, `[NÚMERO DE INSCRIPCIÓN]` y `[FECHA DE VIGENCIA]` como lo último; [Inscribir la base de datos](roadmap/inscribir-la-base-de-datos.md) va junto con eso, porque pide los mismos datos.

## 2026-12-10 — Landing: la marca MotoYa más clara para los buscadores

El dueño preguntó cómo va la indexación y cómo aparecer primero al buscar «MotoYa». En Search Console, la inspección de URLs dio las cuatro páginas como «La URL está en Google». Al buscar «MotoYa», el sitio salía tercero, detrás de otros negocios con el mismo nombre, y Google lo nombraba «motosargentina.com».

- **`sitio-fuente/paginas.json`** (portada):
  - `Organization`, `WebSite` y `MobileApplication` llevan `alternateName` «Moto Ya»;
  - la organización suma una descripción y `areaServed` Argentina;
  - la app tiene `@id` `https://motosargentina.com/#app`;
  - `actualizada` pasa a 2026-12-10.
- **`sitio/index.html` y `sitio/sitemap.xml`:** armados de nuevo con `npm run sitio:armar` (el `lastmod` de la portada pasa a 2026-12-10).
- **Documentación:** [landing.md](landing.md#buscadores), con los datos estructurados nuevos, lo que falta (`sameAs`, tiendas y precio, cuando existan) y el estado de la indexación en Google.

## 2026-12-10 — Migración del consentimiento aplicada en el proyecto de prueba

El dueño pidió aplicar `supabase/migrations/20261210000000_consentimiento_terminos.sql` en el proyecto de prueba («MotoYa», us-east-1), después de mergear el consentimiento en la app.

- **Supabase (solo prueba):** aplicada con la CLI (`npx supabase db query --remote=<ref> -f …`, con la sesión del dueño y confirmando el cambio), sin vincular el repositorio. Comprobado con consultas de solo lectura: las dos columnas nuevas, la restricción `terminos_completos`, la política de INSERT que exige el consentimiento y que `authenticated` puede editar los datos del perfil pero no `terminos_version` ni `terminos_aceptados_en`. No se leyeron datos personales. «MotoYa Producción» no se tocó.
- **Documentación:** [cuentas-y-login.md](cuentas-y-login.md#cambios-a-la-tabla-perfiles) (la tabla de migraciones marca la de prueba como aplicada, cómo aplicar una migración con la CLI y el aviso de que la CLI llama «production» a todos los proyectos; el pendiente queda solo para producción) y [Política de privacidad y consentimiento](roadmap/politica-de-privacidad-y-consentimiento.md).

## 2026-12-10 — Consentimiento a la política de privacidad y los términos en la app

Se pidió sumar a la app el consentimiento expreso que pide la Ley 25.326 (arts. 5 y 6), guardando la versión aceptada y la fecha ([decisión 0027](decisiones/0027-consentimiento-con-version-y-fecha.md), [cuentas-y-login.md](cuentas-y-login.md#consentimiento-a-la-política-y-los-términos)).

- **App:** casilla obligatoria y desmarcada «Acepto la política de privacidad y los términos y condiciones.» en *Revisá tus datos*, el último paso del registro (`src/app/(auth)/registro.tsx`, debajo de `AvisoPrivacidad`), y en *Completá tu perfil* (`src/app/completar-perfil.tsx`). Sin marcarla, el botón muestra el error y no crea nada. Debajo, *Leer la política de privacidad* y *Leer los términos y condiciones* abren las páginas con `expo-web-browser`.
- **Piezas nuevas:** `Casilla` (`src/components/ui/casilla.tsx`: cuadrado de 24 px, se llena de verde con el tilde, borde rojo con error, transiciones que respetan «reducir movimiento») y `AceptarTerminos` (`src/components/aceptar-terminos.tsx`).
- **Lógica:** `src/lib/terminos.ts` (nuevo) con `VERSION_TERMINOS = 1`, las direcciones de las páginas, `aceptarTerminos`, `leerAceptacion` y `validarAceptacion`.
- **Datos:** `MiPerfil.terminos` (tipo nuevo `AceptacionTerminos`, `src/types/models.ts`); `DatosRegistro` lo exige; `perfilPublicoDe` lo saca. `src/lib/cuenta.ts`: `crearPerfil` manda `terminos_version` y `terminos_aceptados_en`, `filaAPerfil` los lee y `datosDeRegistro` no acepta un `registro` sin una aceptación válida (lleva a *Completá tu perfil*). `src/lib/sesion.ts` no cambia: `completarPerfil` ya recibe los datos de `crearPerfil`.
- **Store:** versión `4` del estado guardado; `migrarEstado` ahora aplica los pasos en orden y el v3 → v4 deja `yo.terminos` en `null` (no se inventa una aceptación).
- **Supabase:** `supabase/schemas/perfiles.sql` suma las columnas (con `terminos_completos`: las dos van juntas), la política de INSERT las exige y el UPDATE pasa a ser solo de las columnas del perfil (nadie cambia desde la app su consentimiento, su id ni su fecha de alta). Migración nueva `supabase/migrations/20261210000000_consentimiento_terminos.sql` (carpeta nueva), **sin aplicar** en ningún proyecto: va a mano, primero en «MotoYa» y después en «MotoYa Producción».
- **Landing:** la política suma a «Qué datos usamos» la constancia del consentimiento (`sitio-fuente/paginas/privacidad.html`, armado en `sitio/privacidad/`). Sigue siendo la versión 1, que todavía no tiene fecha de vigencia.
- **Pruebas:** `src/lib/__tests__/terminos.test.ts` (nuevo: la versión es 1 y coincide con la de las dos páginas, aceptar, leer y validar); en `cuenta.test.ts`, un registro sin aceptación no vale; en `app-store.test.ts`, el registro guarda la aceptación, el perfil público no la tiene y la migración a la v4; `almacenamiento.test.ts` suma `terminos` al perfil de prueba.
- **Documentación:** [cuentas-y-login.md](cuentas-y-login.md) (sección del consentimiento, piezas, *Cambios a la tabla `perfiles`* con el estado de cada migración, pendientes), [modelo-de-datos.md](modelo-de-datos.md), [arquitectura.md](arquitectura.md) (versión 4 y `supabase/migrations/`), [identidad-visual.md](identidad-visual.md) (la casilla y su movimiento), [landing.md](landing.md) (la versión de las páginas), [decisión 0027](decisiones/0027-consentimiento-con-version-y-fecha.md) y su renglón en `decisiones/README.md`, las notas del roadmap [Política de privacidad y consentimiento](roadmap/politica-de-privacidad-y-consentimiento.md) y [Términos y condiciones](roadmap/terminos-y-condiciones.md) (siguen En curso). `CLAUDE.md`: el consentimiento, las migraciones y la versión 4 del store.

## 2026-12-10 — Política de privacidad y términos y condiciones en la landing

El dueño pidió armar `/terminos` y `/privacidad`, con los datos que todavía no están marcados para completar después ([páginas legales](landing.md#páginas-legales), [decisión 0026](decisiones/0026-paginas-legales-en-la-landing.md)).

- **Landing:** páginas nuevas `sitio-fuente/paginas/privacidad.html` y `terminos.html`, con sus entradas en `paginas.json` (`"noIndexar": true` mientras tengan datos sin completar). El pie de `plantilla.html` cambia «Privacidad» (que llevaba a `/#privacidad`) por «Política de privacidad» y «Términos y condiciones». Estilo `.legal` nuevo en `sitio/estilos.css`. Armado con `npm run sitio:armar`: `sitio/privacidad/`, `sitio/terminos/` y el pie nuevo en las demás páginas; el `sitemap.xml` no cambia.
- **Qué dicen:** la política cubre lo que pide el art. 6 de la Ley 25.326, los proveedores (Supabase en Frankfurt, el servidor de rutas o Stadia Maps, OpenFreeMap, el buscador del teléfono, Google y Hostinger), la transferencia, los plazos de los arts. 14 y 16, la leyenda de la AAIP, 18 años como edad mínima y que la web no usa cookies. Los términos cubren cuenta, conducta, contenido, Market, viajes y envíos (MotoYa no es una empresa de transporte ni de mensajería), mapa, responsabilidad, suspensión y ley aplicable. Contacto: `privacidad@motosargentina.com`.
- **Por completar:** `[NOMBRE O RAZÓN SOCIAL]`, `[CUIT]`, `[DOMICILIO]`, `[FECHA DE VIGENCIA]` y `[NÚMERO DE INSCRIPCIÓN]`, y crear la casilla en Hostinger.
- **Pruebas:** dos nuevas en `scripts/__tests__/armar-sitio.test.ts`: una página con datos entre corchetes no se puede indexar, y el pie de todas las páginas lleva a `/privacidad/` y `/terminos/`.
- **Documentación:** [landing.md](landing.md) (tabla de páginas, sección *Páginas legales*, lo que revisa la prueba, pendientes); [decisión 0026](decisiones/0026-paginas-legales-en-la-landing.md) y su renglón en `decisiones/README.md`; nota nueva del roadmap [Términos y condiciones](roadmap/terminos-y-condiciones.md) (En curso) en `roadmap.md`; [Política de privacidad y consentimiento](roadmap/politica-de-privacidad-y-consentimiento.md) pasa a En curso, con lo hecho y lo que falta; [Landing publicada](roadmap/landing-publicada.md) actualizada. `CLAUDE.md`: las páginas legales en la sección de la landing.

## 2026-12-09 — Primer APK de Android, armado en la PC

El dueño pidió un APK para probar la app en Android. Se armó en la PC, sin Android Studio ni EAS, apuntando al proyecto de Supabase de prueba.

- **Documentación:** subsección nueva [Armar un APK para probar](desarrollo.md#armar-un-apk-para-probar) en `desarrollo.md`. Cubre las herramientas (JDK 17 con winget, las *command-line tools* del SDK, los paquetes que pide React Native y CMake 4.1.2), el arreglo de las rutas largas (`cmake.dir` en `android/local.properties`, compilar en una carpeta corta), los pasos (`expo prebuild`, `gradlew assembleRelease`), los datos que lleva el APK y el error de la caché de Metro compartida, que `metro.config.js` ya evita. Se sacó el consejo de `LongPathsEnabled` de la sección del emulador: no alcanza.
- No cambia código, dependencias ni `app.json`. `android/` sigue fuera del repositorio.
- **iOS:** en [App de prueba propia](desarrollo.md#app-de-prueba-propia-development-build), cómo inscribirse en Apple Developer desde Argentina: la app del iPhone rechaza el DNI; por la web se paga y Apple verifica el documento a mano. Sin datos personales del dueño.

## 2026-12-09 — Cómo probar en el emulador de Android

El dueño preguntó cómo compilar la app para Android y probarla en un emulador en Windows.

- **Documentación:** sección nueva [Probar en el emulador de Android (Windows)](desarrollo.md#probar-en-el-emulador-de-android-windows) en `desarrollo.md`: preparar Android Studio, el emulador y las variables `ANDROID_HOME` y `JAVA_HOME`; probar con Expo Go (`npm run android`) o compilar una app de prueba propia (`npx expo install expo-dev-client`, `npx expo run:android`); y el límite de 260 caracteres de las rutas en Windows. No cambia código ni dependencias.

## 2026-12-09 — Caché de Metro propia de cada copia del proyecto

Al abrir el Mapa en el iPhone, Metro falló con `Unable to resolve "./../../../../../../src/components/mapa/mapa-de-paradas.tsx" from "node_modules\expo\dom\entry.js"`. La causa era la caché de Metro, una sola en la carpeta temporal de Windows para la carpeta principal y todos los worktrees: una copia reusaba el componente DOM convertido por otra, con la ruta absoluta de esa otra copia adentro ([errores conocidos del mapa](mapa-y-ubicacion.md#errores-conocidos)).

- **Configuración:** `metro.config.js` (nuevo) toma la configuración de Expo y pone la caché en `node_modules/.cache/metro` de cada copia, con la misma clase de almacén que usa Expo. En los builds de EAS deja la caché de build de Expo como está. Se probó con `npx expo export -p ios`: la app y el componente DOM del mapa se armaron bien, con la caché en la carpeta nueva.
- **Documentación:** [desarrollo.md](desarrollo.md#archivos-de-configuración) (fila de `metro.config.js`), [mapa-y-ubicacion.md](mapa-y-ubicacion.md#errores-conocidos) (el error y su arreglo). `CLAUDE.md`: la caché propia de cada copia.

## 2026-12-09 — Borrar artículos del Market

El dueño pidió poder borrar las propias publicaciones del Market con un tacho rojo y un botón de confirmación ([market-y-fotos.md](market-y-fotos.md#mis-artículos-y-vendidos)).

- **App:** el detalle de un artículo propio (vendido o no) lleva un tacho rojo arriba a la derecha (`src/app/(app)/articulo/[id].tsx`, con `Stack.Screen` `headerRight`). Abre el cartel de confirmación; al confirmar borra el artículo y sus fotos del teléfono y vuelve atrás.
- **Pieza nueva:** `Confirmacion` (`src/components/ui/confirmacion.tsx`), un `Modal` propio con *Cancelar* y el botón `peligro`, porque `Alert.alert` no anda en la web. Ícono nuevo `borrar` (`trash` / `delete`) en `src/components/ui/icon.tsx`.
- **Datos:** acción `borrarArticulo` en el store (`src/store/app-store.ts`): solo el vendedor; devuelve el artículo borrado para borrar sus fotos.
- **Pruebas:** en `src/store/__tests__/app-store.test.ts`, borrar el propio y no poder borrar uno ajeno.
- **Documentación:** [market-y-fotos.md](market-y-fotos.md), [producto.md](producto.md), [modelo-de-datos.md](modelo-de-datos.md), [identidad-visual.md](identidad-visual.md) y `CLAUDE.md`.

## 2026-12-09 — Editar artículos del Market, con rebajas

El dueño pidió poder editar las propias publicaciones del Market ([market-y-fotos.md](market-y-fotos.md#mis-artículos-y-vendidos)).

- **App:**
  - el detalle de un artículo propio sin vender suma **Editar** junto a *Marcar como vendido* (`src/app/(app)/articulo/[id].tsx`);
  - *Vender algo* (`src/app/(app)/vender.tsx`) con `?id=` pasa a *Editar artículo*: precarga datos y fotos, el botón es *Guardar cambios* y vuelve al detalle. Las fotos que se sacaron se borran del teléfono al guardar (`borrarFotos`). Si el artículo es ajeno, ya está vendido o no existe, muestra «Este artículo ya no se puede editar».
- **Datos:** acción `editarArticulo` en el store: solo el vendedor, solo sin vender, entre 1 y 10 fotos; no cambia id, vendedor ni fecha.
- **Pruebas:** en `src/store/__tests__/app-store.test.ts`, editar el propio, que no se pueda sin fotos, si es ajeno o si ya se vendió, y el precio anterior al bajar y volver a subir.
- **Rebajas** (también pedido por el dueño): si al editar se baja el precio, se muestra el nuevo en rojo y el anterior tachado (`PrecioArticulo`, nuevo en `src/components/precio-articulo.tsx`, usado en `articulo-card.tsx` y en el detalle). `Articulo.precioAnterior` opcional (`src/types/models.ts`, fuera de `DatosArticulo`), puesto y sacado por `editarArticulo` con `precioAnteriorTrasCambio` (`src/lib/rebaja.ts`, nuevo, con `src/lib/__tests__/rebaja.test.ts`). Color nuevo `rebaja` en `src/constants/theme.ts`: el mismo rojo de `danger`, como excepción a «el rojo es solo para errores», anotada en [identidad-visual.md](identidad-visual.md).
- **Documentación:** [market-y-fotos.md](market-y-fotos.md), [producto.md](producto.md), [modelo-de-datos.md](modelo-de-datos.md), [identidad-visual.md](identidad-visual.md) y `CLAUDE.md`.

## 2026-12-09 — Mis artículos en el perfil y artículos vendidos

El dueño pidió ver los propios artículos del Market desde *Perfil › Mis publicaciones*, y poder marcarlos como vendidos desde el detalle, para que desaparezcan 10 minutos después ([market-y-fotos.md](market-y-fotos.md#mis-artículos-y-vendidos)).

- **App:**
  - *Perfil › Mis publicaciones* suma el selector **Muro / Market** (`src/app/(app)/(tabs)/perfil.tsx`); *Market* muestra tus artículos en grilla, o *Vender algo* si no hay;
  - el detalle de un artículo propio tiene **Marcar como vendido**; ya vendido muestra a qué hora desaparece y **No se vendió** para deshacerlo. Quien no es el vendedor ve «Este artículo ya se vendió.» (`src/app/(app)/articulo/[id].tsx`);
  - etiqueta lima **Vendido** (`EtiquetaVendido` en `src/components/articulo-card.tsx`) en las tarjetas y en el detalle;
  - `useLimpiezaDeVendidos` (nuevo, `src/hooks/`, montado en `src/app/(app)/_layout.tsx`) borra los vendidos a los 10 minutos, con sus fotos (`borrarFotos`, nuevo en `src/lib/fotos-del-telefono.ts`).
- **Datos:** `Articulo.vendidoEn` opcional (`src/types/models.ts`), sin cambio de versión del estado guardado porque los artículos sin ese campo siguen sin vender. Acciones `marcarVendido`, `desmarcarVendido` y `quitarVendidos` en el store; reglas en `src/lib/vendidos.ts` (nuevo); `formatearHora` en `src/lib/formato.ts`.
- **Pruebas:** `src/lib/__tests__/vendidos.test.ts` (nuevo); en el store, marcar y deshacer, que nadie más pueda marcar un artículo ajeno y el borrado a los 10 minutos con sus fotos; `formatearHora`.
- **Documentación:** [market-y-fotos.md](market-y-fotos.md), [producto.md](producto.md), [modelo-de-datos.md](modelo-de-datos.md) (campo y reglas del Market), [arquitectura.md](arquitectura.md) y `CLAUDE.md`.

## 2026-12-09 — Market: fotos de los artículos

El dueño pidió que quien vende pueda subir varias fotos de su artículo, de la galería o con la cámara, ordenarlas, con la primera como portada y al menos una obligatoria ([market-y-fotos.md](market-y-fotos.md), [decisión 0025](decisiones/0025-fotos-de-articulos-en-el-telefono.md)).

- **App:**
  - *Vender algo* suma la sección **Fotos** (`src/components/selector-de-fotos.tsx`): *Galería* (varias a la vez) y *Cámara*, hasta 10, flechas para ordenar, botón para sacar y la etiqueta **Portada** en la primera. Sin fotos no se publica («Sumá al menos una foto.»). Se quitó el aviso de que las fotos llegaban más adelante;
  - la grilla del Market muestra la portada y el detalle del artículo, todas las fotos deslizando de costado con un contador (`src/components/galeria-de-fotos.tsx`). Los artículos de prueba siguen con el ícono de su categoría;
  - al tocar una foto del detalle se abre a pantalla completa (`src/components/visor-de-fotos.tsx`, pedido del dueño al probarlo en el teléfono): se pasa de una a otra deslizando, en iOS se acerca con dos dedos, y se cierra deslizando hacia abajo (también pedido por el dueño), con la cruz o con «atrás» en Android;
  - cada foto se achica y se recodifica en JPEG sin EXIF, y al publicar se copia a la carpeta de la app (`src/lib/fotos-del-telefono.ts`). Al cerrar sesión se borran (`cerrarSesion` en `src/lib/cuenta.ts`);
  - íconos nuevos `galeria` y `camara` en `src/components/ui/icon.tsx`.
- **Datos:**
  - `Articulo` suma `fotos: string[]` (`src/types/models.ts`), y los artículos de `crearSemilla` van con `fotos: []`;
  - `publicarArticulo` no publica sin fotos ni con más de 10 (reglas en `src/lib/fotos.ts`);
  - el estado guardado pasa a la versión 3: `migrarEstado` (nuevo, exportado de `src/store/app-store.ts`) deja sin fotos los artículos guardados antes, sin borrar los datos.
- **Dependencias y configuración:** `expo-image-picker`, `expo-image-manipulator` y `expo-file-system` con `npx expo install` (`package.json`, `package-lock.json`, regenerado con npm 11); complemento de `expo-image-picker` en `app.json` con los textos de los permisos de fotos y cámara, sin micrófono.
- **Pruebas:** `src/lib/__tests__/fotos.test.ts` (nuevo) y, en `src/store/__tests__/app-store.test.ts`, publicar con fotos, sin fotos, con más de 10 y la migración.
- **Documentación:** [market-y-fotos.md](market-y-fotos.md) (nuevo, en el índice), [decisión 0025](decisiones/0025-fotos-de-articulos-en-el-telefono.md), [etapa 2](roadmap/etapa-2-fotos.md) en curso (también en [roadmap.md](roadmap.md)), [producto.md](producto.md), [modelo-de-datos.md](modelo-de-datos.md), [validaciones.md](validaciones.md), [arquitectura.md](arquitectura.md) (versión 3 y las piezas nuevas) y [desarrollo.md](desarrollo.md) (dependencias y `app.json`). `CLAUDE.md`: versión 3 del estado guardado y las fotos del Market.

## 2026-12-09 — Landing en Bing Webmaster Tools, y páginas nuevas pedidas a Google

El dueño pidió dar de alta la landing en Bing Webmaster Tools, y pedir en Search Console la indexación de las páginas de la fase 1. Todo se hizo en el navegador de Claude, con la sesión del dueño; en el repositorio solo cambia la documentación ([buscadores](landing.md#buscadores)).

- **Search Console:**
  - se pidió la indexación de `/comprar-y-vender-motos/`, `/grupos-para-salir-en-moto/` y `/ruta-en-moto/`, después de comprobar que estaban en línea;
  - se volvió a mandar el `sitemap.xml`: Google lo leyó como «Correcto», con 4 páginas.
- **Bing Webmaster Tools:**
  - cuenta creada con la cuenta de Google del dueño del repositorio, que elige el dueño. Bing recibió solo el nombre, la foto y el mail, y el dueño aceptó las dos pantallas de permiso de Google;
  - sitio importado desde Search Console, sin verificarlo de nuevo. Bing tiene permiso de solo lectura sobre Search Console (`webmasters.readonly`) para revisar que la verificación siga vigente; no trae datos de visitas;
  - `sitemap.xml` mandado a mano (la importación no lo trajo), y las cuatro direcciones mandadas con su envío de URLs.
- **Documentación:**
  - [landing.md](landing.md#buscadores): Bing hecho, qué permiso tiene y qué pasa si se quita; falta IndexNow;
  - [roadmap/landing-publicada.md](roadmap/landing-publicada.md): Bing hecho; quedan IndexNow y la verificación en dos pasos de esa cuenta de Google, que ahora también es dueña de la cuenta de Bing.

## 2026-12-09 — Landing: páginas por tema (fase 1) y generador

El dueño aprobó la lista de búsquedas del [plan](plan-paginas-por-tema.md) y pidió arrancar la fase 1: una página por tema para que la landing aparezca en más búsquedas.

- **Páginas nuevas:**
  - `/comprar-y-vender-motos/`: el Market, gratis y sin comisión, y qué revisar antes de pagar una moto usada. Los datos se confirmaron con el trámite oficial del informe de dominio, sin dar montos;
  - `/grupos-para-salir-en-moto/`: invitar, sumar amigos, coordinar en un grupo y cómo armar una rodada;
  - `/ruta-en-moto/`: cómo se elige el destino y se ve la ruta, por qué es de moto y qué pasa con la ubicación. Aclara que no hay indicaciones paso a paso;
  - `404.html`: «Esta página no existe», con enlaces a las demás. No se indexa.

  Cada página lleva su portada con una pantalla dibujada de la app, cómo funciona, la parte útil, sus preguntas y enlaces a las otras. No promete nada que la app no haga: se sacaron dos frases que daban por gratis los grupos y los chats, porque eso no está confirmado.
- **Generador** ([decisión 0024](decisiones/0024-landing-armada-con-un-generador.md)):
  - `sitio-fuente/` (nuevo): la plantilla común, `paginas.json` y el contenido de cada página;
  - `scripts/armar-sitio.ts` y `npm run sitio:armar` (nuevos): arman `sitio/` y `sitemap.xml`, con `canonical`, etiquetas para redes y datos estructurados (`WebPage`, `BreadcrumbList` y `FAQPage`, que sale de las preguntas visibles);
  - `scripts/__tests__/armar-sitio.test.ts` (nuevo): 12 pruebas, entre ellas que lo subido esté al día con la fuente.
- **Portada:**
  - ahora sale del generador y se ve igual que antes;
  - los estilos pasaron a `sitio/estilos.css` y las direcciones del sitio son absolutas;
  - el menú pasa a *Funciones*, *Market*, *Grupos*, *Ruta* y *Preguntas*, y el pie lista las páginas nuevas;
  - tres textos de la portada enlazan a ellas, con un estilo de enlace dentro de la frase (`.enlace-texto`).
- **`infra/landing/nginx.conf`:** una dirección que no existe muestra `404.html`. Ya instalado en la VPS: `nginx -t` pasó y se recargó, con copia de la configuración anterior en `/root/motoya-landing.conf.antes`.
- **`package.json`:** el script `sitio:armar`.
- **`CLAUDE.md`:** cómo se arman las páginas y que no se editan a mano.
- **Revisado:**
  - el chequeo de estructura de la skill de diseño no marca nada en las cinco páginas, en 1440, 1024, 820, 768 y 390;
  - el de textos no marca nada;
  - en el navegador, todas las páginas, el `sitemap.xml` y los estilos responden bien.
- **Documentación:** [landing.md](landing.md) (páginas, archivos y [cómo se arman](landing.md#cómo-se-arman-las-páginas)), [plan](plan-paginas-por-tema.md) (fase 1 hecha), [desarrollo.md](desarrollo.md), [decisión 0024](decisiones/0024-landing-armada-con-un-generador.md) en el índice.

## 2026-12-09 — Plan de páginas por tema para la landing

El dueño pidió armar el plan del punto 1 de la investigación sobre tráfico orgánico: una página por tema, para que la landing aparezca en más búsquedas. Es solo el plan; no cambia la página.

- **[plan-paginas-por-tema.md](plan-paginas-por-tema.md)** (nuevo):
  - las páginas, las búsquedas a las que apunta cada una y en qué orden;
  - qué lleva cada página, el esqueleto común y los enlaces entre ellas;
  - la parte técnica: direcciones, datos estructurados, `sitemap.xml`, una 404 y la propuesta de un generador con pruebas;
  - cómo se mide en Search Console y qué falta definir con el dueño.
- **Fase 1:** comprar y vender, grupos para salir en moto y ruta en moto. **Fase 2:** envíos, después de una revisión legal. Los viajes en moto quedan en espera: llevar pasajeros cobrando está en una zona gris en la Argentina, y en CABA la mensajería en moto tiene su propio registro (RUTRAMUR).
- **El Market es gratis:** el dueño confirmó que publicar y comprar no cobra comisión. Queda en el plan y en [producto.md](producto.md).
- **[README.md](README.md)** y **[landing.md](landing.md):** enlaces al plan.

## 2026-12-09 — Landing dada de alta en Google Search Console

El dueño pidió dar de alta la landing en Google Search Console ([buscadores](landing.md#buscadores)). Todo se hizo en el navegador de Claude, con las sesiones del dueño; en el repositorio solo cambia la documentación.

- **Search Console:** propiedad de dominio `motosargentina.com`, a nombre de la cuenta de Google del dueño del repositorio (la eligió el dueño).
- **Hostinger:** un registro TXT nuevo en `@` con el valor `google-site-verification=…` que dio Search Console, TTL 300. Hostinger también pasó el TXT del SPF de 3600 a 300, porque los dos registros TXT de `@` comparten el TTL; el valor del SPF no cambió. Hay que dejar el TXT de Google: sin él se pierde la verificación.
- **Verificada** al primer intento, después de comprobar que el TXT ya resolvía en los servidores de Hostinger y en el DNS de Google.
- **`sitemap.xml` enviado:** Google lo leyó como «Correcto», con 1 página descubierta.
- **Indexación pedida** para `https://motosargentina.com/`, que quedó en la cola prioritaria de rastreo. Hasta que Google la rastree, la inspección dice «La URL no está en Google».
- **Documentación:** [landing.md](landing.md#buscadores) y [roadmap/landing-publicada.md](roadmap/landing-publicada.md) (Search Console hecho; faltan Bing y confirmar la verificación en dos pasos de esa cuenta de Google).

## 2026-12-09 — SEO de la landing

El dueño pidió que la landing aparezca en las búsquedas de todo lo relacionado con la app ([buscadores](landing.md#buscadores)).

- **Palabras:** se miró qué aparece en Google para motos en Argentina. Lo genérico lo dominan Mercado Libre, Uber y Cabify, así que los textos apuntan a búsquedas de comunidad: «app para motoqueros», «motociclistas», «comunidad motoquera», «red social de motos», «comprar y vender motos y repuestos», «grupos para rodar», «ruta en moto» y «envíos en moto».
- **`sitio/index.html`:**
  - título «MotoYa: app para motoqueros y motociclistas de Argentina» y una descripción nueva;
  - `h1` «La app para motoqueros de Argentina»; frase de la portada, títulos de tarjetas, el del mapa, el del cierre y el pie con esas palabras;
  - «¿Qué es MotoYa?» como primera pregunta frecuente, en lugar de «¿Y si nadie acepta mi pedido?»;
  - `robots` que deja indexar, Open Graph completo (`es_AR`, nombre del sitio, tamaño y texto de la imagen) y etiquetas de Twitter;
  - datos estructurados de schema.org: `Organization`, `WebSite`, `MobileApplication` y `FAQPage`, con las mismas preguntas que la página.
- **`sitio/robots.txt` y `sitio/sitemap.xml`** (nuevos).
- **`sitio/apple-touch-icon.png` y `sitio/favicon-48.png`** (nuevos): el ícono en PNG, copiado de `assets/images/`.
- **`sitio/share.jpg`:** sacada de nuevo, con el título nuevo.
- **`scripts/servir-sitio.ts`:** sirve los `.xml` con su tipo.
- **`CLAUDE.md`:** las reglas del SEO de la landing.
- **Revisado:** los datos estructurados son JSON válido y sus preguntas son iguales a las de la página; el chequeo de la skill no marca nada en los cinco anchos; en el navegador no hay errores.
- **Pendiente:** el alta en Google Search Console y Bing Webmaster Tools ([roadmap](roadmap/landing-publicada.md)).
- **Documentación:** [landing.md](landing.md#buscadores) y [roadmap/landing-publicada.md](roadmap/landing-publicada.md).

## 2026-12-09 — Landing publicada en motosargentina.com

El dueño pidió publicar la landing en el dominio y eligió servirla desde la VPS de prueba ([decisión 0023](decisiones/0023-landing-publicada-en-la-vps.md), [cómo está publicada](landing.md#publicada-en-motosargentinacom)).

- **`infra/landing/`** (nuevo):
  - `actualizar.sh` baja `sitio/` del último commit de `main` y la publica de una sola vez, guardando las 3 últimas versiones;
  - `motoya-landing-actualizar.service` y `.timer` lo corren cada 10 minutos;
  - `nginx.conf` sirve la landing con HTTPS, redirige HTTP y `www`, no guarda accesos y lleva las cabeceras de seguridad (HSTS, política de contenido, `nosniff`, sin marcos y sin cámara, micrófono ni ubicación). Las letras salen como `font/ttf`.
- **`sitio/arranque.js`** (nuevo): los dos `<script>` que estaban dentro de `index.html`, para que la política de contenido pueda prohibir el código incrustado.
- **`sitio/index.html`:** carga `arranque.js`, y lleva el `<link rel="canonical">` y la imagen para compartir con la dirección completa de `motosargentina.com`.
- **`.gitattributes`:** `infra/landing/` siempre con fin de línea LF.
- **`CLAUDE.md`:** que la landing está publicada, que lo que entra a `sitio/` se ve en internet en 10 minutos, y que no puede llevar código incrustado.
- **Hecho fuera del repositorio:**
  - en la VPS: el script en `/opt/motoya-landing/`, las unidades en `/etc/systemd/system/` con el temporizador prendido, el sitio de nginx y el certificado de Let's Encrypt para `motosargentina.com` y `www` (vence el 2027-03-09 y se renueva solo);
  - en Hostinger: el registro A de `@` pasó de `2.57.91.91` (la página de dominio estacionado) a la IP de la VPS, con TTL 300 (Hostinger ya no acepta 50). Lo cambió Claude en hPanel, con la sesión del dueño. No se tocaron `www` ni los registros del correo.
- **Comprobado:**
  - HTTP y `www` redirigen a `https://motosargentina.com`, están todas las cabeceras y no queda ningún acceso registrado;
  - las letras, el kit, las insignias y la imagen responden con su tipo correcto;
  - en el navegador se ve entera. Hasta que entre este cambio a `main`, la consola muestra los dos `<script>` incrustados que la política de contenido bloquea; sin ellos solo se pierde la animación de entrada.
- **Documentación:**
  - [landing.md](landing.md#publicada-en-motosargentinacom): cómo está publicada, cómo reinstalarla, volver atrás o apagarla;
  - [decisión 0023](decisiones/0023-landing-publicada-en-la-vps.md);
  - [roadmap/landing-publicada.md](roadmap/landing-publicada.md), que pasa a «En curso», y [roadmap/servidor-de-rutas-de-prueba.md](roadmap/servidor-de-rutas-de-prueba.md), que suma la landing pública;
  - [desarrollo.md](desarrollo.md): `infra/landing/` y `.gitattributes`.

## 2026-12-09 — Landing promocional con las insignias de las tiendas

El dueño pidió una página web promocional para la app, con los dos botones de descarga de App Store y Google Play. Se armó con la skill de diseño `design-taste-frontend` como un sitio estático aparte de la app ([decisión 0022](decisiones/0022-landing-estatica-en-sitio.md), [landing.md](landing.md)). Todavía no está publicada.

- **`sitio/index.html`** (nuevo): portada, funciones (Muro, Market, Viajes y Chats), mapa, privacidad, descarga, preguntas frecuentes y cierre. Usa los colores y la letra de la app, y dibuja sus pantallas en HTML con los datos de ejemplo de `src/data/semilla.ts`. No hace ningún pedido a otro sitio.
- **`sitio/insignias/`** (nuevo): las insignias oficiales. App Store en SVG, del sitio de marketing de Apple («Consíguelo en el App Store»). Google Play en PNG, de la página pública de Google («Disponible en Google Play»), porque Google tiene el SVG solo para cuentas de socio. Van sin enlace y con «Muy pronto» hasta que la app esté publicada. Al pie, la línea de marcas registradas de Apple y de Google.
- **`sitio/assets/`** (nuevo): solo lo que la página usa del kit de la skill (unos 395 KB de los 37 MB que trae), sin cambios.
- **`sitio/fuentes/`, `sitio/favicon.svg` y `sitio/share.jpg`** (nuevos): las cinco Archivo con su licencia, copiadas de `assets/fonts/`; el ícono de la app, y la imagen para compartir el enlace.
- **`scripts/servir-sitio.ts` y `npm run sitio`** (nuevos): sirven `sitio/` en `http://127.0.0.1:8090` para verla en la PC. Su prueba, `scripts/__tests__/servir-sitio.test.ts`, comprueba que ningún pedido saque un archivo de afuera de `sitio/`.
- **`.claude/launch.json`:** la configuración `landing`, para verla en el navegador de la app de escritorio.
- **`eslint.config.js`:** ignora `sitio/`, cuyo JavaScript es el kit de la skill.
- **`.gitignore`:** deja afuera `sitio/.taste-skill/` y `sitio/shots/`, lo que dejan los chequeos de la skill.
- **`CLAUDE.md`:** el comando `npm run sitio` y un párrafo sobre la landing y las reglas de las insignias.
- **Revisada** con los chequeos de la skill a 1440, 1024, 820, 768, 390 y 320 px de ancho, y en el navegador: los 20 archivos cargan, sin errores en la consola. Quedaron dos observaciones menores abiertas y dos aceptadas a propósito ([landing.md](landing.md#chequeos-de-la-skill)).
- **Documentación:**
  - [landing.md](landing.md) (nuevo), sumado al [índice](README.md#índice);
  - [decisión 0022](decisiones/0022-landing-estatica-en-sitio.md);
  - [roadmap/landing-publicada.md](roadmap/landing-publicada.md) (nuevo, pendiente): dónde servirla, la política de privacidad, la licencia del kit y los enlaces de las insignias; y una línea en la [etapa 5](roadmap/etapa-5-tiendas.md);
  - [desarrollo.md](desarrollo.md): `npm run sitio`, `sitio/`, ESLint, `.gitignore`, `.claude/launch.json` y `CLAUDE.md`.

## 2026-12-09 — Versión web de prueba en la VPS

El dueño quiere usar la app como si estuviera publicada, solo él, para ir probando los cambios. La versión web se arma sola desde `main` y se publica en la VPS de prueba, con contraseña, apuntando al proyecto de Supabase de prueba ([decisión 0021](decisiones/0021-app-web-de-prueba-en-la-vps.md)).

- **`infra/web-prueba/actualizar.sh`** (nuevo). Si `main` tiene un commit nuevo, lo baja de GitHub, lo arma con `npm ci` y `npx expo export -p web` en un contenedor `node:24-slim` (usuario sin privilegios, sin capacidades, 3 GB, 2 núcleos, 25 minutos como mucho) y, si quedó una página válida, la publica cambiando un enlace de una sola vez. Guarda las 3 últimas versiones. Si falla, sigue la de antes y no reintenta ese commit.
- **`infra/web-prueba/motoya-web-actualizar.service` y `.timer`** (nuevos): lo corren cada 10 minutos.
- **`infra/web-prueba/nginx.conf`** (nuevo): el sitio, con HTTPS, contraseña (`auth_basic`), `noindex` y cabeceras de seguridad. Lleva `__DOMINIO__` en lugar de la dirección, que no va en el repositorio.
- **`.gitattributes`:** `infra/web-prueba/` también con fin de línea LF.
- **`CLAUDE.md`:** la web de prueba, a qué proyecto de Supabase apunta y que la dirección de la VPS nunca va en el repositorio.
- **Instalado en la VPS:** la carpeta `/opt/motoya-web` (con el `.env` del proyecto de prueba, solo `root`), el sitio nuevo de nginx (sin tocar los otros), el certificado de Let's Encrypt (con la cuenta de certbot que ya usaban los otros sitios), el archivo de contraseñas vacío y el temporizador. Comprobado:
  - sin contraseña da 401, HTTP pasa a HTTPS, y `nginx -t` y `systemd-analyze verify` no marcaron nada;
  - la primera pasada, corrida por systemd, armó y publicó `main` (39074b8) en 2 minutos 14 segundos;
  - la pasada siguiente, sin cambios en `main`, no hizo nada;
  - ocupa unos 575 MB: la imagen de Node (333 MB), la caché de npm (235 MB) y la versión publicada (6 MB).
- **Supabase, proyecto de prueba** (en el navegador integrado, con la sesión que abrió el dueño): se sumó la dirección de la web de prueba a las de regreso (quedan 5) y se cerró el registro de cuentas nuevas, después de comprobar que hay una sola cuenta, la del dueño. Recargando la página, los dos cambios siguen guardados.
- **Documentación:**
  - [cuentas-y-login.md](cuentas-y-login.md#proyecto-actual): la quinta dirección de regreso y el registro cerrado en el proyecto de prueba;
  - [desarrollo.md](desarrollo.md#app-web-de-prueba-en-la-vps): sección nueva *App web de prueba en la VPS*, con cómo funciona, cómo se instala, la contraseña, Supabase y cómo se apaga; la carpeta nueva en *Archivos de configuración* y la variable en *Variables de entorno*;
  - [decisión 0021](decisiones/0021-app-web-de-prueba-en-la-vps.md), nueva, en el [índice de decisiones](decisiones/README.md);
  - [roadmap/servidor-de-rutas-de-prueba.md](roadmap/servidor-de-rutas-de-prueba.md): la web también corre en la máquina compartida.

## 2026-12-09 — Auditoría de la VPS de prueba y cuatro proyectos frenados

El dueño quiere usar la VPS del servidor de rutas de prueba para correr la app completa, solo para él. Antes se auditó qué más corre en esa máquina.

- **Clave nueva del agente:** `claude-motoya-vps`, generada en la PC (`~/.ssh/motoya_vps_claude`) y agregada por el dueño en el servidor. La anterior (`claude-motoya-valhalla`) sigue en el servidor y no está en la PC.
- **Ubicación comprobada:** la VPS está en São Paulo, Brasil, según la ruta de red desde Buenos Aires; no se movió de región (lleva 46 días prendida).
- **Auditoría, solo mirando:** sitios de nginx, procesos de pm2 y systemd, contenedores, tareas programadas, firewall y uso de los últimos 7 días de cada proyecto. El firewall bloquea todo salvo SSH, la web y un puerto de un juego.
- **Cuatro proyectos de terceros frenados, a pedido del dueño** (no borrados): servicios y contenedores parados y sin arranque automático, tareas programadas comentadas con `#PAUSADO-2026-12-09`, sitios de nginx fuera de `sites-enabled` salvo uno que comparte su configuración con piezas que siguen. Copia para volver atrás en `/root/respaldo-pausa-2026-12-09`. Después se comprobó que los proyectos que siguen contestan y que el servidor de rutas responde 401 sin token, como antes. La memoria usada bajó de 8,8 GB a 3 GB.
- **Documentación:**
  - [motoya-maps.md](motoya-maps.md#servidor-de-prueba): la clave nueva del agente, la anterior que falta borrar y cómo se comprobó la ubicación;
  - [roadmap/servidor-de-rutas-de-prueba.md](roadmap/servidor-de-rutas-de-prueba.md): qué se frenó, que la máquina sigue compartida y el pendiente nuevo de la clave sin contraseña. Los nombres de los otros proyectos no se anotan porque el repositorio es público.

## 2026-12-08 — El servidor de rutas de prueba se actualiza solo

El dueño pidió que el servidor de prueba se actualice solo cuando entra una versión nueva a `main`. Como el repositorio es público, la VPS busca los cambios sola y GitHub no guarda ninguna clave para entrar ([decisión 0020](decisiones/0020-servidor-de-prueba-se-actualiza-solo.md)).

- **`infra/valhalla/actualizar.sh`** (nuevo). Baja `main` y, si cambió `compose.yaml`, `compose.prueba.yaml` o el `Caddyfile`:
  - los revisa (`docker compose config`) y los aplica (`docker compose up -d`, y reinicia Caddy si cambió el `Caddyfile`);
  - pide una ruta fija: con el token tiene que dar 200, y sin token, 401;
  - si algo falla, vuelve a los archivos de antes y no los reintenta hasta que cambien otra vez en `main`.

  Nunca toca el `.env` ni las calles, no anota coordenadas y no pasa el token como argumento, para que no se vea en `ps`.
- **`infra/valhalla/motoya-valhalla-actualizar.service` y `.timer`** (nuevos): lo corren cada hora, con hasta 10 minutos al azar, y también al arrancar si se perdió una pasada.
- **`.gitattributes`** (nuevo): `infra/valhalla/` siempre con fin de línea LF, porque bash y systemd no leen archivos con CRLF.
- **`CLAUDE.md`:** avisa que lo que se mezcla en `infra/valhalla/` llega solo al servidor de prueba, como `root`, dentro de la hora.
- **Instalado en la VPS:**
  - la copia de `main` en `/opt/motoya-valhalla/fuente`, con solo `infra/valhalla/` (1,3 MB);
  - el script en `/opt/motoya-valhalla/actualizar.sh`;
  - las unidades en `/etc/systemd/system/`, con el temporizador prendido. `systemd-analyze verify` no marcó nada.
- **Comprobado en la VPS:**
  - sin cambios, no hizo nada;
  - con dos archivos cambiados a mano, los dejó como en `main` y reinició Caddy en 18 segundos;
  - con la ruta sin contestar, volvió a lo de antes y la pasada siguiente no lo reintentó;
  - con archivos no válidos, no aplicó nada;
  - corrido por systemd, terminó bien.
- **Documentación:**
  - [motoya-maps.md](motoya-maps.md#se-actualiza-solo): sección nueva *Se actualiza solo*, con cómo funciona, cómo se instala, cómo se mira y lo que se probó; el comando de apagar el servidor ahora también saca el temporizador;
  - [decisión 0020](decisiones/0020-servidor-de-prueba-se-actualiza-solo.md), nueva, en el [índice de decisiones](decisiones/README.md);
  - roadmap: el riesgo de que quien mezcla en `main` maneja la VPS, y que nadie recibe un aviso si una actualización falla, en [Servidor de rutas de prueba compartido](roadmap/servidor-de-rutas-de-prueba.md);
  - [desarrollo.md](desarrollo.md): `.gitattributes` y los archivos nuevos de `infra/valhalla/` en la tabla, y lo nuevo de `CLAUDE.md`.

## 2026-12-08 — Valhalla de prueba en una VPS compartida

El dueño pidió instalar el servidor de rutas en su VPS. Está en Brasil y ya tiene otros proyectos en producción detrás de nginx, así que se acordó usarla **solo para probar**: medir el Valhalla propio contra Stadia con recorridos fijos, sin datos de personas y sin cargarla en Supabase. La app sigue con Stadia.

- **`infra/valhalla/compose.prueba.yaml`** (nuevo), que se suma a `compose.yaml`:
  - Caddy escucha solo dentro del servidor (`127.0.0.1:8443`, con `ports: !override`), con `DOMINIO=localhost` y un certificado de su propia autoridad. No toca nginx, no abre puertos y no pide DNS: se llega por un túnel SSH;
  - Valhalla con topes de 4 GB de memoria y 2 núcleos, para no frenar a los otros sitios mientras arma las calles.
- **`infra/valhalla/.env.example`:** suma, comentada, `COMPOSE_FILE=compose.yaml:compose.prueba.yaml` para el servidor de prueba. **`compose.yaml`:** un comentario que lo nombra.
- **`CLAUDE.md`:** describe `compose.prueba.yaml` y avisa que un servidor de prueba nunca va en los secretos de Supabase.
- **Instalado en la VPS**, en `/opt/motoya-valhalla`, con un `.env` que solo lee `root` y un token al azar que no salió del servidor. Bajó la imagen de Valhalla 3.9.3 (170 MB), la de Caddy 2.11.9 (25 MB) y el extracto de la Argentina de Geofabrik (437 MB).
- **Comprobado:**
  - armó las calles en unos 15 minutos (4 de bajar y 10 de armar), sin pasar el tope de memoria; ocupa unos 3 GB de disco y, contestando, unos 135 MB de memoria;
  - por el túnel: sin token o con uno falso, 401; con token, solo contesta `/route` (lo demás, 404); los registros de Caddy tapan el `Authorization`;
  - `npm run rutas:comparar`, solo contra el propio: 12 de 12 rutas en moto, p50 77 ms y p95 295 ms desde la PC;
  - los registros de Valhalla no muestran coordenadas.
- **Clave SSH propia para Claude**, a pedido del dueño. Antes, Claude entraba con la clave del dueño, la misma de todos los proyectos:
  - clave nueva `motoya_vps_claude` (ed25519, sin contraseña, porque el agente no puede escribirla) en la PC del dueño, agregada a `/root/.ssh/authorized_keys` en la VPS con el nombre `claude-motoya-valhalla`;
  - antes de agregarla se hizo una copia del archivo y se revisó que terminara en un salto de línea, para no pegarla a la clave anterior. Solo se sumó esa línea, y la copia se borró después de probar;
  - comprobado: entra con esa clave sola, la del dueño sigue entrando, y el registro de accesos muestra cada ingreso con la huella de su clave;
  - sigue siendo `root`: lo que falta queda en el [pendiente del roadmap](roadmap/servidor-de-rutas-de-prueba.md).
- **Falta:** la comparación con Stadia, que necesita su clave en la terminal del dueño.
- **Documentación:**
  - [motoya-maps.md](motoya-maps.md#servidor-de-prueba): sección nueva *Servidor de prueba*, con por qué nunca va en los secretos de Supabase, cómo se entra, cómo se instala, cómo se mide por el túnel y cómo se apaga. Además: el tamaño del servidor y el tiempo de la primera instalación ya medidos, lo de los registros de Valhalla, la medición en el [registro de mediciones](motoya-maps.md#registro-de-mediciones) y el estado de la etapa 1 en la [tabla de etapas](motoya-maps.md#etapas), también en la [etapa 3 del roadmap](roadmap/etapa-3-mapa-y-ubicacion.md);
  - roadmap: nota nueva, pendiente, [Servidor de rutas de prueba compartido](roadmap/servidor-de-rutas-de-prueba.md) (comparte la máquina, se entra como `root` y está en Brasil), con su renglón en [roadmap.md](roadmap.md) y un enlace desde [Proveedores del mapa](roadmap/proveedores-del-mapa.md);
  - [desarrollo.md](desarrollo.md): `compose.prueba.yaml` y `COMPOSE_FILE` en la plantilla y en la tabla de archivos, y lo nuevo de `CLAUDE.md`;
  - [decisión 0019](decisiones/0019-motoya-maps-por-etapas.md#para-quien-lo-construye): la memoria, el tiempo de armado y los registros quedan confirmados en el servidor de prueba; falta el de la Unión Europea.

## 2026-12-08 — Función `calcular-ruta` publicada con la etapa 1

Después de mezclar la [etapa 1 de MotoYa Maps](#2026-12-08--motoya-maps-etapa-1-valhalla-propio-con-interruptor-y-precio-sugerido), el dueño pidió seguir con Supabase.

- **Publicada** la función `calcular-ruta` (`index.ts`, `ruta.ts` y `cotizacion.ts`, tal como están en `main`), con el conector de Supabase. Queda como la versión 7, con la revisión del token (`verify_jwt`) prendida, como antes.
- **El interruptor sigue apagado:** no se cargó `PROVEEDOR_DE_RUTAS`, así que todas las rutas siguen saliendo de Stadia ([el interruptor](motoya-maps.md#el-interruptor)).
- **Lo nuevo que ya anda:**
  - la respuesta trae `proveedor` y `precioSugerido`, así que *Calcular precio sugerido* (Viajes → Pedir) ya tiene de dónde sacar el precio en el teléfono;
  - cada pedido deja su línea en los registros de la función, sin coordenadas.
- **Comprobado:**
  - sin sesión, Supabase contesta 401 antes de llegar a la función;
  - con la clave pública `anon`, que no es una persona, contesta 401 la función misma: el paquete arranca (en 35 ms) y los archivos se encuentran entre sí;
  - los registros no muestran errores.
- **Falta:**
  - probar en el teléfono, con una cuenta, una ruta del Mapa y el precio sugerido de un pedido;
  - instalar el servidor propio y medir ([pruebas](motoya-maps.md#pruebas)).
- **Documentación:** el estado de la etapa 1 en [motoya-maps.md](motoya-maps.md#etapas) y el pendiente cumplido en la [decisión 0019](decisiones/0019-motoya-maps-por-etapas.md#para-quien-lo-construye).

## 2026-12-08 — MotoYa Maps, etapa 1: Valhalla propio con interruptor y precio sugerido

El dueño pidió MotoYa Maps: los mapas en servidores propios (Valhalla, PMTiles, Photon), el seguimiento en vivo con Supabase, un precio automático por kilómetros y minutos, asignar los pedidos por tiempo de llegada, dejar Stadia detrás de un interruptor sin romper nada, pruebas en CABA y el GBA, la documentación para instalarlo y operarlo, VROOM en una segunda etapa y las licencias en regla. Pidió arrancar sin más preguntas. Queda planteado por etapas en la [decisión 0019](decisiones/0019-motoya-maps-por-etapas.md) y en [motoya-maps.md](motoya-maps.md). Este cambio hace la etapa 1; las demás quedan diseñadas.

- **Función `calcular-ruta`** (`supabase/functions/calcular-ruta/`):
  - **el interruptor** `PROVEEDOR_DE_RUTAS`: sin él, o con `stadia`, todo sigue en Stadia; con `propio`, primero el Valhalla propio (`VALHALLA_URL`, solo `https://`, con `VALHALLA_TOKEN`) y, si falla o no contesta, Stadia. Si el propio dice que no hay camino, no le pregunta a Stadia. Mal configurado, sigue con Stadia y lo anota (`proveedoresDeRuta`, `calcularRuta`);
  - una línea de registro por pedido, con quién contestó, su estado y cuánto tardó, sin coordenadas (`lineaDeRegistro`). Antes solo se anotaban los errores;
  - la respuesta suma `proveedor` y `precioSugerido` (`respuestaParaLaApp`); los errores son los mismos de antes;
  - **la cotización**, nueva (`cotizacion.ts`): bajada, más un tanto por kilómetro y por minuto, con un mínimo, redondeado a la centena. La tarifa es provisoria, para probar;
  - cambian de nombre, porque sirven para los dos proveedores: `pedirAStadia` → `pedirAlProveedor`, `pedidoParaStadia` → `pedidoParaValhalla`, `leerRespuestaDeStadia` → `leerRespuestaDeValhalla`.
- **App:**
  - `src/lib/ruta.ts`: la `Ruta` acepta `proveedor` y `precioSugerido` (opcionales, por la función de antes) y suma `nombreDelProveedor`;
  - la hoja del Mapa (`panel-de-destino.tsx`) avisa que la ubicación y el destino pasan «por nuestro servidor de rutas o por el de Stadia Maps, los dos en la Unión Europea», y nombra a quien calculó la ruta;
  - **Viajes → Pedir** suma *Calcular precio sugerido* (`src/components/sugerir-precio.tsx` y `src/lib/precio-sugerido.ts`): busca el «Desde» y el «Hasta» con el buscador del teléfono, pide la ruta y pone el precio en «¿Cuánto ofrecés?», que se puede cambiar. Solo en el teléfono y con Supabase; nada se guarda.
- **Servidor de rutas propio** (`infra/valhalla/`, nuevo): `compose.yaml` con Valhalla 3.9.3 (datos de la Argentina de Geofabrik) y Caddy 2.11.9, con las versiones fijas y los registros de Docker limitados a 3 archivos de 10 MB; `Caddyfile`, que pone HTTPS y deja pasar solo `/route` con el token; y `.env.example`. No se pudo probar con Docker en esta PC: lo confirma la primera instalación.
- **Comparación** (`scripts/comparar-rutas.ts`, nuevo, con `npm run rutas:comparar`): 12 recorridos fijos de CABA y el GBA contra cada proveedor, con el código de la función; da los tiempos (p50 y p95), las fallas y cuánto se parecen las rutas, en Markdown.
- **Configuración:**
  - `tsconfig.json` suma `allowImportingTsExtensions`, porque Deno y Node piden importar los `.ts` con su extensión;
  - `package.json` suma el script `rutas:comparar`;
  - `.gitignore` deja afuera `infra/valhalla/datos/`.
- **Pruebas nuevas:**
  - `supabase/functions/calcular-ruta/__tests__/cotizacion.test.ts`;
  - más casos en `ruta.test.ts`: el interruptor, el respaldo, «no hay camino», la respuesta y el registro;
  - `src/lib/__tests__/precio-sugerido.test.ts`;
  - un caso en `src/lib/__tests__/ruta.test.ts`;
  - `scripts/__tests__/comparar-rutas.test.ts`.
- **Comprobado:**
  - la comparación contra el Valhalla público de FOSSGIS: los 12 recorridos dieron ruta en moto con el mismo pedido y la misma lectura que usa la función (p50 272 ms, p95 1346 ms desde la PC);
  - en la web, en modo de prueba: el formulario de pedidos sigue igual, sin el botón, que no aplica ahí, y crea el pedido; en el Mapa, elegir un punto muestra *Ir hacia* con el aviso del modo de prueba, sin errores en la consola.

  Falta, después de mezclar este cambio:
  - publicar la función;
  - ver el precio sugerido en el teléfono;
  - instalar el servidor propio y medir en la calle ([pruebas](motoya-maps.md#pruebas)).
- **Documentación:**
  - nuevas: [decisión 0019](decisiones/0019-motoya-maps-por-etapas.md), [motoya-maps.md](motoya-maps.md) (etapas, interruptor, instalación y operación del servidor, cotización, pruebas y métricas, licencias y diseño de las etapas 2 a 7) y la nota [avisos de licencias](roadmap/avisos-de-licencias.md), un pendiente que apareció al revisar las licencias: MapLibre (BSD) pide mostrar su aviso en la app publicada;
  - actualizadas: [mapa-y-ubicacion.md](mapa-y-ubicacion.md), [producto.md](producto.md), [arquitectura.md](arquitectura.md), [modelo-de-datos.md](modelo-de-datos.md), [desarrollo.md](desarrollo.md), las notas de la [etapa 3](roadmap/etapa-3-mapa-y-ubicacion.md) y de los [proveedores del mapa](roadmap/proveedores-del-mapa.md), [roadmap.md](roadmap.md), los índices de [decisiones](decisiones/README.md) y de [docs](README.md), y `CLAUDE.md`.

## 2026-12-08 — Mapa: «Cargando el mapa…» mientras arranca

El dueño pidió que el Mapa dijera «Cargando el mapa…» mientras arranca, en lugar de un rectángulo vacío, y que el logo de la carga tuviera animación y movimiento siguiendo la forma de trabajar de Emil Kowalski (la habilidad `animate-expo`).

- **Capa de carga** (`src/components/mapa/cargando-el-mapa.tsx`, nueva):
  - tapa el mapa con el color de su tierra (siempre claro, como el mapa);
  - en el medio, el círculo lima del botón Mapa con su ícono y, debajo, «Cargando el mapa…»;
  - el círculo da un latido cada 1,6 s y larga una onda que crece y se desvanece. Son animaciones CSS de Reanimated: corren en el hilo de la interfaz y solo mueven escala y opacidad;
  - espera 300 ms antes de mostrarse, así una carga corta no parpadea, y se va con un fundido de 150 ms;
  - con «reducir movimiento» no late ni larga la onda: solo cambia de opacidad;
  - para el lector de pantalla es un solo elemento, «Cargando el mapa», marcado como ocupado.
- **Mapa** (`src/components/mapa/mapa-de-paradas.tsx` y `comun.ts`):
  - nueva propiedad `onListo`, que avisa una sola vez cuando el mapa ya muestra las calles (el primer `idle` de MapLibre) o no pudo bajarlas (`error`);
  - los créditos se pliegan solos tres segundos después de ese aviso, no desde que se crea el mapa, así la capa de carga no les resta tiempo a la vista ([decisión 0018](decisiones/0018-hoja-de-abajo-y-un-solo-destino.md));
  - en la web, el mapa aísla sus capas (`isolation: isolate`): los controles de MapLibre ya no se ven por encima de lo que la pantalla pone arriba.
- **Pantalla Mapa** (`src/app/(app)/(tabs)/mapa.tsx`): muestra la capa hasta recibir `onListo`. La hoja y el aviso de ubicación quedan encima, así que se puede buscar mientras tanto.
- **Documentación**:
  - [mapa-y-ubicacion.md](mapa-y-ubicacion.md): cómo funciona, las piezas y la prueba pendiente en el teléfono;
  - [identidad-visual.md](identidad-visual.md): la pieza *Cargando el mapa* y su movimiento, y la excepción de reducir movimiento;
  - [decisión 0018](decisiones/0018-hoja-de-abajo-y-un-solo-destino.md) y la nota de [créditos del mapa](roadmap/creditos-del-mapa.md): desde cuándo se cuentan los tres segundos;
  - `CLAUDE.md`.
- **Comprobado** en la web, en modo de prueba:
  - la capa aparece al entrar al Mapa y se va cuando aparecen las calles, a los 0,9 s;
  - las tres animaciones corren con los tiempos de arriba;
  - el ⓘ no se ve por encima de la capa;
  - los créditos siguen desplegados a los 2,5 s del aviso y plegados a los 3,5 s.

  Falta probarlo en el teléfono ([mapa-y-ubicacion.md](mapa-y-ubicacion.md#pendiente)). No se probó «reducir movimiento», porque el navegador de prueba no lo deja simular.

## 2026-12-08 — `npm run telefono` sin `--clear`

El dueño notó que, en el teléfono, el Mapa tardaba bastante en cargar la primera vez. Se midió con el registro de eventos del servidor de Expo (`npx expo command:events`) y bajando el código del mapa por el túnel:

- el servidor tardó 18 s en arrancar y 10 s en armar la app, con la caché vacía;
- al entrar al Mapa, Expo armó la página del mapa (un componente DOM con MapLibre, 210 archivos) en 4,5 s, también de cero;
- el teléfono la baja por el túnel: 3,4 MB, unos 750 KB comprimido, 1,3 s desde la PC;
- las calles de OpenFreeMap responden en unos 0,1 s por pedido.

Lo que más pesaba era el `--clear` de `npm run telefono`, que vaciaba la caché de Expo en cada arranque.

- **`package.json`**: `telefono` pasa a ser `expo start --go --tunnel`.
- **Documentación**:
  - [desarrollo.md](desarrollo.md#probar-en-el-tel%C3%A9fono) dice por qué no lleva `--clear` y cuándo agregarlo (`npm run telefono -- --clear`, después de cambiar `babel.config.js` o el `.env.local`);
  - también explica por qué la primera entrada al Mapa tarda en modo desarrollo y no en una compilación de la tienda;
  - `CLAUDE.md` también.

## 2026-12-08 — Mapa: el buscador «¿Adónde vas?» se abre arriba de todo

Probado en el iPhone, al tocar «¿Adónde vas?» la hoja quedaba debajo del teclado y no se veía lo que escribías. El dueño pidió que el buscador fuera hasta arriba y mandó una captura del de Waze («algo así debería quedar»). Por qué falló y qué se eligió: [decisión 0018](decisiones/0018-hoja-de-abajo-y-un-solo-destino.md).

- **«¿Adónde vas?»** (`src/components/mapa/buscador-de-direcciones.tsx`):
  - en la hoja, `CampoAdondeVas` parece un campo pero es un botón que se achica al tocarlo. En la web sigue el aviso de que se elige con un clic;
  - `BuscadorDeDirecciones` ahora ocupa toda la pantalla de la pestaña, con el campo arriba y el teclado abierto. Tiene la flecha para volver, «Escribí calle, número y ciudad.» o el error, y la fila *Elegir en el mapa*, que vuelve al mapa para mantener apretado el punto;
  - en Android, el botón de volver cierra el buscador. Entra y se va como el aviso de ubicación;
  - lo escrito sigue sin guardarse.
- **Pantalla Mapa** (`src/app/(app)/(tabs)/mapa.tsx`): abre y cierra el buscador, y mientras está abierto esconde el título «Mapa» con `<Tabs.Screen options>`. Una dirección encontrada cierra el buscador y la elige como destino, como antes.
- **Hoja** (`src/components/mapa/hoja-del-mapa.tsx`): sale el `KeyboardAvoidingView`, porque ya no lleva nada que se escriba.
- **Íconos** (`src/components/ui/icon.tsx`): `atras` (`chevron.left` / `chevron_left`).
- **No se hizo**, y queda anotado en [mapa-y-ubicacion.md](mapa-y-ubicacion.md#pendiente):
  - los guardados, Casa, Trabajo y los recientes de Waze: guardan destinos, y la app no los guarda (decisión 0016);
  - las categorías: piden un proveedor de lugares;
  - el micrófono.
- **Comprobado** en la web, con el botón activado a mano solo para la prueba, porque en la web no hay buscador:
  - se abre en toda la pantalla sin el título;
  - muestra el error;
  - la flecha y *Elegir en el mapa* vuelven al mapa con el título;
  - se ve bien en claro y en oscuro.

  En esa prueba el ⓘ del mapa se veía por encima del buscador: en la web el mapa no es una vista aparte. En el teléfono el mapa va en su propia vista y el buscador lo tapa entero. **Sin comprobar** en el teléfono: el teclado y el botón de volver de Android.
- **Documentación:**
  - [decisión 0018](decisiones/0018-hoja-de-abajo-y-un-solo-destino.md): «El buscador, arriba de todo»;
  - [mapa-y-ubicacion.md](mapa-y-ubicacion.md): cómo funciona, sus piezas, qué probar en el teléfono y lo que falta del buscador de Waze;
  - [identidad-visual.md](identidad-visual.md#piezas): la pieza *Buscador del mapa* y su movimiento;
  - `CLAUDE.md`.

## 2026-12-08 — `npm run telefono` para probar en el teléfono con Expo Go

El dueño pidió un comando corto para probar la app en el teléfono con Expo. Hasta ahora lo arrancaba con `npx expo start --tunnel -c`.

- **`package.json`**: script nuevo `telefono`, que corre `expo start --go --tunnel --clear`.
  - `--go` abre siempre Expo Go, también el día que se instale `expo-dev-client`.
  - `--tunnel` usa el túnel propio de Expo, que en SDK 58 no pide ngrok, pero sí haber entrado con una cuenta de Expo (`npx expo login`).
  - `--clear` arranca con la caché del empaquetador vacía.
- **Documentación:**
  - sección nueva [Probar en el teléfono](desarrollo.md#probar-en-el-tel%C3%A9fono) en `desarrollo.md`: cuándo usar `npm start` y cuándo `npm run telefono`, qué hace cada opción, la cuenta de Expo, y que la dirección del túnel es pública, así que hay que frenar Expo al terminar;
  - la [app de prueba propia](desarrollo.md#app-de-prueba-propia-development-build) dice que para seguir con Expo Go se usa `npm run telefono`;
  - el `README.md` de la raíz lo suma en «Cómo probarla en tu celular» y en la tabla de comandos;
  - [docs/README.md](README.md) nombra la sección en la descripción de `desarrollo.md`;
  - `CLAUDE.md` lo suma a los comandos.

## 2026-12-08 — Mapa: los créditos se pliegan solos a los tres segundos

El dueño preguntó si el ⓘ de los créditos podía arrancar plegado. No se puede: la guía de créditos de OpenStreetMap pide que se vean sin tocar nada. Pidió entonces que se plegaran solos a los tres segundos. Se le explicó que la guía permite plegarlos solos recién a los cinco, y lo pidió igual («sí o sí»). Quedan en tres, y el desvío queda anotado como pendiente en el roadmap, como pide la regla ISO del proyecto ([decisión 0018](decisiones/0018-hoja-de-abajo-y-un-solo-destino.md)).

- **Mapa** (`src/components/mapa/mapa-de-paradas.tsx`): al crearse, programa el plegado de los créditos a los tres segundos y lo cancela si el mapa se desarma. Si movés el mapa antes, MapLibre los pliega en ese momento, como ya pasaba.
- **`src/components/mapa/comun.ts`**: `CREDITOS_A_LA_VISTA_MS` (3000) y `plegarCreditos`, que saca la clase `maplibregl-compact-show` del control, lo mismo que hace MapLibre al mover el mapa. Tocar el ⓘ los vuelve a mostrar.
- **Pruebas** (`src/components/mapa/__tests__/comun.test.ts`): que los créditos queden a la vista al menos tres segundos, que plegarlos solo saque esa clase, y que sin el control no pase nada.
- **Comprobado** en la web, en modo de prueba: los créditos aparecen y se pliegan solos a los 2,94 s sin tocar el mapa; tocar el ⓘ los vuelve a mostrar con «© OpenMapTiles © OpenStreetMap». **Sin comprobar** en el teléfono.
- **Roadmap:** nota nueva [Créditos del mapa plegados antes de lo que pide OpenStreetMap](roadmap/creditos-del-mapa.md) (Ley y tiendas, pendiente), con las tres formas de cerrarla, y su línea en [roadmap.md](roadmap.md).
- **Documentación:**
  - la [decisión 0018](decisiones/0018-hoja-de-abajo-y-un-solo-destino.md) cuenta lo de los tres segundos y que hasta cerrar el pendiente no cumple del todo;
  - [mapa-y-ubicacion.md](mapa-y-ubicacion.md) y [identidad-visual.md](identidad-visual.md#piezas) dicen cuándo se pliegan y enlazan el pendiente;
  - `CLAUDE.md` también.

## 2026-12-08 — Mapa: la hoja «¿Adónde vas?», un solo destino y los créditos plegables

El dueño pidió, con capturas de Waze, una hoja abajo deslizable con «¿Adónde vas?», sacar las paradas («lo consideraremos a futuro»), que mantener apretado el mapa ofrezca una sola opción, «Ir hacia», y después la ruta solo en moto. También pidió que la hoja tapara la línea de los créditos, y después que la tapara apenas. Eso no se hizo: un crédito tapado a medias no se lee y no cumple la licencia de OpenStreetMap. En su lugar, los créditos se pliegan en un botón ⓘ, como permite su guía. Por qué y qué se eligió: [decisión 0018](decisiones/0018-hoja-de-abajo-y-un-solo-destino.md).

- **La hoja de abajo** (`src/components/mapa/hoja-del-mapa.tsx`, nueva):
  - pegada a la barra de pestañas, con una manija;
  - se arrastra para esconderla (queda la manija) y para mostrarla, y tocar la manija hace lo mismo;
  - el arrastre usa `usePanGesture` de react-native-gesture-handler 3, que ya estaba instalado y no se usaba, con Reanimated, en el hilo de la interfaz, y un resorte de hoja que sigue la velocidad del dedo y respeta «reducir movimiento»;
  - sube con el teclado en iOS;
  - le dice a la pantalla cuánto tapa del mapa (`onAltoVisible`).
- **Gestos en toda la app** (`src/app/_layout.tsx`): la raíz envuelve todo en `GestureHandlerRootView`, que es lo que pide react-native-gesture-handler.
- **«¿Adónde vas?»** (`src/components/mapa/buscador-de-direcciones.tsx`): el buscador pasa de arriba a la hoja, como un campo de píldora con la lupa, sin micrófono. En la web dice que se elige con un clic en el mapa.
- **Un solo destino:**
  - `src/components/mapa/panel-de-destino.tsx` (nuevo) muestra el punto elegido con una sola opción, *Ir hacia*, y el aviso de Stadia Maps; después, «Tu ubicación → destino», en moto, con el tiempo y la distancia, errores y *Probar de nuevo*;
  - se borran `panel-de-paradas.tsx` y `numero-de-parada.tsx`;
  - `src/lib/paradas.ts`: salen `agregarParada`, `quitarParada`, `moverParada` y `MAX_PARADAS`, y `Parada` ya no lleva `id`. `tramosDeLaRuta` sigue aceptando paradas intermedias, para más adelante.
- **La pantalla** (`src/app/(app)/(tabs)/mapa.tsx`):
  - el destino, «Ir hacia» y la hoja;
  - la ruta se pide al tocar *Ir hacia* (o cuando después llega tu ubicación), ya no sola 600 ms después de cada cambio;
  - `cargando` ya no es un estado: sale de si hay origen, destino, ruta y error;
  - el estado cambia recién con la respuesta;
  - la pantalla recorta lo que baja de su borde (`overflow: 'hidden'`).
- **El mapa** (`src/components/mapa/mapa-de-paradas.tsx` y `src/components/mapa/comun.ts`):
  - recibe `destino` y `yendo` en lugar de la lista de paradas;
  - marca el destino con un círculo lima con un punto en el centro;
  - va hasta una dirección buscada que quedó fuera de la vista;
  - solo une tu ubicación con el destino después de *Ir hacia* (`puntosDeLaLinea`);
  - ya no carga Archivo.
- **Créditos:**
  - `CREDITOS` (`src/lib/estilo-del-mapa.ts`) deja solo © OpenMapTiles y © OpenStreetMap, y salen OpenFreeMap y MapLibre;
  - el control de MapLibre pasa a plegable (`compact: true`): se ven al abrir el mapa y se pliegan en un ⓘ al moverlo;
  - siguen justo encima de la hoja.
- **Textos** (`src/lib/ruta.ts`, comentarios de `src/constants/theme.ts` y `src/lib/estilo-del-mapa.ts`): los mensajes de error y los comentarios hablan del destino, no de las paradas.
- **Pruebas:**
  - `src/lib/__tests__/paradas.test.ts` pierde las de la lista;
  - `src/components/mapa/__tests__/comun.test.ts` suma las de `puntosDeLaLinea`: nada antes de *Ir hacia*, recta después, nada sin ubicación y la ruta cuando llega;
  - `src/lib/__tests__/estilo-del-mapa.test.ts` pide solo los créditos de las licencias.
- **Comprobado** en la web, en modo de prueba:
  - un clic elige el punto y la hoja ofrece *Ir hacia*;
  - *Ir hacia* muestra «Tu ubicación →», en moto, y pide la ubicación;
  - arrastrar la hoja la esconde y tocar la manija la muestra;
  - los créditos dicen solo «© OpenMapTiles © OpenStreetMap», se pliegan en el ⓘ y van encima de la hoja.

  **Sin comprobar** en el teléfono: el arrastre, el teclado y el tamaño del ⓘ ([qué mirar](mapa-y-ubicacion.md#pendiente)).
- **Documentación:**
  - [decisión 0018](decisiones/0018-hoja-de-abajo-y-un-solo-destino.md) (nueva) y su línea en el [índice de decisiones](decisiones/README.md);
  - la [decisión 0016](decisiones/0016-mapa-propio-con-maplibre.md) enlaza a la 0018 en los créditos y las paradas;
  - [mapa-y-ubicacion.md](mapa-y-ubicacion.md): cómo funciona, piezas, privacidad (la ruta y el aviso de Stadia van con *Ir hacia*) y pendiente (la hoja en el teléfono, *Ir ahora* en lugar de *Iniciar*, las paradas intermedias y la calle principal de la ruta);
  - [identidad-visual.md](identidad-visual.md#piezas): el destino, la hoja, los créditos plegables y su movimiento;
  - [arquitectura.md](arquitectura.md): `GestureHandlerRootView` y los gestos;
  - [producto.md](producto.md), [modelo-de-datos.md](modelo-de-datos.md) y el [índice de la documentación](README.md);
  - [etapa 3](roadmap/etapa-3-mapa-y-ubicacion.md), [política de privacidad](roadmap/politica-de-privacidad-y-consentimiento.md) y [proveedores del mapa](roadmap/proveedores-del-mapa.md);
  - `CLAUDE.md`: la hoja, el destino único, los créditos y cuándo se pide la ruta.

## 2026-12-08 — Mapa: aspecto de app de navegación y sin la tarjeta vacía

El dueño pidió que el mapa se viera como el de Waze y mandó una captura de Caballito. Se midieron sus colores y se pasaron a nuestro estilo, sin copiar los dibujos de Waze (sus muñequitos, íconos, botones y logo). Lo de encima sigue con la identidad de MotoYa. Por qué y qué se eligió: [decisión 0017](decisiones/0017-mapa-con-aspecto-de-navegacion.md).

- **Colores del mapa** (`ColoresDelMapa` en `src/constants/theme.ts`):
  - tierra casi blanca, manzanas y edificios gris muy claro, parques y plazas verde menta, agua celeste suave;
  - calles gris claro y avenidas un gris apenas más oscuro, sin borde; autopistas gris oscuro con borde más claro;
  - nombres de calles gris oscuro, barrios gris azulado, plazas verdes y lugares gris;
  - sale `barrio` (la tierra es toda igual), salen `bordeDeCalle`, `bordeDeAvenida` y `nombreSuave`, y entran `flecha`, `nombreDeBarrio`, `nombreDeParque` y `nombreDeLugar`.
- **Estilo** (`src/lib/estilo-del-mapa.ts`):
  - solo las autopistas llevan borde;
  - las avenidas (`primary`, `secondary` y `tertiary`) van en su gris;
  - el pasto (`landcover` de clase `grass`), que es como vienen las plazas de la ciudad, va con el verde de los parques;
  - se dejó de pintar el uso del suelo de los barrios;
  - capas nuevas `flechas-de-mano-unica` (triángulos ▶ ◀ de la letra de los nombres, desde el zoom 15), `nombres-de-lugares` (solo nombre, sin ícono, de las clases de `LUGARES_CON_NOMBRE`, desde el zoom 15) y `nombres-de-parques` (en verde, desde el zoom 15);
  - los nombres de barrios crecen con el zoom;
  - el borde de la ruta usa el blanco del halo, porque las calles ya no son blancas;
  - `deClase` devuelve una expresión, para combinarla con `all`.
- **Sin la tarjeta vacía** (`src/app/(app)/(tabs)/mapa.tsx` y `src/components/mapa/panel-de-paradas.tsx`): el dueño pidió sacar el cartel «¿A dónde vas?» que se veía sin paradas, porque molestaba. La tarjeta aparece recién con la primera parada, y sin ella el mapa no reserva lugar abajo. El aviso de que la ubicación y las paradas pasan por Stadia Maps, que estaba en ese cartel, pasa a la tarjeta con paradas: se ve en cuanto sumás la primera, antes de que salga el pedido de la ruta.
- **Pruebas** (`src/lib/__tests__/estilo-del-mapa.test.ts`):
  - casos nuevos: colores de calles, avenidas y autopistas; solo las autopistas con borde; flechas de mano única; color de cada tipo de nombre; lugares sin ícono y sin comercios; plazas en verde, también como pasto;
  - el borde blanco de la ruta;
  - deja de pedir que no haya puntos de interés.
- **Comprobado** en la web, en modo de prueba, en Caballito y al mismo zoom que la captura de Waze. Se ven las flechas, las plazas en menta, la autopista gris oscuro, los nombres de lugares y plazas, y el mapa libre sin paradas. **Sin comprobar** en el teléfono.
- **Documentación:**
  - [decisión 0017](decisiones/0017-mapa-con-aspecto-de-navegacion.md) (nueva) y su línea en el [índice de decisiones](decisiones/README.md);
  - la [decisión 0016](decisiones/0016-mapa-propio-con-maplibre.md) enlaza a la 0017 donde habla de los colores;
  - [identidad-visual.md](identidad-visual.md#piezas): el mapa nuevo, dónde van los créditos sin paradas, y sale el ejemplo de tono «Mapa sin paradas»;
  - [mapa-y-ubicacion.md](mapa-y-ubicacion.md): la tarjeta aparece con la primera parada, el aviso de Stadia y la pieza del estilo; el botón Iniciar ya no reserva el número 0017;
  - [etapa 3](roadmap/etapa-3-mapa-y-ubicacion.md).

## 2026-12-06 — Mapa: arreglos de la revisión final

Los arreglos que encontró la revisión final de la pestaña Mapa, que el dueño pidió dejar para este cambio ([lista que había](mapa-y-ubicacion.md#pendiente)). Cada uno tiene su prueba. El botón **Iniciar** sigue en Pendiente, para un PR propio.

- **El toque en el teléfono** (`src/components/mapa/mapa-de-paradas.tsx`, `src/components/mapa/comun.ts`): un toque simple sumaba una parada y mantener apretado no hacía nada, porque el mapa decidía si estaba en el teléfono al cargar el archivo, antes de que Expo definiera `EXPO_DOM_HOST_OS`. Ahora lo pregunta `enElTelefono()` dentro del efecto.
- **La cámara en el teléfono**: Expo manda las propiedades de nuevo en cada render, con listas nuevas aunque sean iguales, y el mapa volvía a encuadrar la ruta cada vez que te movías y rehacía las paradas. Ahora las paradas, la ruta y tu ubicación pasan por `useMismoContenido`, que compara el contenido con `mismoContenido` (`comun.ts`).
- **El encuadre de la ruta**: el margen de la tarjeta y el encuadre iban en dos pasos, y la ruta quedaba cortada cuando la tarjeta crecía al llegar la ruta. Ahora `encuadrar` (`comun.ts`) pone el margen y encuadra en un solo paso, y vuelve a encuadrar si la tarjeta cambia de alto.
- **Los créditos de los datos**: van fijos en el estilo (`CREDITOS` en `src/lib/estilo-del-mapa.ts`: OpenFreeMap, © OpenMapTiles y © OpenStreetMap con el enlace a sus derechos) y en el control del mapa, así se ven también sin conexión, como pide la licencia ODbL. Van justo encima de la tarjeta, donde no los tapa ni ella ni el círculo de la barra. En el teléfono, tocar un enlace lo abre en el navegador del sistema (`onAbrirEnlace` en `comun.ts` y `mapa.tsx`, con `expo-web-browser`, solo páginas `https`): leyendo el código de la vista web de Expo, en el iPhone no pasaba nada y en Android la página se cargaba encima del mapa.
- **Menores:**
  - Dos pedidos de ruta ya no se cruzan cuando llega tu ubicación: `crearTurnos` (`src/lib/ruta.ts`) numera los pedidos y solo vale la respuesta del último (`src/app/(app)/(tabs)/mapa.tsx`).
  - En la web, el doble clic solo acerca el mapa: `crearClicSimple` (`src/lib/clic-simple.ts`, nuevo) espera 300 ms antes de sumar la parada de un clic.
  - La función `calcular-ruta` corta el pedido a Stadia si no termina de contestar en 10 s: `pedirAStadia` en `supabase/functions/calcular-ruta/ruta.ts`, que usa `index.ts`. En el registro de la función, «sin respuesta» en lugar de «sin conexión». Antes de tocarla se comparó la publicada con la del repositorio, con el conector de Supabase, y eran iguales. Con el OK del dueño, Claude la publicó con el conector (versión 6, `verify_jwt` prendido) antes de mezclar este cambio. Lo publicado es igual a estos dos archivos, y la función arranca: llamada sin sesión de usuario, contesta 401.
  - `babel-preset-expo` ~58.0.0 declarado en `devDependencies` de `package.json` (y `package-lock.json`, con npm 11), porque `babel.config.js` lo usa.
  - `src/components/mapa/numero-de-parada.tsx` usa `ThemedText`, deja la variante grande que nadie usaba (el círculo del mapa lo dibuja `mapa-de-paradas.tsx`) y tiene el comentario al día; `panel-de-paradas.tsx` ya no le pasa `chico`.
- **Herramientas:** `.claude/launch.json` suma `web-modo-de-prueba` (puerto 8083, `EXPO_NO_DOTENV=1`), para probar en el navegador de Claude sin una cuenta real.
- **Pruebas:** nuevas `src/components/mapa/__tests__/comun.test.ts` y `src/lib/__tests__/clic-simple.test.ts`; suman casos `estilo-del-mapa.test.ts` (créditos), `ruta.test.ts` (turnos), `supabase/functions/calcular-ruta/__tests__/ruta.test.ts` (pedido, error sin JSON, sin conexión y los dos cortes por tiempo) y `babel.test.ts` (el preset en `package.json`). En total, 19 archivos y 237 pruebas.
- **Comprobado** en la web, en modo de prueba: un clic suma una parada, el doble clic solo acerca, dos clics separados suman dos, los créditos se ven completos encima de la tarjeta y la siguen cuando crece, la lista muestra bien los números y la consola queda sin errores. **Sin comprobar:** todo lo del teléfono, el encuadre con una ruta por las calles y el corte de los 10 s con Stadia de verdad; la lista de qué mirar en el iPhone está en [mapa-y-ubicacion.md](mapa-y-ubicacion.md#pendiente).
- **Documentación:** [mapa-y-ubicacion.md](mapa-y-ubicacion.md) (cómo funciona, piezas, pruebas, publicar la función después de cada cambio, los dos errores arreglados y lo que queda pendiente), [etapa 3](roadmap/etapa-3-mapa-y-ubicacion.md), [desarrollo.md](desarrollo.md) (`babel-preset-expo`, `.claude/launch.json` y `CLAUDE.md`), [identidad-visual.md](identidad-visual.md#piezas) (dónde van los créditos) y `CLAUDE.md` (qué cuidar en el componente DOM y la configuración `web-modo-de-prueba`).

## 2026-12-06 — Pestaña Mapa: mapa propio, varias paradas y ruta en moto

La barra de pestañas suma **Mapa** en el medio, con un círculo más grande que sobresale. Muestra tu ubicación en un mapa propio y siempre claro, deja elegir una o varias paradas en orden (la última es el destino) y traza sola la ruta en moto por las calles. Es el primer paso de la [etapa 3](roadmap/etapa-3-mapa-y-ubicacion.md). Cómo funciona y cómo se configura: [mapa-y-ubicacion.md](mapa-y-ubicacion.md). Por qué así: [decisión 0016](decisiones/0016-mapa-propio-con-maplibre.md).

La primera versión de este cambio usaba Google Maps ([decisión 0015](decisiones/0015-mapa-con-google-maps.md), ahora «Reemplazada por 0016»). Antes de mezclarla se vio que Google no deja mostrar su ruta sobre un mapa que no sea de Google, y el dueño eligió un mapa propio con rutas abiertas, que además se ve en el iPhone con Expo Go. Nada de Google Maps llega a `main`: ni sus dependencias, ni un `app.config.ts`, ni sus variables, ni su secreto. En la primera prueba en el iPhone el mapa se veía muy oscuro, y el dueño pidió que fuera claro y que la ruta se viera por las calles al elegir las paradas: así quedó.

- **Barra de pestañas** (`src/app/(app)/(tabs)/_layout.tsx`): pestaña `mapa` entre Market y Viajes, con su propio botón, `BotonMapa` (`src/components/boton-mapa.tsx`, nuevo): círculo de 56 px con un aro de 4 px del color de la barra, verde y lima cuando estás en el mapa, que se achica al tocarlo.
- **Pantalla** (`src/app/(app)/(tabs)/mapa.tsx`, nueva): pide la ruta sola, 600 ms después del último cambio de paradas o cuando llega tu ubicación por primera vez, nunca porque te muevas, y ofrece *Probar de nuevo* si falla. En modo de prueba las paradas se unen con una línea punteada recta. Oculta con `LogBox.ignoreLogs` solo el aviso «Unable to find the 'DomWebView' view with tag…», un error conocido de Expo 58 ([expo/expo#52503](https://github.com/expo/expo/issues/52503) y [#54028](https://github.com/expo/expo/issues/54028)) que no afecta al mapa. Sus piezas, en `src/components/mapa/` (nuevas):
  - `mapa-de-paradas.tsx`: el mapa, un componente DOM de Expo con MapLibre. Es el mismo archivo en la web y, dentro de una vista web, en el teléfono, también en Expo Go. Se suma una parada manteniendo apretado medio segundo en el teléfono, o con un clic en la web. Los créditos de las calles quedan siempre a la vista.
  - `panel-de-paradas.tsx`: la tarjeta de abajo, con las paradas en orden (subir, bajar, quitar y *Borrar todo*), «Trazando la ruta por las calles…», la distancia y el tiempo, el aviso de que la ruta en moto de Stadia está en prueba y, antes de la primera parada, que la ubicación y las paradas pasan por Stadia Maps.
  - `buscador-de-direcciones.tsx`: buscar una dirección con el buscador del sistema, solo en el teléfono.
  - `numero-de-parada.tsx` y `comun.ts`: el círculo con el número de la lista y lo que comparten la pantalla y el mapa.
- **Estilo del mapa** (`src/lib/estilo-del-mapa.ts`, nuevo): el estilo de MapLibre hecho desde cero sobre las calles de OpenFreeMap (OpenMapTiles). Es siempre claro, aunque el teléfono esté en oscuro, con colores de mapa propios (`ColoresDelMapa` en `src/constants/theme.ts`: tierra clara, agua celeste, parques verdes, calles blancas, avenidas amarillas, autopistas naranjas y trenes) y nombres en castellano cuando OpenStreetMap los tiene. Lleva adentro la línea de la ruta (5 px sobre un borde blanco de 9 px) y tu ubicación.
- **Ubicación** (`src/hooks/use-ubicacion.ts`, nuevo): permiso «mientras usás la app» y seguimiento solo con la pestaña a la vista. Antes del cartel del sistema, la pantalla muestra **Usá tu ubicación** con para qué se usa y que no se guarda.
- **Lógica sin pantalla** (nueva, con pruebas):
  - `src/lib/paradas.ts`: sumar (hasta 10), quitar y mover paradas, y armar los tramos y el encuadre de la ruta (`encuadreDeLaRuta`).
  - `src/lib/direcciones.ts`: buscar una dirección (en la Argentina si no se dice el país) y nombrar un punto («Av. Colón 1234, Córdoba»).
  - `src/lib/ruta.ts`: pide la ruta a la función de Supabase y traduce sus errores. Distingue «no hay camino» de «la función no está publicada o no tiene la clave» por el código que manda la función. `hayRutaPorLasCalles` dice si hay Supabase.
  - `src/lib/toque-largo.ts`: reconoce el toque largo en el mapa del teléfono (medio segundo, con un dedo y sin moverse más de 10 px).
  - `src/lib/formato.ts`: `formatearDistancia` («850 m», «12,3 km»; 999,6 m ya es «1 km») y `formatearDuracion` («25 min», «1 h 20 min»).
- **Función de Supabase `calcular-ruta`** (`supabase/functions/calcular-ruta/`, nueva y publicada): solo atiende a quien tiene sesión, le pide la ruta a Stadia Maps (Valhalla, perfil `motorcycle`, servidores de la Unión Europea) con la clave del secreto `STADIA_MAPS_API_KEY` y devuelve el camino, la distancia y el tiempo. `ruta.ts` revisa el pedido y arma y lee lo de Stadia (la línea viene codificada con 6 decimales; cinco códigos de Valhalla quieren decir que no hay camino). `index.ts` corre en Deno.
- **Íconos** (`src/components/ui/icon.tsx`): `mapa`, `ruta`, `miUbicacion`, `subir` y `bajar`.
- **Dependencias** (con `npx expo install`, `package-lock.json` con npm 11): `maplibre-gl` ^5.24.1 (la 6 carga una parte desde un archivo aparte que el empaquetador de Expo no sirve) y `expo-location` ~58.0.24. La app no lleva ninguna clave del mapa.
- **Configuración:**
  - `app.json`: el complemento de `expo-location` con el texto del permiso, sin «siempre» ni movimiento.
  - `babel.config.js`, nuevo: el preset de Expo para todo, menos para el archivo de MapLibre. En los componentes DOM, el preset pasa también `node_modules` a JavaScript viejo y suma funciones auxiliares arriba de cada archivo. MapLibre arma sus hilos de trabajo copiando sus propias funciones como texto, sin esas auxiliares, y en el iPhone los hilos se caían («Can't find variable: _wrapNativeSuper», `DOM ERROR null` en la terminal) y no se dibujaban las calles. El patrón va como función y no como RegExp porque Expo carga la configuración sin nombre de archivo para armar su caché, y con una RegExp Metro no arrancaba.
  - `tsconfig.json` y `eslint.config.js`: dejan afuera los `index.ts` de `supabase/functions/`, que corren en Deno.
  - `src/types/tipos-de-expo.d.ts`, nuevo: trae los tipos globales de Expo, entre ellos los de los `import` de CSS como el de MapLibre. Sin él, `npm run typecheck` fallaba en CI, donde no está el `expo-env.d.ts` que genera `expo start`.
- **Privacidad** (Ley 25.326, ISO/IEC 27701 y control 5.34): la ubicación, las paradas y la ruta viven solo en memoria, no van al teléfono ni a la base de Supabase. Para la ruta, las coordenadas pasan por Stadia Maps, a través de la función, que no guarda nada y en sus registros solo escribe el código de respuesta; la tarjeta lo avisa antes de la primera parada. OpenFreeMap ve la zona del mapa que se mira. La clave de Stadia queda en el servidor (controles 8.24 y 5.23). La política de privacidad tiene que contarlo ([nota del roadmap](roadmap/politica-de-privacidad-y-consentimiento.md)).
- **Pruebas:** nuevas `src/lib/__tests__/paradas.test.ts`, `direcciones.test.ts`, `ruta.test.ts`, `estilo-del-mapa.test.ts` y `toque-largo.test.ts`, `src/components/mapa/__tests__/babel.test.ts` (la primera de `src/components/`) y `supabase/functions/calcular-ruta/__tests__/ruta.test.ts`; `formato.test.ts` suma distancia y duración. En total, con lo que ya estaba en `main`, 17 archivos y 219 pruebas.
- **Comprobado:** en la web, el círculo del medio que sobresale y pasa a lima, el mapa claro con calles y nombres, paradas con un clic, la ruta por las calles con la función publicada (10,6 km · 11 min), un solo pedido para tres paradas seguidas y, sin conexión, el fondo sin romperse. En el iPhone del dueño con Expo Go, el mapa con sus calles. **Sin comprobar:** en el iPhone, el toque largo, la ruta por las calles y la fluidez en un teléfono de gama media. **Mezclado con arreglos pendientes:** la revisión final de toda la rama encontró que en el teléfono un toque simple suma una parada (el toque largo nunca se activa), que la cámara vuelve a encuadrar la ruta cada vez que te movés y que los créditos pueden quedar tapados, más algunos menores. El dueño pidió mezclar así y hacerlos en el próximo cambio: la lista está en [mapa-y-ubicacion.md](mapa-y-ubicacion.md#pendiente).
- **Documentación:**
  - [mapa-y-ubicacion.md](mapa-y-ubicacion.md), nueva: cómo funciona, piezas, privacidad, los pasos para la cuenta de Stadia, la función de Supabase y Expo, los errores conocidos y, en Pendiente, los arreglos de la revisión final y el botón **Iniciar** que pidió el dueño (recorrido en tiempo real, con el mapa en perspectiva que gira con vos), con el camino acordado. Sumada al [índice](README.md).
  - [Decisión 0016](decisiones/0016-mapa-propio-con-maplibre.md), nueva y aceptada, y la [0015](decisiones/0015-mapa-con-google-maps.md), que queda como «Reemplazada por 0016» para que conste por qué se dejó Google; las dos en [decisiones/README.md](decisiones/README.md) (la 0013 y la 0014 ya estaban tomadas).
  - [validaciones.md](validaciones.md#formatos-de-presentación): la distancia y la duración de una ruta.
  - [producto.md](producto.md): la sección Mapa y la ubicación en Privacidad. [modelo-de-datos.md](modelo-de-datos.md#privacidad): las paradas no se guardan.
  - [arquitectura.md](arquitectura.md): tecnología (MapLibre, OpenFreeMap y Stadia Maps), carpetas, la función `calcular-ruta` y el botón de la barra.
  - [desarrollo.md](desarrollo.md): las dependencias nuevas, el secreto `STADIA_MAPS_API_KEY`, las pruebas de `src/components/mapa` y de `supabase/functions`, y `app.json`, `babel.config.js`, `tsconfig.json` y `eslint.config.js` en la tabla de configuración.
  - [identidad-visual.md](identidad-visual.md): piezas nuevas (botón del mapa, número de parada y mapa siempre claro), su movimiento y dos textos nuevos en el tono.
  - Roadmap: la [etapa 3](roadmap/etapa-3-mapa-y-ubicacion.md) pasa a **En curso**, con la función publicada, y suma los arreglos de la revisión y el botón **Iniciar**; notas nuevas [Proveedores del mapa](roadmap/proveedores-del-mapa.md) (Seguridad técnica, Pendiente: plan, alertas, un límite de pedidos por persona, inventario y respaldo) y [Condiciones del buscador de direcciones](roadmap/condiciones-del-buscador.md) (Ley y tiendas, Pendiente); la de [política de privacidad](roadmap/politica-de-privacidad-y-consentimiento.md) suma la ubicación y los proveedores del mapa. Actualizado [roadmap.md](roadmap.md).
  - `CLAUDE.md`: la pestaña Mapa (mapa propio, Stadia y `babel.config.js`) y las pruebas de `src/components/mapa` y de las funciones de Supabase. `README.md` de la raíz: la sección Mapa y la etapa 3.

## 2026-12-06 — Isla dinámica: el pedido que llevás, en el iPhone

Quien lleva un viaje o un paquete lo ve en la isla dinámica del iPhone y en la pantalla bloqueada, como una Live Activity ([decisión 0014](decisiones/0014-isla-dinamica-con-expo-widgets.md)). Los iPhone sin isla lo muestran solo en la pantalla bloqueada. Queda todo listo para compilar la app de prueba propia, que hace falta para verla: Expo Go no la trae.

- **Isla dinámica:**
  - `src/widgets/viaje-en-curso.tsx`, nuevo: el diseño de la Live Activity `ViajeEnCurso` con las piezas de SwiftUI de `@expo/ui`. Tiene la pantalla bloqueada, la isla cerrada, la compartida y la abierta, con la paleta oscura y el ícono en un círculo lima.
  - `src/lib/viaje-en-curso.ts`, nuevo:
    - `viajeEnCurso` elige el pedido que estás llevando;
    - `datosDeLaIsla` arma lo que se muestra: solo el primer nombre, el destino y el precio;
    - `islaDisponible` y `mostrarEnLaIsla` la prenden, la actualizan o la apagan. Cargan `expo-widgets` con `import()`, solo en iOS y solo si está el módulo nativo, así Expo Go, Android y la web no se caen.
  - `src/hooks/use-viaje-en-la-isla.ts`, nuevo, y el diseño raíz (`src/app/_layout.tsx`) lo llama. La isla aparece al aceptar un pedido y se apaga al terminarlo o al cerrar sesión. Espera a que carguen los datos guardados, para no apagar un viaje que sigue.
  - `src/lib/__tests__/viaje-en-curso.test.ts`, nuevo: seis pruebas, entre ellas una que verifica que el apellido no llega a la isla.
- **Pedidos terminados:**
  - El estado `terminado` (`src/types/models.ts`) y la acción `terminarPedido` (`src/store/app-store.ts`): solo quien lleva el pedido lo termina, y solo si estaba `aceptado`. Tiene prueba nueva en `src/store/__tests__/app-store.test.ts`.
  - En Viajes → Llevar (`src/app/(app)/(tabs)/viajes.tsx`), un pedido aceptado tiene «Abrir chat», ahora secundario, y «Llegamos» o «Lo entregué», que vibra.
  - La etiqueta de estado (`src/components/pedido-card.tsx`) dice «Llegó» o «Entregado».
- **Dependencia:** `expo-widgets` ~58.0.31, con `npx expo install` y npm 11. Sin vulnerabilidades. `expo-dev-client` se instala recién con la primera compilación, porque instalado hace que `npx expo start` deje de abrir Expo Go.
- **Configuración:**
  - `app.json`: el identificador `com.motosargentina.app` en iOS (`bundleIdentifier`) y en Android (`package`), elegido por el dueño a partir del dominio del proyecto ([decisión 0013](decisiones/0013-dominio-motosargentina-com.md)). También el complemento de `expo-widgets`.
  - `eas.json`, nuevo, con los perfiles `development`, `preview` y `production`.
- **Comprobado:**
  - En la web, a 390 px y en oscuro, aceptar un viaje en Viajes → Llevar muestra «Llegamos», y al tocarlo queda «Llegó».
  - La app carga con `expo-widgets` instalado.
  - `npx expo config` arma la extensión (`com.motosargentina.app.ExpoWidgetsTarget`) y `npx expo-doctor` pasa sus 20 revisiones.
  - Lint, tipos, 158 pruebas y `docs:check` pasan.
  - **Falta:** ver la isla en un iPhone, que pide la cuenta paga de Apple Developer para compilar la app de prueba propia.
  - No se guarda ni se manda ningún dato nuevo.
- **Documentación:**
  - [decisión 0014](decisiones/0014-isla-dinamica-con-expo-widgets.md), nueva, y su renglón en [decisiones/README.md](decisiones/README.md).
  - [desarrollo.md](desarrollo.md#app-de-prueba-propia-development-build): sección nueva «App de prueba propia», `expo-widgets` en las dependencias, `eas.json` y el identificador en los archivos de configuración, y el renglón de `CLAUDE.md`.
  - [arquitectura.md](arquitectura.md#interfaz): `expo-widgets`, las carpetas nuevas y cómo se prende la isla.
  - [identidad-visual.md](identidad-visual.md#isla-dinámica): pieza «Isla dinámica», la etiqueta «Llegó» o «Entregado» y la vibración al terminar.
  - [modelo-de-datos.md](modelo-de-datos.md): el estado `terminado` y su regla.
  - [producto.md](producto.md): terminar pedidos y la isla.
  - [Etapa 4](roadmap/etapa-4-notificaciones-push.md) pasa a «En curso», con lo hecho y lo que falta, también en [roadmap.md](roadmap.md).
  - `CLAUDE.md`: los comandos de la app de prueba propia, la regla de no importar `expo-widgets` directo y la regla de los pedidos terminados.

## 2026-12-06 — Dominio motosargentina.com

El proyecto tiene dominio propio. El porqué está en la [decisión 0013](decisiones/0013-dominio-motosargentina-com.md).

- **Dominio:** `motosargentina.com`, registrado el 2026-12-06 en Hostinger, por un año (vence el 2027-12-06).
  - Antes se consultaron 165 nombres `.com` en el registro de Verisign (RDAP).
  - `motoya.com` y `motoya.com.ar` están tomados.
- **Correo:** la casilla `no-reply@motosargentina.com`, en Hostinger, para mandar los mails de la app. Todavía no está cargada en Supabase.
- **Cómo quedó:** comprobado en el registro (RDAP) y en el DNS público:
  - el bloqueo de transferencia está activo;
  - DNSSEC está apagado;
  - el SPF termina en `~all`;
  - el DMARC está en `p=none`;
  - no se encontró DKIM.
- **ISO/IEC 27001 y 27701:** Hostinger es un proveedor nuevo, y el dominio y el correo son activos nuevos (controles 5.9 y 5.19 a 5.22).
  - Lo que falta para protegerlos está en una nota nueva del roadmap, [Dominio y correo protegidos](roadmap/dominio-y-correo-protegidos.md).
  - Este cambio no toca el código de la app.
- **Documentos:**
  - Nuevos: la decisión 0013 y la nota del roadmap.
  - Actualizados:
    - [roadmap.md](roadmap.md) y [decisiones/README.md](decisiones/README.md): los índices;
    - [cuentas-y-login.md](cuentas-y-login.md): la casilla para el SMTP de Supabase, en el paso 5 y en los pendientes.

## 2026-12-06 — Formularios del registro: «¿Tenés moto?» nuevo, animaciones y sugerencias de moto

Los formularios del registro se veían raros, sobre todo «¿Tenés moto?», que se contestaba con dos chips chicos. Ahora la pregunta tiene dos opciones grandes, los pasos y las respuestas se animan según la [identidad visual](identidad-visual.md#movimiento), la marca y el modelo se sugieren y se completan solos, y se arreglaron defectos que se vieron al recorrer el registro en la web.

- **Pieza nueva, Opción** (`src/components/ui/opcion.tsx`): tarjeta grande con ícono, título, una frase y un círculo para marcar. Elegida, el borde y el círculo pasan a verde y aparece el punto. Se achica al tocarla (`usePresion`) y se lee como «radio» en los lectores de pantalla. Ícono nuevo `aPie` (una persona caminando) en `src/components/ui/icon.tsx`.
- **«¿Tenés moto?»** (`src/components/pregunta-moto.tsx`): «Sí, tengo moto» y «Todavía no» como opciones, cada una con lo que pasa si la elegís; el texto de «¡No hay problema!…» pasó a la frase de «Todavía no», sin el signo de exclamación. Los datos de la moto aparecen con una animación y se van con otra. Si se quiere seguir sin contestar aparece «Elegí si tenés moto o todavía no.» (`validarTieneMoto`, nueva en `src/lib/validacion.ts`), en vez de dejar el botón apagado sin explicar por qué: en el registro («Siguiente») y en `completar-perfil` («Guardar y entrar»). `editar-moto`, que tenía la misma pregunta con chips, ahora usa esta pieza.
- **Marca y modelo** (`src/components/moto-form.tsx`): las marcas van en una sola fila que se desliza de costado y llega hasta los bordes de la pantalla; debajo del modelo aparece otra fila con los modelos de la marca elegida. Mientras escribís, las filas muestran lo que coincide y, si queda una sola opción, el campo se completa solo (desde 2 letras y nunca al borrar). La elegida va primera.
  - `src/data/motos.ts`, nuevo: 24 marcas con sus modelos, primero los más patentados según los rankings de ACARA publicados por [La Capital](https://www.lacapital.com.ar/motores/las-ventas-motos-siguen-creciendo-los-modelos-mas-vendidos-del-ano-n10205357.html/amp), [Parabrisas](https://parabrisas.perfil.com/noticias/novedades/la-gilera-smash-fue-la-moto-mas-vendida-de-argentina-en-2025.phtml) e [iProfesional](https://www.iprofesional.com/autos/422036-cuales-son-las-motos-mas-vendidas-en-argentina-2025). Reemplaza la lista `MARCAS_POPULARES`.
  - `src/lib/sugerencias.ts`, nuevo, y sus pruebas en `src/lib/__tests__/sugerencias.test.ts`: `normalizarBusqueda`, `coincide`, `modelosDe`, `sugerir` y `autocompletar`.
  - Los ejemplos de año y patente dicen «Ej.: 2021» y «Ej.: A123BCD», como los demás campos: antes parecían datos ya cargados.
- **Animaciones** (Reanimated, curva que frena al llegar):
  - `src/constants/movimiento.ts`, nuevo: la curva y las animaciones de entrada y salida.
  - Registro (`src/app/(auth)/registro.tsx`): cada paso entra desde la derecha al avanzar y desde la izquierda al volver; la barra del indicador se llena en 250 ms.
  - Los errores de los campos y de la pregunta aparecen con un fundido.
  - Las transiciones de estilo (opciones y barra) no se hacen si el teléfono pide reducir movimiento; las de entrada y salida ya lo respetaban.
- **Defectos arreglados:**
  - El error de un campo seguía en rojo después de corregirlo, hasta tocar el botón. Ahora se borra al editar el campo (`quitarErroresEditados`, nueva en `src/lib/validacion.ts`, con pruebas) en el registro, `completar-perfil`, `ingresar`, `recuperar-contrasena`, `nueva-contrasena` y `editar-moto`.
  - En la web, al enfocar un campo aparecía el contorno naranja del navegador encima del borde. Ahora el foco lo marca solo el borde del campo, que además engorda a 2 px (`src/components/ui/text-field.tsx`), así también se ve con un error.
  - Con un error, el aviso de privacidad del DNI y del teléfono desaparecía. Ahora el error se muestra arriba de la ayuda.
  - En modo oscuro las barras de los pasos pendientes casi no se veían: pasan de `backgroundSelected` a `borderStrong`.
- **Comprobado** en la web a 390 px, en claro y en oscuro: los cuatro pasos del registro, los errores que se borran, las animaciones (duración y curva medidas en el navegador), las sugerencias y el autocompletado («ya» → Yamaha, «xtz 2» → XTZ 250) y «Mi moto». Probado y aprobado por el dueño en un iPhone con Expo Go. No cambia qué datos personales se piden ni dónde se guardan.
- **Documentación:**
  - [identidad-visual.md](identidad-visual.md): piezas nuevas (opción, sugerencias, indicador de pasos), el campo de texto con error y ayuda y el foco de 2 px, el uso de `borderStrong` y `backgroundSelected`, y el movimiento de los pasos, las opciones, lo que aparece por una respuesta y los errores.
  - [validaciones.md](validaciones.md): «¿Tenés moto?», cuándo se borran los errores y una sección nueva sobre las sugerencias de marca y modelo.
  - [producto.md](producto.md) y [arquitectura.md](arquitectura.md): las sugerencias, los archivos nuevos y cómo se anima.
  - `CLAUDE.md` y [desarrollo.md](desarrollo.md#agentes-de-ia): la pieza `opcion`, cómo se anima con Reanimated, `quitarErroresEditados`, `PreguntaMoto` y las sugerencias.
  - [desarrollo.md](desarrollo.md#variables-de-entorno): para probar en el teléfono una rama de una carpeta de `.claude/worktrees/`, hay que copiarle el archivo de variables y arrancar Expo desde esa carpeta; si no, el teléfono sigue viendo `main`.

## 2026-12-06 — Primer proyecto real de Supabase

La app deja de depender solo del modo de prueba: hay un proyecto de Supabase con la tabla `perfiles`, y el `.env.local` de la computadora de desarrollo apunta a él. El detalle está en [cuentas-y-login.md](cuentas-y-login.md#proyecto-actual).

- **Proyecto `MotoYa`** (organización `MotoYa`, región `us-east-1`, plan gratis), configurado desde Claude con el conector de Supabase.
  - Migración `crear_perfiles`: el contenido de `supabase/schemas/perfiles.sql`.
  - Migración `ajustar_permisos`: el proyecto les daba a `anon` y `authenticated` todos los permisos sobre `perfiles`, también `DELETE` y `TRUNCATE`. Se sacaron y quedaron solo `SELECT`, `INSERT` y `UPDATE` para `authenticated`. Además se cerró la función `rls_auto_enable()`, que Supabase crea con RLS automático y que cualquiera podía llamar desde la API.
  - Comprobado con la publishable key y sin sesión: leer `perfiles` y llamar `rls_auto_enable()` responden «permission denied», RLS automático sigue andando y el Security Advisor no muestra avisos.
  - Las cuatro direcciones de regreso, cargadas por Claude en el navegador integrado (un primer intento a mano no había quedado guardado). La cuarta, `exps://*.on.expo.app/**`, porque el túnel de Expo con SDK 58 usa `exps://….on.expo.app` y no `exp://….exp.direct`. La confirmación de mail queda prendida.
  - Supabase Auth no acepta volver a una dirección con IP (salvo `127.0.0.1`), aunque esté en la lista: con Expo Go en la red local (`exp://192.168.…`), Google y los enlaces del mail terminan en `http://localhost:3000`. Para probarlos en Expo Go hay que usar `npx expo start --tunnel` (con SDK 58 no instala nada más); está explicado en el paso 2 de [cuentas-y-login.md](cuentas-y-login.md#2-direcciones-de-regreso).
- **Ingreso con Google:** proyecto `MotoYa` en Google Cloud (ID `motoya-516915`), con la pantalla de permisos en modo de prueba, un usuario de prueba y el cliente web «MotoYa Supabase». Claude lo armó en el navegador integrado y activó Google en Supabase con el Client ID; el Client secret lo pegó a mano el dueño de la cuenta. Comprobado que Supabase manda a Google con ese cliente. El primer ingreso desde el iPhone creó la cuenta pero no volvió a la app (la regla de las IP). Con el túnel y la cuarta dirección, el ingreso salió completo en el iPhone con Expo Go: volvió a la app, pidió completar el perfil y lo guardó en `perfiles` (comprobado en Supabase solo con conteos).
- **PKCE con `S256` en el teléfono** ([decisión 0012](decisiones/0012-webcrypto-con-expo-crypto-para-pkce.md)): en el teléfono no hay `crypto` global, así que supabase-js armaba el verificador del PKCE con `Math.random()` y lo mandaba sin hash (`plain`); se veía en los registros de Supabase.
  - `src/lib/cripto-web.ts`, nuevo: `completarCriptoWeb()` completa `crypto.getRandomValues` y `crypto.subtle.digest` (solo SHA) con `expo-crypto`, sin pisar lo que traiga la plataforma. Deja escrito que `getClaims()` no anda en el teléfono.
  - `src/lib/supabase.ts`: la llama antes de crear el cliente, y ya no pasa la opción `lock` (`processLock`), que supabase-js 2.120 da por vieja.
  - `src/lib/__tests__/cripto-web.test.ts`, nuevo: completa un `crypto` vacío sin pisar uno existente, `getRandomValues` llena el arreglo, el desafío `S256` del ejemplo del RFC 7636, SHA-256 de `abc`, y rechaza lo que no es SHA.
  - `jest.setup.js`: el `expo-crypto` de prueba suma `CryptoDigestAlgorithm`, `digest` y `getRandomValues` con el `crypto` de Node.
  - `CLAUDE.md`: explica `cripto-web.ts`, que en el teléfono no se usa `getClaims()`, y el `expo-crypto` de prueba nuevo.
  - Comprobado en un iPhone con Expo Go: el pedido de Google llega a Supabase con `code_challenge_method=s256` y el ingreso se completa.
- **`supabase/schemas/perfiles.sql`:** antes del `grant` saca todos los permisos de `anon` y `authenticated`, así el archivo deja los mismos permisos en cualquier proyecto. Se corrige el comentario que decía que las tablas nuevas no quedan expuestas solas.
- **Documentación:**
  - [cuentas-y-login.md](cuentas-y-login.md): el paso 1 avisa de la región y explica los permisos y `rls_auto_enable()`. El paso 3 (Google) explica la pantalla de permisos, el modo de prueba y qué hacer si se pierde el secreto. El paso 2 suma `exps://*.on.expo.app/**`, avisa que las direcciones de Expo Go no van en producción, explica el túnel de SDK 58 y ya no dice que hace falta `@expo/ngrok`. Sección nueva *Proyecto actual*, con lo hecho y comprobado. Avisa que cada túnel tiene una dirección nueva y que *Recently opened* de Expo Go guarda la vieja. En *Pendiente*: publicar la app de Google antes del lanzamiento. La tabla de piezas suma `cripto-web.ts`.
  - [arquitectura.md](arquitectura.md) y [desarrollo.md](desarrollo.md): `expo-crypto` también da lo que usa el PKCE, y el `expo-crypto` de prueba de `jest.setup.js` hace SHA y `getRandomValues`.
  - [Decisión 0012](decisiones/0012-webcrypto-con-expo-crypto-para-pkce.md), nueva, sumada a [decisiones/README.md](decisiones/README.md).
  - [desarrollo.md](desarrollo.md#agentes-de-ia): el conector de Supabase de la cuenta de Claude y sus permisos.
  - Roadmap: [Región de Supabase y transferencia internacional](roadmap/region-de-supabase.md) anota que el proyecto está en EE.UU. y los dos caminos antes de cargar datos reales; [Claves de Supabase y verificación en dos pasos](roadmap/claves-y-mfa.md) suma limitar o desconectar el conector. Los dos siguen pendientes. Nota nueva, hecha: [PKCE con S256 en el teléfono](roadmap/pkce-s256.md).

## 2026-12-06 — Identidad visual «El saludo»

MotoYa deja el ícono de ejemplo de Expo y el naranja genérico, y pasa a tener identidad propia: «es de acá, entre pares». Todo junto en una sola entrega, para que la app nunca quede mitad vieja y mitad nueva. El detalle está en [identidad-visual.md](identidad-visual.md) y el porqué en la [decisión 0011](decisiones/0011-identidad-visual-el-saludo.md).

- **Ícono:** la Y de MotoYa dada vuelta, que dibuja el saludo motoquero de dos dedos hacia abajo, en lima sobre verde taller.
  - `scripts/generar-iconos.ts`, nuevo, se corre con `npm run iconos`. Define el dibujo y genera `icon.png`, el frente y el monocromo de Android, la pantalla de carga, el favicon, el ícono de iOS (`assets/expo.icon/icon.json` y `Assets/saludo.svg`) y el SVG de `assets/marca/` (`icono.svg` y `simbolo.svg`).
  - Se borran las piezas del ícono de ejemplo: `assets/expo.icon/Assets/expo-symbol 2.svg`, `assets/expo.icon/Assets/grid.png` y `assets/images/android-icon-background.png`.
  - `app.json`: el fondo del ícono de Android y de la pantalla de carga pasa a verde `#0F6B45`, ya no usa `backgroundImage` y la Y de la pantalla de carga mide 120 en vez de 76.
- **Colores** (`src/constants/theme.ts`): papel de boleta y tinta en claro, asfalto y tiza en oscuro, verde taller para hacer y lima chaleco para mirar.
  - Claves nuevas: `accent`, `onAccent` y `borderStrong`.
  - Los campos de texto y el buscador del Market pasan a tener un borde de 3:1 o más (antes, 1,25:1).
- **Letra:** Archivo, de Omnibus-Type (Buenos Aires), en cinco cortes fijos en `assets/fonts/` con su licencia (`OFL.txt`).
  - Bajados de la descarga oficial de Google Fonts; sus huellas SHA-256 están en [desarrollo.md](desarrollo.md#íconos-y-fuentes).
  - La constante `Fuentes` nombra cada corte. `src/app/_layout.tsx` los carga con `useFonts` antes de sacar la pantalla de carga; si fallan, sigue con la letra del sistema. El tema de navegación usa los mismos cortes.
  - `ThemedText` tiene la escala nueva y un tipo nuevo, `price`, para los precios. Las piezas, las pestañas, los encabezados y los campos dejan `fontWeight` y usan `fontFamily`.
- **Logotipo:** `src/components/logotipo.tsx`, nuevo. «motoya» en minúscula, en Archivo semiexpandida; va en el encabezado del muro y en la bienvenida.
- **Pantallas y piezas:**
  - **Bienvenida:** rediseñada con el ícono, el logotipo grande, la frase, una línea por sección y los botones abajo.
  - **Pestañas:** la activa lleva el ícono sobre una píldora lima, y la barra es más alta para que entre.
  - **Botón:** 46 de alto, con 16 de margen a los costados, y se achica al tocarlo.
  - **Chip:** elegido, se invierte como un cartel pintado, y también se achica al tocarlo.
  - **Estado vacío:** el ícono va en un círculo y el título más grande.
  - **Avatares:** colores de la calle, todos con 6,5:1 o más.
  - **«Buscando moto»:** va en lima.
  - **Botón «Vender» del Market:** pierde la sombra y gana un borde del color del fondo.
- **Movimiento:** `src/hooks/use-presion.ts`, nuevo, es el achique de 120 ms al tocar. El corazón del «me gusta» late una vez al marcarlo. Con «reducir movimiento» activado no se anima.
- **Vibración:** `src/lib/vibracion.ts`, nuevo, con `expo-haptics`: un toque suave al marcar un «me gusta» y uno de éxito al aceptar un pedido. En la web no vibra.
- **Textos:**
  - «Publicar» pasa a «Subilo», en el muro y en el Market.
  - El muro vacío dice «Está tranqui el muro. Contá por dónde anduviste y arrancá la ronda.»
  - Aceptar un pedido dice «Te llevo» si es un viaje y «Lo llevo» si es un paquete.
- **Dependencias:** `expo-haptics` (módulo oficial de Expo, viene en Expo Go) y `@resvg/resvg-js` (solo de desarrollo, licencia MPL-2.0) en `package.json` y `package-lock.json`. El script nuevo `iconos` también va en `package.json`.
- **Pruebas:** 8 nuevas en `scripts/__tests__/generar-iconos.test.ts`.
- **Cómo se probó:** con la versión web en el navegador integrado, en claro y en oscuro:
  - se recorrieron la bienvenida, el registro completo, el muro (con un «me gusta»), el Market y los pedidos para llevar;
  - no hubo errores en la consola;
  - los contrastes se midieron con la fórmula de WCAG 2.1.

  No se probó en un teléfono: falta ver la vibración, la pantalla de carga y el ícono de Android y de iOS.
- **ISO/IEC 27001 y 27701:** las dependencias y las fuentes nuevas quedan registradas, con su origen, su licencia y la huella de cada fuente (control 8.30 y proveedores, 5.19–5.23). Este cambio no junta ni muestra datos personales nuevos.
- **Documentos:**
  - Nuevos: [identidad-visual.md](identidad-visual.md) y la [decisión 0011](decisiones/0011-identidad-visual-el-saludo.md).
  - Actualizados:
    - [arquitectura.md](arquitectura.md): tecnología, estructura de carpetas e interfaz;
    - [desarrollo.md](desarrollo.md): dependencias, la sección nueva *Íconos y fuentes*, `app.json` y `CLAUDE.md`;
    - [README.md](README.md) y [decisiones/README.md](decisiones/README.md): los índices.
  - `CLAUDE.md` suma el comando `npm run iconos`, la carga de fuentes del diseño raíz y las reglas de la identidad visual.

## 2026-12-06 — Diagramas del modelo de datos

- **[modelo-de-datos.md](modelo-de-datos.md), sección nueva *Cómo se relacionan*:** tres diagramas de entidad y relación en Mermaid, uno por área:
  - perfil y publicaciones;
  - amistades y chats;
  - market y pedidos.
- **Qué muestran:** cada entidad de `src/types/models.ts` con sus campos, qué campo guarda el id de otra (`FK`) y cuántos puede haber de cada lado de cada relación.
  - Marcan como **privado** el DNI, el teléfono, el mail y la patente, los datos que nunca pasan a `PerfilPublico`. Así el diagrama también ayuda a identificar los datos personales que guarda la app (control 5.34 de ISO/IEC 27001 y los de privacidad de ISO/IEC 27701).
  - Una tabla corta explica cómo leer las puntas de las líneas.
  - Una nota aclara qué va dentro de otra entidad y qué está hoy en Supabase.
- **Por qué tres diagramas y no uno:** con las nueve entidades juntas, Mermaid las pone en una sola fila de más de 2000 px. GitHub y Obsidian la achican hasta que no se lee. Partido, ninguno pasa de unos 1000 px de ancho.
- **Cómo se probó:** se dibujaron con Mermaid 10 y 11. Ninguno dio error, y no hay etiquetas encimadas entre sí ni sobre las cajas. También se comprobó que el texto del documento es idéntico al que se probó.
- **Documentos:** actualizado [README.md](README.md): el índice dice que `modelo-de-datos.md` tiene los diagramas.

## 2026-12-06 — Revisión automática de la documentación

- **`scripts/verificar-docs.ts`, nuevo**, se corre con `npm run docs:check`. Revisa `docs/` y avisa con archivo y renglón:
  - enlaces relativos rotos y anclas que no coinciden con ningún título (con el formato de GitHub);
  - sintaxis que solo entiende Obsidian fuera del código: `[[…]]`, `![[…]]`, `==…==` y `%%…%%`;
  - frontmatter que no es `clave: valor`, y tipos de nota desconocidos;
  - decisiones con `estado` o `fecha` inválidos, con el número repetido o que no figuran en `decisiones/README.md`;
  - notas del roadmap (`tipo: roadmap`) fuera de `roadmap/`, con propiedades inválidas, con el `orden` repetido o cuyo estado no coincide con el de `roadmap.md`. Se activa sola cuando existan esas notas.
- **Pruebas:** 18 nuevas, en `scripts/__tests__/verificar-docs.test.ts`. Usan documentos armados en memoria y cubren cada regla, en el caso bueno y en los que tienen que fallar.
- **Revisión automática (CI):** `.github/workflows/ci.yml` suma el paso `npm run docs:check`, dentro del mismo job *Lint, tipos y pruebas*. Ese job es el que exige la protección de `main`, así que el chequeo pasa a ser obligatorio sin tocar la protección.
- **`package.json`:**
  - script nuevo `docs:check`;
  - `npm run format` también formatea `scripts/`.
- **[README.md](README.md):** *Cómo mantener esta carpeta* suma el chequeo.
- **Se apoya en la entrega de la CLI de Obsidian.** Esa entrega corrige el único problema que encontró el chequeo en `docs/`: el **Usar `[[Wikilinks]]`** de `README.md`.
- **`CLAUDE.md`:**
  - suma el comando y lo pide cuando cambia `docs/`;
  - aclara que el job del CI no se renombra;
  - explica qué reglas impone el chequeo;
  - indica que las pruebas importan desde `@jest/globals`.
- **Cómo se probó:**
  - lint, typecheck, las 120 pruebas, Prettier y `npm run docs:check`, sin problemas;
  - el chequeo, sobre las ramas de las entregas del diagrama de sesión y del roadmap en notas: solo marca ese `[[Wikilinks]]` viejo. Las 22 notas del roadmap coinciden con su índice, y las anclas con tilde (`#navegación`, `#qué-pasa-al-entrar`) se resuelven;
  - en una copia del roadmap en notas, con un estado cambiado, un `orden` repetido y un enlace mal escrito a propósito, detectó los cuatro problemas y terminó con error.
- **Documentos:** actualizado [desarrollo.md](desarrollo.md): pasos del CI, pruebas, configuración y qué revisa el chequeo, en *Documentación*.

## 2026-12-06 — CLI de Obsidian para consultar la documentación

- **[README.md](README.md), sección *Leerla en Obsidian*:** explica cómo activar la CLI de Obsidian (*Configuración → General → Avanzado → Interfaz de línea de comandos*). Suma tres comandos para revisar la documentación: la tabla de una base, los enlaces rotos y las propiedades de una nota. También aclara el límite: la CLI solo ve la bóveda que Obsidian tiene abierta, no los worktrees de `.claude/`.
- **Enlace roto corregido:** en la misma sección, **Usar `[[Wikilinks]]`**, el nombre de la opción de Obsidian, pasa a ir entre comillas invertidas. Obsidian lo tomaba como enlace interno a una nota "Wikilinks" que no existe. Lo encontró `obsidian unresolved` y era el único enlace roto de `docs/`.
- **`CLAUDE.md`:** si la CLI está disponible, usarla para revisar la documentación como la ve Obsidian. Incluye el mismo límite de los worktrees.
- **Cómo se probó** (con Obsidian 1.15.1):
  - `obsidian version`, `bases`, `base:query` sobre `decisiones.base` (las dos vistas), `unresolved`, `properties` y `search`;
  - el comando anda en PowerShell y en Git Bash.
- **Documentos:** actualizado [desarrollo.md](desarrollo.md), en la sección *Documentación*.

## 2026-12-06 — El roadmap, una nota por punto y tabla en Obsidian

- **Carpeta nueva `docs/roadmap/` con 22 notas**, una por punto: las 6 etapas y los 16 puntos del camino hacia la certificación ISO.
  - Cada nota lleva las propiedades `tipo: roadmap`, `grupo`, `estado` y `orden`:
    - `grupo` puede ser `Etapas`, `Ley y tiendas`, `Seguridad técnica` o `SGSI y certificación`;
    - `estado` puede ser `Hecho`, `En curso` o `Pendiente`;
    - `orden` es la posición dentro del grupo.
  - El texto de cada nota es el que ya estaba en `roadmap.md`. Los puntos con varias partes quedan en una lista.
  - Los tres puntos ISO ya hechos pasan al grupo *Seguridad técnica*.
- **Nuevo [roadmap/roadmap.base](roadmap/roadmap.base)** (Obsidian Bases) con tres vistas: *Por grupo*, *Pendiente* y *Por estado*.
- **[roadmap.md](roadmap.md) pasa a ser el índice para GitHub:**
  - las etapas, en una tabla con enlace y estado;
  - los puntos ISO, en listas con casilla agrupadas como en la base;
  - arriba, cómo se mantiene: si un punto cambia de estado, se actualizan la nota y su renglón; un punto nuevo es una nota nueva.
- **`CLAUDE.md`:**
  - explica cómo se llevan las notas del roadmap y qué propiedades usan;
  - lo que un cambio no pueda cumplir de las normas ISO se anota como nota pendiente;
  - la lista de documentos a mantener al día suma `roadmap/`.
- **Cómo se probó:** un script revisó lo siguiente, sin problemas:
  - el YAML de la base y de las 22 notas;
  - que los valores de `grupo` y `estado` sean los permitidos y que no se repita un `orden` dentro de un grupo;
  - que cada nota aparezca una sola vez en `roadmap.md`, con el mismo estado;
  - los enlaces y las anclas.

  La base no se abrió en Obsidian. Usa la misma estructura que [decisiones.base](decisiones/decisiones.base).
- **Documentos:** actualizados [README.md](README.md) (índice, *Cómo mantener esta carpeta* y *Leerla en Obsidian*) y [desarrollo.md](desarrollo.md) (fila de `CLAUDE.md`).

## 2026-12-06 — Diagrama de los estados de la sesión

- En [arquitectura.md](arquitectura.md#navegación), el esquema de texto de *Navegación* pasa a ser un diagrama `mermaid`. Muestra:
  - los estados de `useSesion` (`src/lib/sesion.ts`);
  - las dos preguntas de `procesar()`: primero la sesión y el enlace de recuperación, después el perfil;
  - los botones que cierran la sesión.
- Se suma una tabla con lo que se ve en cada estado. El esquema anterior solo mostraba `(auth)` y `(app)`. Ahora aparecen también *Completá tu perfil*, *Elegí una contraseña nueva* y *No pudimos entrar*.
- [cuentas-y-login.md](cuentas-y-login.md#qué-pasa-al-entrar) enlaza al diagrama.
- El código no cambia.
- **Cómo se probó:** el diagrama se dibujó con mermaid 10 y 11, sin errores ni etiquetas encimadas.

## 2026-12-06 — Las ramas se borran al mergear el PR

- **Regla nueva:** cada vez que se mergea un PR, se borra su rama.
- **GitHub:** se activó la opción del repositorio *Automatically delete head branches*. Desde ahora GitHub borra sola la rama de cada PR mergeado, también cuando el merge se hace desde la web. Es una opción de GitHub, no un archivo del repositorio.
- **Ramas borradas a mano** (todas mergeadas, se pueden restaurar desde su PR):
  - `claude/happy-shamir-e7005c`, del PR #6;
  - `claude/sacar-glob-7`, del PR #7;
  - `claude/normas-iso`, del PR #8.

  Se borraron en GitHub y en la copia local.
- [desarrollo.md](desarrollo.md) suma la sección *Ramas y pull requests*, con la regla y cómo borrar la copia local.
- `CLAUDE.md` suma la regla, en la parte de comandos.

## 2026-12-06 — Regla principal: cumplir las normas ISO para poder certificar

- **Regla nueva del proyecto:** toda la app tiene que cumplir ISO/IEC 27001:2022 (con la Enmienda 1:2024) e ISO/IEC 27701:2025 para poder certificar. La Ley 25.326 sigue siendo el mínimo que obliga la ley. Cada cambio se revisa contra los controles que le aplican y nunca debilita uno que ya se cumple.
- **Nuevo [informe-normas-iso.md](informe-normas-iso.md):** la investigación del 5 de diciembre sobre las normas ISO de seguridad de la información y la Ley 25.326, que hasta ahora estaba fuera del repositorio.
  - Se sumó tal como se escribió, con un título nuevo y una nota arriba.
  - La nota aclara que su recomendación de dejar la certificación para más adelante ya no rige, y que las dos deudas del código que señala se corrigieron en la decisión 0008.
- **[roadmap.md](roadmap.md)** suma el *Camino hacia la certificación ISO*, con lo hecho y lo pendiente:
  - las obligaciones de la ley y de las tiendas;
  - los controles técnicos;
  - el sistema de gestión (SGSI) y la auditoría.
- `CLAUDE.md` suma la sección *ISO compliance*: la regla, los controles del Anexo A que más pesan para la app y qué hacer cuando un cambio no puede cumplir uno.
- **Documentos:**
  - Decisión nueva: [0010](decisiones/0010-cumplir-iso-27001-y-27701.md).
  - Actualizados [README.md](README.md), que suma la regla y el informe al índice, [decisiones/README.md](decisiones/README.md) y [desarrollo.md](desarrollo.md), en la fila de `CLAUDE.md`.

## 2026-12-06 — Sin `glob` 7: se cierra la alerta de Dependabot que quedaba

- GitHub (Dependabot) seguía marcando `glob` 7.2.3 (alerta 5, GHSA-c6wh-w8c3-cv3g). Llegaba a la cobertura de Jest por `babel-plugin-istanbul` 6.1.1 y `test-exclude` 6. La [decisión 0005](decisiones/0005-overrides-de-dependencias-por-seguridad.md) la había dejado abierta porque forzar `glob` 14 rompía esa herramienta.
- `package.json` suma un override: `test-exclude@<7.0.0` pasa a `^7.0.2`. `test-exclude` 7 se usa igual que la 6 y busca archivos con `glob` 10, que los `overrides` ya llevan a la 14.0.7.
- `package-lock.json`, regenerado con npm 11:
  - se van `glob` 7.2.3 y sus dependencias (`inflight`, `once`, `wrappy`, `fs.realpath`, `path-is-absolute` y dos copias de `minimatch` 3);
  - las copias de `test-exclude` 7.0.2 que traía Jest 30 quedan en una sola.
  - Todo es de desarrollo: la app instalada no cambia.
- **Cómo se probó:**
  - `npm audit` sin vulnerabilidades;
  - lint, typecheck, las pruebas y `npx jest --coverage`;
  - `expo-doctor` (20/20);
  - un archivo pasado directamente por `babel-plugin-istanbul` 6.1.1: instrumenta los de `src/` y deja afuera las pruebas.
- `CLAUDE.md` menciona el override nuevo y la decisión 0009.
- **Documentos:**
  - Decisión nueva: [0009](decisiones/0009-test-exclude-7-sin-glob-7.md).
  - Actualizados [desarrollo.md](desarrollo.md) y [decisiones/README.md](decisiones/README.md).
  - [decisiones/0005](decisiones/0005-overrides-de-dependencias-por-seguridad.md) suma una nota.

## 2026-12-05 — Datos privados y sesión protegidos en el teléfono, DNI fuera de la cuenta

- **El perfil propio ya no se guarda en AsyncStorage.** El DNI, el teléfono, el mail y la patente van al almacenamiento seguro del sistema: Keychain en iOS y Keystore en Android, fuera de las copias de seguridad.
  - En la web van a `sessionStorage`, que se borra al cerrar la pestaña.
  - El resto de los datos de la app sigue en AsyncStorage.
  - Archivo nuevo: `src/lib/almacenamiento.ts`. El store (`src/store/app-store.ts`) lo usa para guardar.
- **La sesión de Supabase se guarda cifrada en el teléfono.** El token de acceso, el de renovación y el verificador de PKCE se cifran con AES-256-GCM (`expo-crypto`) antes de ir a AsyncStorage. La clave se genera una vez y va al almacenamiento seguro.
  - Funciona como el ejemplo de Supabase para Expo, pero con el módulo oficial de Expo en lugar de `aes-js`.
  - Está en `almacenamientoDeSesion` (`src/lib/almacenamiento.ts`), y `src/lib/supabase.ts` lo usa en Android e iOS.
  - En la web la sesión sigue en `localStorage`: no hay almacenamiento seguro y los enlaces del mail se abren en otra pestaña.
  - Si la clave se pierde o lo cifrado está dañado, se borra la sesión y hay que volver a ingresar.
- **Lo guardado por la versión anterior se pasa solo al formato nuevo** al abrir la app: el perfil sale de AsyncStorage y la sesión se cifra, sin perder datos, sin cerrar la sesión y sin cambiar la versión del store.
- **Los datos del registro se borran de la cuenta.** Con el perfil ya creado en `perfiles`, la app borra el DNI, el teléfono y la moto que quedaban en los metadatos de la cuenta de Supabase (`user_metadata.registro`). Funciones: `borrarDatosDeRegistro` en `src/lib/cuenta.ts`, llamada desde `src/lib/sesion.ts`.
  - Para las cuentas viejas que no vuelvan a entrar hay una consulta de limpieza en [cuentas-y-login.md](cuentas-y-login.md).
- **Dependencias nuevas**, con `npx expo install`: `expo-secure-store` (~58.0.3) y `expo-crypto` (~58.0.9, sin complemento).
  - `app.json` suma su complemento con `faceIDPermission: false`, porque la app no usa Face ID.
  - Actualizados `package.json` y `package-lock.json` (npm 11).
- **Pruebas:**
  - `jest.setup.js` suma una versión en memoria de `expo-secure-store` y una de `expo-crypto` que cifra con AES-GCM de verdad (el `crypto` de Node).
  - Nuevo `src/lib/__tests__/almacenamiento.test.ts`: separar y volver a juntar el perfil, descartar uno de otra cuenta, migrar lo guardado antes y verificar que el DNI, el teléfono, el mail, la patente y los tokens no queden legibles en AsyncStorage. También prueba el paso de texto a UTF-8 y una sesión dañada.
  - Los tokens de esas pruebas son textos inventados sin forma de token real: uno con forma de JWT hizo que GitGuardian lo marcara como secreto en el PR.
  - Ese aviso (incidente 42766707 de GitGuardian, en el commit `1f12ff1`) se marcó en el panel de GitGuardian como falso positivo, porque no era un secreto real. No se reescribió la historia de la rama.
- **Cómo se probó:** pruebas automáticas, typecheck, lint y `expo-doctor`, más la versión web en modo de prueba. En la web se verificó que:
  - un perfil guardado con el formato anterior se pasa al nuevo (sale de `localStorage` y va a `sessionStorage`);
  - al recargar, *Mi perfil* muestra los datos privados;
  - al cerrar sesión se borran los dos.
- **Qué no se probó:** en un teléfono (Keychain, Keystore y el cifrado nativo de `expo-crypto`) ni contra un proyecto real de Supabase, que todavía no existe. El cifrado de la sesión solo corre en el teléfono, así que por ahora lo cubren únicamente las pruebas automáticas.
- `CLAUDE.md` describe cómo se guardan el perfil y la sesión, el borrado de los datos del registro y los nuevos mocks de las pruebas.
- **Documentos:**
  - Decisión nueva: [0008](decisiones/0008-perfil-en-almacenamiento-seguro.md).
  - Actualizados [arquitectura.md](arquitectura.md), [cuentas-y-login.md](cuentas-y-login.md), [modelo-de-datos.md](modelo-de-datos.md), [desarrollo.md](desarrollo.md), [decisiones/README.md](decisiones/README.md) y [decisiones/0006](decisiones/0006-cuentas-con-supabase-auth.md), que suma una nota.

## 2026-12-05 — ¿Olvidaste tu contraseña?

- *Ingresar* suma el enlace **¿Olvidaste tu contraseña?** (solo con Supabase configurado: en modo de prueba no hay contraseñas).
- Pantalla nueva `src/app/(auth)/recuperar-contrasena.tsx`: se escribe el mail y Supabase manda un enlace. Responde siempre *"si hay una cuenta con ese mail, te mandamos un enlace"*, exista o no la cuenta; el límite de Supabase por pedidos repetidos a una misma cuenta también se responde así, porque avisarlo revelaría que la cuenta existe. Los demás errores (demasiados pedidos, mail inválido, sin conexión) se muestran en español.
- Pantalla nueva `src/app/nueva-contrasena.tsx` (*Elegí una contraseña nueva*): aparece al volver desde el enlace y no deja entrar a la app hasta guardar la contraseña (8 a 72 caracteres, con letras y números, repetida). *Cancelar* cierra la sesión del enlace y deja la contraseña de antes.
- `src/app/auth-callback.tsx` reconoce el enlace de recuperación (`tipo=recuperar`) y, si no sirve (venció, ya se usó o se abrió en otro dispositivo), muestra *No pudimos abrir el enlace* con *Pedir otro enlace*. Los regresos desde Google y desde el mail de confirmación siguen igual.
- `src/lib/sesion.ts`: estado nuevo `nueva-contrasena`. El aviso `PASSWORD_RECOVERY` de Supabase se escucha desde que se carga el archivo (en la web llega antes de que la app empiece a seguir la sesión) y, hasta elegir la contraseña, la sesión del enlace no carga el perfil ni entra a la app. Nueva `elegirContrasenaNueva`.
- `src/lib/cuenta.ts`: nuevas `pedirRecuperacion`, `errorDeRecuperacion` y `cambiarContrasena`; `direccionDeRegreso` acepta el tipo de regreso; `traducir` se exporta (para las pruebas) y traduce errores nuevos: contraseña igual a la anterior, sesión cerrada, pedido de volver a identificarse y enlace abierto en otro dispositivo (`pkce_code_verifier_not_found`).
- `src/lib/validacion.ts`: nueva `validarContrasenaNueva`; comparte con `validarCuenta` la regla de repetir la contraseña.
- `src/app/_layout.tsx`: guarda nueva para `nueva-contrasena` y **arreglo**: cada `Stack.Protected` lleva `redirectTo` cuando toca *Completá tu perfil* o *Elegí una contraseña nueva*. Sin eso, Expo Router mandaba a `auth-callback` y la navegación se repetía sin fin ("Maximum update depth exceeded"). Apareció al probar la recuperación; por el mismo motivo (Expo Router elige la pantalla libre de nombre más corto, y `auth-callback` es más corto que `completar-perfil`) también afectaba a *Completá tu perfil* (primera vez con Google), que nunca se había probado con Supabase. Con el arreglo, las dos se probaron en la web.
- `src/app/(auth)/_layout.tsx`: título *Recuperar contraseña*.
- Pruebas nuevas: `validarContrasenaNueva`, la respuesta al pedir el mail y las traducciones nuevas.
- **Qué se probó:** lint, tipos y pruebas; en la versión web, en modo de prueba (el enlace no aparece) y contra un servidor que imita a Supabase (armado solo para la prueba, no queda en el proyecto): pedir el mail (mail inválido, límite por cuenta respondido como envío, límite por pedidos mostrado), abrir el enlace hasta *Elegí una contraseña nueva*, contraseñas que no coinciden, contraseña igual a la anterior, guardar y entrar a la app, cuenta sin perfil que sigue a *Completá tu perfil*, *Cancelar*, y enlaces que no sirven (rechazado, vencido y abierto en otro navegador).
- **Qué no se probó:** con un proyecto real de Supabase (el mail de verdad, la plantilla y las direcciones de regreso con `?tipo=recuperar`) ni en el teléfono (Android, iOS ni Expo Go), donde el código se canjea en `auth-callback` y el aviso llega en ese momento.
- Documentos: [cuentas-y-login.md](cuentas-y-login.md) (cómo funciona, piezas del código, qué pasa al entrar, configuración y pendientes), [roadmap.md](roadmap.md), [arquitectura.md](arquitectura.md), [producto.md](producto.md), [validaciones.md](validaciones.md), el `README.md` del proyecto y `CLAUDE.md`. Decisión nueva: [0007](decisiones/0007-recuperar-la-contrasena.md).

## 2026-12-05 — Plantilla de variables de entorno (`.env.example`)

- Nuevo `.env.example` en la raíz: plantilla con `EXPO_PUBLIC_SUPABASE_URL` y `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` vacías y los pasos para usarla. Se copia como `.env.local` y se completa. Con los valores vacíos la app sigue en modo de prueba.
- El comentario de `src/lib/supabase.ts` ya nombraba este archivo, pero no existía: ahora sí.
- Documentos: [cuentas-y-login.md](cuentas-y-login.md) (paso 4 de la configuración), [desarrollo.md](desarrollo.md) (*Variables de entorno* y tabla de configuración) y `CLAUDE.md`.

## 2026-12-05 — Documentación completa y lista para Obsidian

- **Regla nueva:** todo cambio en el proyecto se documenta en `docs/`, sin excepciones (código, configuración, dependencias, CI, herramientas, archivos para agentes de IA y la propia documentación). Está en [README.md](README.md) y en `CLAUDE.md`.
- Nuevo [desarrollo.md](desarrollo.md): versiones de Node y npm, cómo agregar dependencias, variables de entorno, revisión automática, pruebas, archivos de configuración, editor y archivos para agentes de IA. Documenta cosas que ya existían y no estaban escritas (`AGENTS.md`, `.claude/settings.json`, `.vscode/`, el uso de npm 11 para el `package-lock.json`).
- [cuentas-y-login.md](cuentas-y-login.md) suma *Qué pasa al entrar*: cómo se decide qué pantalla ver, de dónde sale el perfil y qué pasa sin conexión o con un DNI repetido.
- Las decisiones (y la plantilla) llevan la fecha y el estado como propiedades al principio del archivo (`tipo`, `estado`, `fecha`) en lugar de viñetas. GitHub las muestra como tabla.
- Nueva [decisiones/decisiones.base](decisiones/decisiones.base): tabla de decisiones en Obsidian, con una vista agrupada por estado.
- `.obsidian/` queda fuera de git.
- Nuevo `.claude/launch.json`: le dice a Claude (app de escritorio) cómo levantar la versión web (`npm run web`, puerto 8081).
- `CLAUDE.md` suma las variables de Supabase, la revisión automática, los `overrides` de dependencias, cómo funciona la sesión (`src/lib/sesion.ts`), qué pasa al subir la versión de los datos guardados, detalles de las pruebas y las reglas de la documentación.
- Documentos: [README.md](README.md) suma *Leerla en Obsidian*, `desarrollo.md` en el índice y la regla de documentar todo; actualizados [decisiones/README.md](decisiones/README.md) y [cuentas-y-login.md](cuentas-y-login.md).

## 2026-12-05 — Revisión automática en GitHub (CI)

- Cada pull request y cada cambio en `main` corre en GitHub Actions la revisión de estilo (`npm run lint`), de tipos (`npm run typecheck`) y las pruebas (`npx jest --ci`). El archivo es `.github/workflows/ci.yml`.
- Corre con Node 24 (npm 11), la misma versión con la que se genera el `package-lock.json`: npm 10 interpreta distinto los `overrides` de `package.json`. *(Detalle agregado después: no había quedado anotado.)*

## 2026-12-05 — Cuentas reales: registro, ingreso con mail y con Google

- Se conecta **Supabase Auth**. Se puede crear una cuenta con mail y contraseña, ingresar con mail y contraseña, o **continuar con Google**.
- El registro pide **nombre completo, DNI, teléfono, mail, contraseña** y **¿tenés moto?** (si tenés: marca, modelo, año y patente), en 4 pasos con validaciones argentinas.
- La primera vez que alguien entra con Google se le pide **completar el perfil** (DNI, teléfono y moto; el nombre viene de Google).
- El perfil se guarda en la tabla `perfiles` de Supabase (`supabase/schemas/perfiles.sql`); cada persona solo puede leer y editar el suyo y un DNI no se puede repetir.
- Pantallas nuevas: ingresar, revisá tu mail, completá tu perfil y regreso desde Google o desde el mail. *Mi perfil* muestra teléfono y mail entre los datos privados.
- El nombre pasa a ser un solo campo (`nombreCompleto`). Los perfiles de prueba guardados antes se descartan.
- Sin Supabase configurado, la app sigue en **modo de prueba** (perfil solo en el teléfono).
- Se probó el registro completo en la versión web en modo de prueba. El ingreso real con Supabase y Google todavía no se probó: falta crear el proyecto (pasos en [cuentas-y-login.md](cuentas-y-login.md)).
- Documentos: nuevo [cuentas-y-login.md](cuentas-y-login.md); actualizados producto, arquitectura, modelo de datos, validaciones y roadmap. Decisión nueva: [0006](decisiones/0006-cuentas-con-supabase-auth.md).

## 2026-12-05 — Alertas de seguridad de dependencias

- GitHub marcó 4 alertas moderadas en `glob` y `minimatch` (librerías para buscar archivos por patrones). Llegan a través de Jest, ESLint y `@expo/fingerprint`; ninguna va dentro de la app instalada en el teléfono.
- Se agregan `overrides` en `package.json` para usar `glob` ^14.0.6 y `minimatch` ^11.0.8. Se cierran 3 de las 4 alertas.
- Queda abierta la de `glob` 7.2.3 (cobertura de Jest): actualizarla rompería la herramienta y el fallo no aplica a esa versión.
- Pruebas, cobertura, typecheck, lint, `@expo/fingerprint` y `expo-doctor` siguen pasando.
- Decisión nueva: [0005](decisiones/0005-overrides-de-dependencias-por-seguridad.md).

## 2026-12-05 — Carpeta de documentación

- Se crea `docs/` con el índice, producto, arquitectura, modelo de datos, validaciones, roadmap, registro de decisiones y este registro de cambios.
- Se agrega `CLAUDE.md` con la guía para trabajar en el código.

## 2026-12-05 — Base de la app (etapa 0)

- App comunitaria con Expo SDK 58, Expo Router y TypeScript, para Android, iOS y web.
- Registro en 3 pasos (nombre, apellido, DNI y moto) con validaciones para formatos argentinos.
- Muro con publicaciones, me gusta, comentarios y reposts.
- Perfiles públicos (sin DNI ni patente) y solicitudes de amistad.
- Marketplace entre personas con búsqueda, categorías y publicación.
- Chats directos y grupos.
- Pedidos de viajes y envíos que acepta quien tiene moto.
- Tema claro y oscuro; pruebas con Jest, ESLint y Prettier.
- Todo funciona con datos de prueba guardados en el teléfono; todavía no hay servidor.
