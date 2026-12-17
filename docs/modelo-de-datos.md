---
area: Ingeniería
clase: Guía
---
# Modelo de datos

Los tipos principales del cliente están en [models.ts](../src/types/models.ts). En modo conectado, Supabase es la fuente de los datos de comunidad y los módulos de [acceso a datos](../src/lib/datos/) traducen las filas al modelo de la app. La semilla local solo se usa sin Supabase.

En el cliente las fechas se representan como texto ISO 8601; en PostgreSQL, las columnas de fecha y hora correspondientes son `timestamptz`. El modo local genera ids con [ids.ts](../src/lib/ids.ts); en producción, el perfil usa el UUID de Auth y muchas tablas generan su propio UUID en la base. Para Historias, la VPS genera el id del medio y su registro.

## Entidades

| Entidad | Campos principales | Notas |
| --- | --- | --- |
| **MiPerfil** | id (el de la cuenta de Supabase), nombreCompleto, **dni**, **telefono**, **email**, ciudad, bio, moto (con **patente**), creadoEn, **terminos** | Perfil completo de quien usa la app. Incluye datos privados. En Supabase vive en la tabla `perfiles` (columnas `nombre_completo`, `dni`, `telefono`, `moto_marca`, `moto_modelo`, `moto_anio`, `moto_patente`, `terminos_version`, `terminos_aceptados_en`…); el mail sale de la cuenta. |
| **AceptacionTerminos** | version, aceptadosEn | Qué versión de la política de privacidad y los términos aceptó la persona al crear la cuenta y cuándo ([decisión 0027](decisiones/0027-consentimiento-con-version-y-fecha.md)). Es `MiPerfil.terminos`; `null` solo en perfiles creados antes de pedirla. |
| **PerfilPublico** | nombreCompleto, ciudad, bio, moto (marca, modelo, año) | Lo que ve el resto de la comunidad. En Supabase vive en la tabla `perfiles_publicos` (`nombre_completo`, `ciudad`, `bio`, `moto_marca`, `moto_modelo`, `moto_anio`), copiada de `perfiles` por un disparador. |
| **Moto** | marca, modelo, anio, patente | Patente normalizada, sin espacios. |
| **Publicacion** | autorId, texto, fotos, creadaEn, meGusta (ids), comentarios, repostDe | Hasta diez fotos ordenadas; los hashtags se extraen del texto. Un repost o una cita apunta a la original mediante `repostDe`; la cita tiene texto propio y admite fotos. En Supabase, `publicaciones` y `me_gusta` (una reacción por persona y publicación). Ver [muro](muro.md). |
| **Comentario** | autorId, texto, creadoEn | Vive dentro de la publicación. En Supabase, tabla `comentarios`. |
| **Articulo** | vendedorId, titulo, precio, categoria, estado, descripcion, ubicacion, fotos | Categorías: Motos, Repuestos, Indumentaria, Accesorios, Otros. Estado: Nuevo o Usado. Precio en pesos. `fotos` va en el orden del vendedor y la primera es la portada; para publicar hace falta entre 1 y 10 (`publicarArticulo`). En modo de prueba son fotos del teléfono (`motoya-foto:<archivo>`, o `data:` en la web); con Supabase, fotos del bucket `fotos-articulos` (`motoya-servidor:<cuenta>/<archivo>.jpg`), ver [market-y-fotos.md](market-y-fotos.md). En Supabase, tabla `articulos`. `vendidoEn` (opcional) es cuándo el vendedor lo marcó como vendido. `precioAnterior` (opcional) es el precio antes de una rebaja. |
| **Chat** | tipo (`directo` o `grupo`), nombre (solo grupos), miembros, mensajes | En Supabase, tablas `chats` y `chat_miembros`. |
| **Mensaje** | autorId, texto, enviadoEn, historiaId (opcional) | Vive dentro del chat. En Supabase, tabla `mensajes` (llegan en vivo por Realtime). Un enlace a una publicación viaja en el texto; una respuesta a una historia puede llevar `historiaId`. Las referencias se resuelven con los permisos del destinatario, sin copiar la publicación ni el medio. |
| **SolicitudAmistad** | deId, paraId, creadaEn | Al aceptarla se borra y la persona pasa a `amigos`. En Supabase, tabla `solicitudes_amistad` (una sola entre dos personas); aceptar es la función `aceptar_solicitud`, que crea la amistad y borra la solicitud juntas. |
| **Pedido** | tipo (`viaje` o `paquete`), solicitanteId, origen, destino, detalle, precioOfrecido, estado, conductorId | Estados: `buscando`, `aceptado`, `terminado`, `cancelado`. En Supabase, tabla `pedidos`. |

