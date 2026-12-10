# Producto

MotoYa es una app comunitaria para Android, iOS y web, para quienes andan en moto y para quienes todavía no. Junta en un mismo lugar una red social, un marketplace entre personas, chats y pedidos de viajes y envíos que resuelve la comunidad que tiene moto.

## Etapa actual

**Etapa 1 en curso: Supabase.** Las cuentas ya son reales (mail y contraseña o Google) y el perfil se guarda en Supabase. El resto de la app (muro, market, viajes y chats) sigue con **datos de prueba guardados en el teléfono**: lo que se publica o se chatea solo lo ve quien usa ese teléfono. Sin Supabase configurado, la app funciona entera en modo de prueba. Ver [roadmap.md](roadmap.md).

## Secciones

| Sección | Qué se puede hacer |
| --- | --- |
| **Registro e ingreso** | Crear cuenta en 4 pasos: nombre completo, DNI y teléfono; mail y contraseña; si tenés moto (marca, modelo, año y patente, con sugerencias de las marcas y los modelos más patentados mientras escribís); y revisar. Ingresar con mail y contraseña o con Google (la primera vez con Google se completan DNI, teléfono y moto). Recuperar la contraseña por mail si te la olvidaste. DNI, teléfono, mail y patente son privados. Ver [cuentas-y-login.md](cuentas-y-login.md). |
| **Inicio** | Muro estilo red social: publicar, me gusta, comentarios y compartir (repost). |
| **Perfiles** | Ver el perfil de cualquier persona, sus publicaciones y su moto. Agregar amigos o mandarle un mensaje. En el perfil propio, *Mis publicaciones* se divide en *Muro* y *Market* (los artículos que vendés, vendidos incluidos mientras siguen a la vista). |
| **Market** | Compra y venta entre personas: búsqueda, categorías, detalle del artículo, publicar un artículo con sus fotos (de la galería o de la cámara, hasta 10, la primera es la portada; al menos una es obligatoria) y contactar al vendedor por chat. Quien vende ve sus artículos en *Perfil › Mis publicaciones › Market* y, desde el detalle, los edita (datos y fotos; si baja el precio, se ve el nuevo en rojo y el anterior tachado), los borra (tacho rojo, con confirmación) o los marca como vendidos: quedan 10 minutos con la etiqueta «Vendido» (se puede deshacer con «No se vendió») y después desaparecen. Es gratis: no cobra comisión. |
| **Mapa** | El círculo del medio de la barra. Tu ubicación en un mapa propio y siempre claro y, abajo, la hoja «¿Adónde vas?», que se desliza para esconderla. Elegís un destino (mantené apretado el mapa o buscá la dirección), tocás *Ir hacia* y ves la ruta en moto por las calles, con el tiempo y la distancia. Ver [mapa-y-ubicacion.md](mapa-y-ubicacion.md). |
| **Viajes y envíos** | Pedir un viaje o mandar un paquete ofreciendo un precio. En el teléfono, *Calcular precio sugerido* lo saca de la ruta en moto entre el «Desde» y el «Hasta» (por kilómetros y minutos), y se puede cambiar ([cotización](motoya-maps.md#cotización)). Quien tiene moto puede aceptar pedidos de otros y, al llegar, marcarlos como terminados («Llegamos» o «Lo entregué»). En el iPhone, el pedido que estás llevando se ve en la isla dinámica y en la pantalla bloqueada (con la app propia, no en Expo Go). |
| **Chats** | Chats directos, grupos (crear grupo con amigos) y solicitudes de amistad. |
| **Mi perfil** | Datos privados, editar o sumar la moto, mis publicaciones y cerrar sesión. |

La app usa modo claro u oscuro según la configuración del teléfono.

## Privacidad

El DNI, el teléfono, el mail y la patente de la moto se piden en el registro pero **nunca se muestran a otras personas**. De la moto, el resto de la comunidad ve solo marca, modelo y año. El detalle está en [modelo-de-datos.md](modelo-de-datos.md#privacidad).

La ubicación se usa solo con la app abierta y en la pestaña Mapa, y no se guarda ni se comparte con otras personas. Para trazar la ruta, la ubicación y el destino pasan por nuestro servidor de rutas o por el de Stadia Maps, los dos en la Unión Europea, y lo mismo el origen y el destino de un pedido cuando se calcula su precio sugerido; las calles las da OpenFreeMap, que ve la zona del mapa que se mira. Ver [mapa-y-ubicacion.md](mapa-y-ubicacion.md#privacidad).
