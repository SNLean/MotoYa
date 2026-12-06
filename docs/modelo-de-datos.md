# Modelo de datos

Definido en `src/types/models.ts`. Hoy se llena con datos de prueba locales; los nombres de los campos están pensados para pasar 1 a 1 a las tablas de Supabase.

Todas las fechas se guardan como texto ISO 8601. Los ids hoy los genera el teléfono (`src/lib/ids.ts`, con un prefijo por tipo: `u-`, `p-`, `a-`, `ch-`, `pd-`…); con Supabase los asignará el servidor.

## Entidades

| Entidad | Campos principales | Notas |
| --- | --- | --- |
| **MiPerfil** | id (el de la cuenta de Supabase), nombreCompleto, **dni**, **telefono**, **email**, ciudad, bio, moto (con **patente**), creadoEn | Perfil completo de quien usa la app. Incluye datos privados. En Supabase vive en la tabla `perfiles` (columnas `nombre_completo`, `dni`, `telefono`, `moto_marca`, `moto_modelo`, `moto_anio`, `moto_patente`…); el mail sale de la cuenta. |
| **PerfilPublico** | nombreCompleto, ciudad, bio, moto (marca, modelo, año) | Lo que ve el resto de la comunidad. |
| **Moto** | marca, modelo, anio, patente | Patente normalizada, sin espacios. |
| **Publicacion** | autorId, texto, creadaEn, meGusta (ids), comentarios, repostDe | Un repost tiene texto vacío y `repostDe` apunta a la original. |
| **Comentario** | autorId, texto, creadoEn | Vive dentro de la publicación. |
| **Articulo** | vendedorId, titulo, precio, categoria, estado, descripcion, ubicacion | Categorías: Motos, Repuestos, Indumentaria, Accesorios, Otros. Estado: Nuevo o Usado. Precio en pesos. |
| **Chat** | tipo (`directo` o `grupo`), nombre (solo grupos), miembros, mensajes | |
| **Mensaje** | autorId, texto, enviadoEn | Vive dentro del chat. |
| **SolicitudAmistad** | deId, paraId, creadaEn | Al aceptarla se borra y la persona pasa a `amigos`. |
| **Pedido** | tipo (`viaje` o `paquete`), solicitanteId, origen, destino, detalle, precioOfrecido, estado, conductorId | Estados: `buscando`, `aceptado`, `cancelado`. |

## Privacidad

- `MiPerfil` tiene el DNI, el teléfono, el mail y la patente; `PerfilPublico` **nunca**.
- En Supabase, la tabla `perfiles` solo la puede leer y editar la dueña o el dueño de la cuenta (reglas RLS en `supabase/schemas/perfiles.sql`). Un DNI solo puede tener una cuenta.
- Todo lo que se muestra a otra persona pasa por `PerfilPublico`. El perfil propio se convierte con `perfilPublicoDe()` en `src/store/app-store.ts`.
- Hay una prueba automática que verifica que el perfil público no tenga DNI, teléfono, mail ni patente.
- En el teléfono, el perfil propio se guarda en el almacenamiento seguro del sistema, no en AsyncStorage; en la web, en `sessionStorage`. Otra prueba verifica que el DNI, el teléfono, el mail y la patente no queden en AsyncStorage. Ver [arquitectura.md](arquitectura.md#estado-de-la-app).
- Los datos del registro que viajan con la cuenta (`user_metadata.registro`) se borran cuando el perfil ya existe en `perfiles`.

## Reglas de negocio

Se aplican dentro de las acciones del store, no en las pantallas.

**Publicaciones**
- No se puede publicar ni comentar texto vacío.
- "Me gusta" se activa y desactiva con el mismo botón.
- Compartir un repost comparte la publicación **original**, no el repost.

**Amistades**
- No se puede mandar una solicitud a uno mismo, a un amigo, ni si ya hay una solicitud entre las dos personas (en cualquier sentido).
- Solo quien recibió la solicitud puede aceptarla. Rechazar y cancelar usan la misma acción.

**Chats**
- Abrir un chat directo con alguien reutiliza el que ya existe, si hay uno.
- Quien crea un grupo queda siempre como miembro.

**Pedidos (viajes y envíos)**
- Solo quien **tiene moto** puede aceptar un pedido, y nunca uno propio.
- Solo se puede aceptar un pedido que está `buscando`; al aceptarlo queda `aceptado` con el `conductorId`.
- Solo quien pidió puede cancelar, y solo mientras está `buscando`.