### Datos de comunidad y mapa con esquema propio

Las [migraciones](../supabase/migrations/) `20261211000900` a `20261211002000`, incluidas `01130` y las intermedias, están aplicadas en producción. El estado de las pruebas y de la app instalada se detalla en [Muro](muro.md) y en el [plan de comunidad y mapa](plan-funciones-comunidad.md).

| Datos | Persistencia y acceso |
| --- | --- |
| **Bloqueos y reportes** | [`bloqueos`](../supabase/migrations/20261211000900_moderacion_del_muro.sql) registra un par dirigido, con efecto bilateral sobre el muro y los chats directos. [`reportes_publicaciones`](../supabase/migrations/20261211001000_reportes_publicaciones.sql) admite un reporte por persona y publicación ajena; el denunciado no puede leerlo. |
| **Guardados** | [`guardados`](../supabase/migrations/20261211001200_guardados.sql) guarda `persona_id`, `publicacion_id` y `guardado_en`; una fila por par. Solo su titular con sesión verificada puede acceder. Si se borra el original o hay un bloqueo que impide verlo, se retira el guardado. El chat comparte una referencia aparte. |
| **Historias** | La [migración de beta](../supabase/migrations/20261211001400_historias_beta.sql) reemplaza el acceso al [bucket anterior](../supabase/migrations/20261211001300_historias.sql) por medios privados en la [VPS](../infra/historias/README.md). `historias` guarda id, autor, fecha y tipo; el esquema `privado` conserva vistas, reacciones y exclusiones. `mensajes.historia_id` vincula respuestas por chat directo. Pasadas 24 horas, solo el autor conserva el acceso al contenido y a la actividad; el mensaje conserva su texto. |
| **Notificaciones del muro** | [`notificaciones_muro`](../supabase/migrations/20261211001500_notificaciones_muro.sql) guarda destinatario, actor, tipo, referencias y estado de lectura. Las generan disparadores para reacciones y comentarios y, desde [01700](../supabase/migrations/20261211001700_notificar_compartidos.sql), para reposts y citas. Solo el destinatario verificado puede leerlas y marcarlas; [01800](../supabase/migrations/20261211001800_conservar_avisos_compartidos.sql) conserva el aviso de repost o cita al borrar su destino y deja `publicacion_id` en `null`. |
| **Amistades en vivo** | [`cambios_amistad`](../supabase/migrations/20261211001600_amistades_en_vivo.sql) emite señales separadas para las cuentas afectadas, sin exponer el par. El cliente consulta de nuevo las solicitudes y amistades bajo las políticas existentes. |
| **Lugares privados** | [`lugares_privados`](../supabase/migrations/20261211001900_lugares_privados.sql) conserva una dirección y sus coordenadas por `persona_id` y `tipo` (`hogar` o `trabajo`). Solo el titular con sesión verificada puede leer, guardar, reemplazar o borrar sus filas. |
| **Avisos viales** | [`alertas_viales`](../supabase/migrations/20261211002000_alertas_viales.sql) guarda autor, tipo, coordenadas del aviso, creación y vencimiento. Las sesiones verificadas consultan avisos vigentes, sujetos a bloqueo bilateral. Cada autor publica o retira sus avisos; un registro privado por autor y tipo mantiene el límite de un minuto incluso si se borra el aviso. Robo vence a las 24 h; los demás, a las 6 h. |

## Cómo se relacionan

Los diagramas resumen los modelos principales del cliente; los datos con esquema propio se describen arriba. En los tres, `Perfil` es `MiPerfil`: el primero lo muestra completo, y los otros dos, solo con el nombre.

