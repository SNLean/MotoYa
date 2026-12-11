# Producto

MotoYa es una app comunitaria para Android, iOS y web, para quienes andan en moto y para quienes todavía no. Junta en un mismo lugar una red social, un marketplace entre personas, chats y pedidos de viajes y envíos que resuelve la comunidad que tiene moto.

## Etapa actual

Con Supabase configurado, las cuentas y los datos de la comunidad se comparten entre dispositivos, según los permisos de cada cuenta. Sin Supabase, la app usa datos de prueba locales. Ver la [decisión sobre datos compartidos](decisiones/0028-datos-de-la-comunidad-en-supabase.md) y el [estado de las funciones del muro](muro.md).

## Secciones

| Sección | Qué se puede hacer |
| --- | --- |
| **Registro e ingreso** | Crear cuenta en 4 pasos: nombre completo, DNI y teléfono; mail y contraseña; si tenés moto (marca, modelo, año y patente, con sugerencias de las marcas y los modelos más patentados mientras escribís); y revisar. Ingresar con mail y contraseña o con Google (la primera vez con Google se completan DNI, teléfono y moto). Recuperar la contraseña por mail si te la olvidaste. DNI, teléfono, mail y patente son privados. Ver [cuentas-y-login.md](cuentas-y-login.md). |
| **Inicio** | [Muro](muro.md): publicar texto y fotos, filtrar por hashtag, reaccionar, comentar, repostear, guardar y compartir por enlace privado en un chat. |
| **Perfiles** | Ver el perfil de cualquier persona, sus publicaciones y su moto. Agregar amigos o mandarle un mensaje. En el perfil propio, *Mis publicaciones* se divide en *Muro* y *Market* (los artículos que vendés, vendidos incluidos mientras siguen a la vista). |
| **Market** | Compra y venta entre personas: búsqueda, categorías, detalle del artículo, publicar un artículo con sus fotos (de la galería o de la cámara, hasta 10, la primera es la portada; al menos una es obligatoria) y contactar al vendedor por chat. Quien vende ve sus artículos en *Perfil › Mis publicaciones › Market* y, desde el detalle, los edita (datos y fotos; si baja el precio, se ve el nuevo en rojo y el anterior tachado), los borra (tacho rojo, con confirmación) o los marca como vendidos: quedan 10 minutos con la etiqueta «Vendido» (se puede deshacer con «No se vendió») y después desaparecen. Es gratis: no cobra comisión. |
| **Mapa** | El círculo del medio de la barra. Tu ubicación en un mapa propio y siempre claro y, abajo, la hoja «¿Adónde vas?», que se desliza para esconderla. Elegís un destino (mantené apretado el mapa o buscá la dirección), tocás *Ir hacia* y ves la ruta en moto por las calles, con el tiempo y la distancia. Ver [mapa-y-ubicacion.md](mapa-y-ubicacion.md). |
| **Viajes y envíos** | Pedir un viaje o mandar un paquete ofreciendo un precio. En el teléfono, *Calcular precio sugerido* lo saca de la ruta en moto entre el «Desde» y el «Hasta» (por kilómetros y minutos), y se puede cambiar ([cotización](motoya-maps.md#cotización)). Quien tiene moto puede aceptar pedidos de otros y, al llegar, marcarlos como terminados («Llegamos» o «Lo entregué»). En el iPhone, el pedido que estás llevando se ve en la isla dinámica y en la pantalla bloqueada (con la app propia, no en Expo Go). |
| **Chats** | Chats directos, grupos (crear grupo con amigos) y solicitudes de amistad. |
| **Mi perfil** | Datos privados, editar o sumar la moto, mis publicaciones y cerrar sesión. **Configuración** incluye bloqueados y, cuando está disponible, **Guardados**. |

La lista de Guardados es personal: en modo local se conserva en el dispositivo y con Supabase se sincroniza en el servidor. La interfaz está implementada; la activación en producción requiere desplegar y verificar su [migración y políticas](../supabase/migrations/20261211001200_guardados.sql). Los enlaces compartidos por chat apuntan a la publicación, no copian su contenido. Ver [detalle y pruebas pendientes](muro.md) y el [plan por etapas](plan-funciones-comunidad.md).

La barra de navegación muestra **Parejas** como próximamente (deshabilitado); **Mapa** ya no ocupa la pestaña central. Esto no significa que las etapas de mapa y viajes estén implementadas: consultar el [plan de funciones de comunidad](plan-funciones-comunidad.md).

La app usa modo claro u oscuro según la configuración del teléfono.

## Privacidad

El DNI, el teléfono, el mail y la patente de la moto se piden en el registro pero **nunca se muestran a otras personas**. De la moto, el resto de la comunidad ve solo marca, modelo y año. El detalle está en [modelo-de-datos.md](modelo-de-datos.md#privacidad).

La ubicación se usa solo con la app abierta y en la pestaña Mapa, y no se guarda ni se comparte con otras personas. Para trazar la ruta, la ubicación y el destino pasan por nuestro servidor de rutas o por el de Stadia Maps, los dos en la Unión Europea, y lo mismo el origen y el destino de un pedido cuando se calcula su precio sugerido; las calles las da OpenFreeMap, que ve la zona del mapa que se mira. Ver [mapa-y-ubicacion.md](mapa-y-ubicacion.md#privacidad).