- **En las cajas:**
  - `PK` es el id de la entidad;
  - `FK` es un campo que guarda el id de otra (en `meGusta` y `miembros`, una lista de ids);
  - `UK` es un valor que no se puede repetir;
  - los campos marcados como **privado** nunca pasan a `PerfilPublico` (ver [Privacidad](#privacidad)).
- **En las líneas,** cada punta dice cuántos puede haber de ese lado:

  | Punta | Cuántos |
  | --- | --- |
  | Dos rayas | Uno solo |
  | Raya y círculo | Cero o uno |
  | Círculo y pata de gallo | Cero o más |
  | Raya y pata de gallo | Uno o más |

  Por ejemplo, entre `Perfil` y `Publicacion`: cada publicación tiene un solo autor, y cada persona escribe cero o más publicaciones.
- **No todo es una tabla aparte:** `Moto`, `Comentario` y `Mensaje` van dentro del perfil, de la publicación y del chat. Los amigos son la lista `amigos` del store, y solo existe la de quien usa la app; en Supabase salen de la tabla `amistades` (cada par una vez, con el id menor en `persona_a`).
- Los [esquemas SQL](../supabase/schemas/) definen las tablas, políticas y funciones; las [migraciones](../supabase/migrations/) registran cómo se aplicaron los cambios. Ver [decisión 0028](decisiones/0028-datos-de-la-comunidad-en-supabase.md).

### Perfil y publicaciones

```mermaid
erDiagram
    Perfil ||--o| Moto : tiene
    Perfil ||--o{ Publicacion : escribe
    Perfil }o--o{ Publicacion : "le gusta"
    Publicacion |o--o{ Publicacion : "repostea o cita"
    Publicacion ||--o{ Comentario : tiene
    Perfil ||--o{ Comentario : escribe

    Perfil {
        Id id PK "el de la cuenta"
        string nombreCompleto
        string dni UK "privado"
        string telefono "privado"
        string email "privado"
        string ciudad "opcional"
        string bio "opcional"
        FechaIso creadoEn
        AceptacionTerminos terminos "privado, null en perfiles viejos"
    }
    Moto {
        string marca
        string modelo
        number anio
        string patente "privado"
    }
    Publicacion {
        Id id PK
        Id autorId FK
        string texto
        Id[] meGusta FK
        Id repostDe FK "repost o cita"
        FechaIso creadaEn
    }
    Comentario {
        Id id PK
        Id autorId FK
        string texto
        FechaIso creadoEn
    }
```

### Amistades y chats

```mermaid
erDiagram
    Perfil }o--o{ Perfil : "es amigo de"
    Perfil ||--o{ SolicitudAmistad : manda
    Perfil ||--o{ SolicitudAmistad : recibe
    Perfil }|--o{ Chat : "es miembro de"
    Chat ||--o{ Mensaje : tiene
    Perfil ||--o{ Mensaje : escribe

    SolicitudAmistad {
        Id id PK
        Id deId FK
        Id paraId FK
        FechaIso creadaEn
    }
    Chat {
        Id id PK
        string tipo "directo o grupo"
        string nombre "solo en los grupos"
        Id[] miembros FK
    }
    Mensaje {
        Id id PK
        Id autorId FK
        string texto
        FechaIso enviadoEn
    }
```

### Market y pedidos

```mermaid
erDiagram
    Perfil ||--o{ Articulo : vende
    Perfil ||--o{ Pedido : pide
    Perfil |o--o{ Pedido : "lo lleva"

    Articulo {
        Id id PK
        Id vendedorId FK
        string titulo
        number precio "en pesos"
        string categoria
        string estado "Nuevo o Usado"
        string descripcion
        string ubicacion
        string[] fotos "la primera es la portada"
        FechaIso creadoEn
        FechaIso vendidoEn "opcional"
        number precioAnterior "opcional, antes de una rebaja"
    }
    Pedido {
        Id id PK
        string tipo "viaje o paquete"
        Id solicitanteId FK
        Id conductorId FK "al aceptarlo"
        string origen
        string destino
        string detalle
        number precioOfrecido "en pesos"
        string estado "buscando, aceptado, terminado o cancelado"
        FechaIso creadoEn
    }
```

## Privacidad

- `MiPerfil` tiene el DNI, el teléfono, el mail y la patente; `PerfilPublico` **nunca**.
- En Supabase, la tabla `perfiles` solo la puede leer y editar la dueña o el dueño de la cuenta (reglas RLS en `supabase/schemas/perfiles.sql`). Un DNI solo puede tener una cuenta.
- Los chats (`supabase/schemas/chats.sql`): un chat, sus integrantes y sus mensajes los ven solo quienes están en él. Los chats se crean solo con dos funciones: `abrir_chat_directo` (uno solo por par de personas; no con una misma) y `crear_grupo` (solo con amigas o amigos de quien lo crea). Las dos son `security definer` a propósito, porque se llaman por RPC y validan con `auth.uid()` quién llama; el Security Advisor las marca («authenticated_security_definer_function_executable») y queda aceptado. La que usan las políticas para saber si alguien está en un chat (`estoy_en_el_chat`) va en el esquema `privado`, que la API no expone. Cada persona escribe en nombre propio y solo en sus chats; nadie edita ni borra mensajes. Los mensajes nuevos llegan en vivo por Realtime, que respeta la misma RLS. La prueba de RLS es `supabase/pruebas/chats.sql`.
- El límite de rutas (`supabase/schemas/limite_de_rutas.sql`): `pedidos_de_ruta` guarda solo cuántas rutas pidió cada persona en cada hora, sin coordenadas ni destinos, y nadie la lee ni la escribe desde la API. La función `calcular-ruta` llama a `gastar_pedido_de_ruta`, que suma uno a la hora de quien llama, borra lo de más de un día y dice si sigue dentro de 30 por hora. Es `security definer` a propósito (la tabla no tiene permisos para nadie); el Security Advisor la marca y queda aceptado, porque quien la llama solo gasta su propio cupo. La prueba es `supabase/pruebas/limite_de_rutas.sql`.
- El código por mail (`supabase/schemas/codigo_de_ingreso.sql`, [decisión 0029](decisiones/0029-codigo-por-mail-con-la-base-como-guardia.md)): cada tabla de arriba y las fotos del Market llevan además la política restrictiva «Solo con el código del mail», que no deja leer ni escribir nada desde una sesión (`session_id` del token) que todavía no puso el código. Los códigos (solo su hash, 10 minutos, 5 intentos, 5 por hora) y las sesiones verificadas van en el esquema `privado`, sin acceso desde la API. `nuevo_codigo_de_ingreso` solo la llama la clave secreta (la función `mandar-codigo`); `verificar_codigo_de_ingreso` es `security definer` llamable con sesión, y el Security Advisor la marca (aceptado: revisa solo el código de la sesión de quien llama). Las funciones `security definer` cortan con `privado.exigir_sesion_verificada()`. Una tabla nueva tiene que sumar la política. La prueba es `supabase/pruebas/codigo_de_ingreso.sql`; las demás pruebas crean sesiones ya verificadas.
- Los pedidos (`supabase/schemas/pedidos.sql`): uno que busca quien lo lleve lo ve cualquier persona con sesión; uno aceptado, terminado o cancelado, solo quien lo pidió y quien lo lleva. Las reglas del store valen también en la base (disparador `reglas_de_pedido`): solo quien lo pidió lo cancela, y mientras busca; lo acepta quien tiene moto y no es el propio; solo quien lo lleva lo termina. Un pedido no se edita después de crearlo. Si dos personas lo aceptan a la vez, gana una y la otra recibe «Ese pedido ya cambió». La prueba de RLS es `supabase/pruebas/pedidos.sql`.
- Los artículos (`supabase/schemas/market.sql`) los ve cualquier persona con sesión; cada persona publica, edita, marca vendido y borra solo los suyos. Un vendido no se edita y la hora de la venta la pone la base; pasados 10 minutos solo lo ve quien lo vende, cuya app lo borra con sus fotos. Las fotos tienen que estar en la carpeta de quien vende. El bucket `fotos-articulos` es privado (solo JPEG de hasta 2 MB): con sesión se ven por direcciones firmadas; cada persona sube y borra solo en su carpeta. La prueba de RLS es `supabase/pruebas/market.sql`.
- Las [publicaciones, reacciones y comentarios](../supabase/schemas/publicaciones.sql) requieren sesión verificada y respetan la [moderación bilateral](../supabase/migrations/20261211000900_moderacion_del_muro.sql). Cada persona escribe en nombre propio, puede quitar sus reacciones y eliminar sus publicaciones; la eliminación arrastra las referencias dependientes, como comentarios, reacciones y compartidos del muro. La app no ofrece editar publicaciones ni editar o borrar comentarios por separado. Una publicación o cita lleva texto de hasta 1.000 caracteres; un repost simple apunta al original y no agrega texto. Ver [citas](../supabase/migrations/20261211001100_citas_del_muro.sql), [fotos en citas](../supabase/migrations/20261211001130_fotos_en_citas.sql) y [prueba SQL del muro](../supabase/pruebas/publicaciones.sql).
- Las solicitudes y las amistades (`supabase/schemas/amistades.sql`) las ve solo cada persona involucrada: nadie ve con quién es amiga otra persona. Una amistad solo nace de una solicitud que la otra persona le mandó a quien la crea, y no se manda una solicitud a quien ya es amiga o amigo. La prueba de RLS es `supabase/pruebas/amistades.sql`.
- Lo que ven otras personas está en `perfiles_publicos` (`supabase/schemas/perfiles_publicos.sql`): solo nombre, ciudad, bio y la moto sin patente. Con sesión se lee; nadie la escribe desde la app: la llena un disparador de `perfiles` (`copiar_perfil_publico`, que nadie puede llamar directo). La app pide las columnas por nombre (`src/lib/datos/perfiles-publicos.ts`), y una prueba revisa que ni la tabla ni la consulta tengan DNI, teléfono, mail, patente ni consentimiento. La prueba de RLS `supabase/pruebas/perfiles_publicos.sql` comprueba que una persona no lee el perfil privado de otra ni escribe la tabla pública.
- Todo lo que se muestra a otra persona pasa por `PerfilPublico`. El perfil propio se convierte con `perfilPublicoDe()` en `src/store/app-store.ts`.
- Hay una prueba automática que verifica que el perfil público no tenga DNI, teléfono, mail ni patente.
- En el teléfono, el perfil propio se guarda en el almacenamiento seguro del sistema, no en AsyncStorage; en la web, en `sessionStorage`. Otra prueba verifica que el DNI, el teléfono, el mail y la patente no queden en AsyncStorage. Ver [arquitectura.md](arquitectura.md#estado-de-la-app).
- Los datos del registro que viajan con la cuenta (`user_metadata.registro`, con la aceptación de la política y los términos) se borran cuando el perfil ya existe en `perfiles`.
- La aceptación de la política y los términos (`terminos`) es privada como el resto de `MiPerfil`: `perfilPublicoDe` la saca y la prueba del perfil público lo controla. En Supabase, nadie la puede cambiar desde la app: el permiso de editar `perfiles` es solo de las columnas del perfil, y no se puede crear un perfil sin ella.
- La ubicación GPS, la ruta y los destinos ocasionales del Mapa viven en memoria. Solo se guardan como lugares privados las direcciones que la persona elige guardar como Hogar o Trabajo. Publicar un aviso vial guarda el punto indicado para compartirlo con la comunidad verificada; no guarda un recorrido. Ver [privacidad del mapa](mapa-y-ubicacion.md#privacidad).

## Reglas de negocio

El cliente aplica las reglas de interacción; en modo conectado, las restricciones de acceso e integridad se aplican también en Supabase o en el servicio de medios, según el dato.

**Publicaciones**
- Las publicaciones propias, las citas y los comentarios requieren texto. Un repost simple no agrega texto.
- "Me gusta" se activa y desactiva con el mismo botón.
- Compartir un repost comparte la publicación **original**, no el repost.

**Market**
- Para publicar hacen falta entre 1 y 10 fotos.
- Solo el vendedor puede borrar su artículo (`borrarArticulo`, vendido o no); la acción devuelve el artículo para que la pantalla borre sus fotos del teléfono.
- Solo el vendedor puede editar su artículo (`editarArticulo`), y solo mientras no esté vendido; el id, el vendedor y la fecha de publicación no cambian, y las fotos siguen siendo entre 1 y 10. Si el precio baja, guarda el más alto que tuvo en `precioAnterior`; si vuelve a llegar a ese precio, lo saca (`src/lib/rebaja.ts`).
- Solo el vendedor puede marcar su artículo como vendido (`marcarVendido`), y una sola vez: marcarlo de nuevo no corre el plazo. Mientras siga a la vista, solo el vendedor puede deshacerlo (`desmarcarVendido`).
- Un vendido sigue a la vista 10 minutos (`VENDIDO_A_LA_VISTA_MS` en `src/lib/vendidos.ts`) y después se borra, con sus fotos (`quitarVendidos`, que llama `useLimpiezaDeVendidos`).

**Amistades**
- No se puede mandar una solicitud a uno mismo, a un amigo, ni si ya hay una solicitud entre las dos personas (en cualquier sentido).
- Solo quien recibió la solicitud puede aceptarla. Rechazar y cancelar usan la misma acción.

**Chats**
- Abrir un chat directo con alguien reutiliza el que ya existe, si hay uno.
- Quien crea un grupo queda siempre como miembro.

**Pedidos (viajes y envíos)**
- Solo quien **tiene moto** puede aceptar un pedido, y nunca uno propio.
- Solo se puede aceptar un pedido que está `buscando`; al aceptarlo queda `aceptado` con el `conductorId`.
- Solo quien lo lleva puede terminarlo («Llegamos» o «Lo entregué»), y solo si está `aceptado`; queda `terminado`. Mientras está aceptado, se ve en la isla dinámica de su iPhone ([decisión 0014](decisiones/0014-isla-dinamica-con-expo-widgets.md)).
- Solo quien pidió puede cancelar, y solo mientras está `buscando`.
- El precio (`precioOfrecido`) lo elige quien pide. Puede partir del **precio sugerido**, que calcula el servidor por los kilómetros y los minutos de la ruta en moto ([cotización](motoya-maps.md#cotización)). El sugerido, las coordenadas y la ruta no se guardan en el pedido.
