---
area: Mapa
clase: Decisión
tipo: decision
estado: Aceptada
fecha: 2026-12-06
---
# 0016 — Mapa propio con MapLibre y datos abiertos, ruta en moto con Valhalla

## Contexto

La [decisión 0015](0015-mapa-con-google-maps.md) puso Google Maps en la pestaña Mapa. El dueño ahora quiere que **todo el dibujo del mapa sea propio**, y en un principio quería seguir usando la ruta de Google, que le parece la mejor.

Lo que importa:

- **Google no deja mostrar su ruta sobre un mapa que no sea de Google.** Lo dicen sus [condiciones de servicio](https://cloud.google.com/maps-platform/terms/maps-service-terms) (sección 20.2, «No use with a non-Google map») y las [políticas de Routes API](https://developers.google.com/maps/documentation/routes/policies). Con un mapa propio, la ruta tiene que salir de otro lado.
- **El dueño todavía no tiene la cuenta paga de Apple Developer.** Sin ella no puede instalar en su iPhone una app de prueba propia, y hoy solo prueba con Expo Go.
- **La ubicación es un dato personal** (Ley 25.326, ISO/IEC 27701 y control 5.34 de la 27001). Se sigue cuidando como en la 0015: solo en memoria, y sale del teléfono solo cuando hace falta.
- **Cada proveedor que recibe datos** entra en el inventario de proveedores del SGSI (controles 5.19 a 5.23).

**Después de la primera prueba en el iPhone** (6 de diciembre), el dueño pidió dos cambios, que ya están en esta decisión: que el mapa sea **siempre claro**, porque en oscuro le pareció muy oscuro y feo, y que **la ruta por las calles aparezca sola** al elegir las paradas, sin tocar un botón.

## Lo que se busca

- Un mapa claro y lindo de mirar, con las piezas de «El saludo» encima: las paradas, la ruta y tu ubicación ([identidad-visual.md](../identidad-visual.md)).
- Rutas en moto entre varias paradas, como hoy.
- El mismo mapa en el iPhone, en Android y en la web. Que en el iPhone se vea en Expo Go, sin la app de prueba propia.
- Que se pueda pasar a otro proveedor (de calles o de rutas) cambiando una sola pieza.

**No se busca:** navegación paso a paso, tráfico en vivo, mapa sin conexión, ni puntos de interés (comercios, estaciones de servicio).

**Sería un fracaso:** un mapa que se ve lindo pero tarda o se traba al moverlo en el teléfono; o meter la ubicación de la gente en un servicio que la guarde o la use para publicidad.

## Caminos que se miraron

1. **Mapa propio con datos abiertos y rutas abiertas. Elegido por el dueño.** El mapa lo dibuja MapLibre con un estilo hecho por nosotros sobre las calles de OpenStreetMap. La ruta la calcula Valhalla, un motor abierto que tiene un perfil para moto.
2. **Google con un estilo propio.** Se podía mostrar la ruta de Google, pero el mapa seguía siendo de Google, con su logo y su cobro por uso. Descartado: el dueño quiere el mapa propio.
3. **Dibujar las calles a mano** desde los datos de OpenStreetMap, sin un motor de mapas. Descartado: llevaría meses lograr lo que MapLibre ya hace.

Dentro del camino 1:

- **Cómo se dibuja en el teléfono.**
  - **Elegido:** `maplibre-gl`, la versión web de MapLibre, dentro de un *componente DOM* de Expo (`'use dom'`). Un componente DOM es código web que en el teléfono corre dentro de una vista web y en la web se muestra tal cual. Según la [guía de Expo](https://docs.expo.dev/guides/dom-components/), anda en Expo Go y no hay que instalar nada más. Hay un solo archivo para el teléfono y la web.
  - **Descartado por ahora:** `@maplibre/maplibre-react-native`, que dibuja con el motor nativo y anda más fluido, pero [no anda en Expo Go](https://maplibre.org/maplibre-react-native/docs/setup/expo) y obliga a tener otro archivo para la web. Si el mapa web dentro del teléfono resulta lento, se pasa a ese motor con el mismo estilo, porque las dos versiones de MapLibre leen el mismo formato.
- **De dónde salen las calles.**
  - **Elegido:** [OpenFreeMap](https://openfreemap.org/). Es gratis, no pide registro ni clave y no usa cookies. Sus calles salen de OpenStreetMap en el formato abierto OpenMapTiles.
  - En contra: se ofrece «tal cual», sin garantía ([condiciones](https://openfreemap.org/tos/)).
  - Alternativas para más adelante: las calles de Stadia Maps (de pago, con contrato) o un archivo propio de calles de Argentina en nuestro almacenamiento.
- **Quién calcula la ruta.**
  - **Elegido:** [Stadia Maps](https://stadiamaps.com/), que tiene Valhalla en sus servidores con el perfil `motorcycle`.
  - Tiene servidores solo en la Unión Europea, y la Ley 25.326 reconoce a la Unión Europea como destino adecuado para los datos personales.
  - Admite hasta 50 paradas y 5.000 km por ruta ([límites](https://docs.stadiamaps.com/limits/)).
  - El plan gratis (200.000 créditos por mes, 20 por ruta: unas 10.000 rutas) sirve para desarrollar y probar. Para abrir la app al público hace falta el plan Starter: US$20 por mes, 1.000.000 de créditos, unas 50.000 rutas ([precios](https://stadiamaps.com/pricing/)).
  - **Descartado:** un Valhalla propio en un servidor alquilado. Da más control, pero suma un servidor más para mantener, actualizar y proteger.
  - **Descartados también:** OSRM y OpenRouteService, porque no tienen un perfil para moto.

## Decisión

**El mapa.** `src/components/mapa/mapa-de-paradas.tsx` pasa a ser un componente DOM con `maplibre-gl`, y se borra `mapa-de-paradas.web.tsx`.

- **Datos que recibe:** tu ubicación, las paradas, los puntos de la ruta, si el teléfono pide reducir movimiento y el alto del panel de abajo. No recibe el esquema: el mapa es siempre claro.
- **Lo que avisa:** `onElegirPunto`, que es asíncrona, como piden los componentes DOM.
- La pantalla `mapa.tsx` no cambia, salvo para pasar esos datos.

**El estilo.** Lo arma `src/lib/estilo-del-mapa.ts`, una función pura con pruebas: `estiloDelMapa(datos)` devuelve el estilo de MapLibre, siempre claro, hecho desde cero sobre las capas de OpenMapTiles.

- **Los colores** son colores de mapa, en `ColoresDelMapa` de `src/constants/theme.ts`: la tierra en un gris cálido muy claro, el agua celeste, los parques verdes, las calles blancas con borde gris, y las avenidas principales y las autopistas en amarillo y naranja claros. La primera versión usaba solo la paleta de la app, en claro y en oscuro, y al dueño le pareció oscura y fea. Después, la [decisión 0017](0017-mapa-con-aspecto-de-navegacion.md) cambió estos colores por el aspecto de las apps de navegación.
- **Lo que no se muestra:** puntos de interés e íconos.
- **Los nombres** de calles y ciudades van en castellano cuando OpenStreetMap lo tiene (`name:es`); si no, el nombre común.
- **La letra** de los nombres es la que ofrece OpenFreeMap (Noto Sans). Pasarla a Archivo queda para después.

**Lo que va encima del mapa.** Se dibuja dentro del propio mapa, con capas o marcadores de MapLibre, no con vistas de React Native encima.

- **La ruta:** línea `primary` de 5 px sobre un borde blanco, para que se lea sobre cualquier calle. Mientras las paradas se unen en línea recta, va punteada, de 4 px.
- **Las paradas:** el círculo numerado de [identidad-visual.md](../identidad-visual.md#piezas), con el número en Archivo Bold. El destino va en `accent`.
- **Tu ubicación:** un punto `primary` con borde `card`, igual en el teléfono y en la web. Reemplaza al punto del sistema.

**Elegir un punto.**

- **En el teléfono:** se mantiene apretado el mapa, medio segundo, sin moverse.
- **En la web:** un clic.

**Cámara.**

- La primera vez que se sabe dónde estás, el mapa va hasta ahí en 250 ms.
- Cuando llega la ruta, el mapa se acomoda para mostrarla entera por encima del panel.
- Si el teléfono pide reducir movimiento, las dos cosas pasan de golpe.

**Créditos del mapa.** Abajo, chico y siempre a la vista: «© OpenStreetMap», como pide la licencia de los datos (ODbL), y OpenFreeMap y OpenMapTiles. Después, la [decisión 0018](0018-hoja-de-abajo-y-un-solo-destino.md) dejó solo los que piden las licencias y los hizo plegables en un botón ⓘ.

**La ruta.** La función de Supabase `calcular-ruta` sigue igual para la app: recibe las mismas paradas y devuelve lo mismo (los puntos, la distancia en metros y la duración en segundos).

- **Por dentro:** le pide la ruta a Stadia Maps en su dirección de la Unión Europea, con el perfil `motorcycle` y sin las indicaciones paso a paso. Después junta los tramos de la respuesta en una sola línea.
- **La clave:** queda en el secreto `STADIA_MAPS_API_KEY`, nunca en la app.
- **Los errores:** sin la clave responde `sin-clave`. Si Valhalla no encuentra camino, `sin-ruta`. Si Stadia falla, un código propio, y en los registros solo queda su estado, nunca coordenadas.
- **En la app:** la ruta se pide sola, 600 ms después del último cambio de paradas o cuando llega tu ubicación por primera vez; que te muevas no la vuelve a pedir. Se va el botón «Trazar ruta»: si falla, la tarjeta ofrece «Probar de nuevo». `src/lib/ruta.ts` suma `hayRutaPorLasCalles`, para no pedirla en modo de prueba. El aviso de que la ruta está en prueba ahora nombra a Stadia, porque el perfil de moto de Valhalla todavía es beta.

**Lo que se va.**

- Las dependencias `react-native-maps` y `@vis.gl/react-google-maps`.
- `app.config.ts`, que solo existía para las claves de Google.
- Las cuatro variables de Google de `.env.example`.
- El secreto `GOOGLE_MAPS_SERVER_API_KEY`.

La nota del roadmap sobre las claves de Google pasa a ser sobre los proveedores del mapa. La decisión 0015 queda «Reemplazada por 0016».

**Lo que queda igual.**

- El buscador de direcciones (el del propio teléfono, con `expo-location`).
- Las paradas: hasta 10, con la última como destino. Después, la [decisión 0018](0018-hoja-de-abajo-y-un-solo-destino.md) las dejó en un solo destino, y la ruta se pide al tocar «Ir hacia».
- La ubicación: solo «mientras usás la app», y solo en memoria.

## Consecuencias

- **Se ve en el iPhone con Expo Go:** no hace falta la app de prueba propia ni la cuenta de Apple para el mapa.
- **Ya no hay claves de Google.** La app no lleva ninguna clave del mapa. La única clave es la de Stadia, y vive en los secretos de Supabase.
- **Costo:** las calles salen gratis. La ruta es gratis mientras se desarrolla y cuesta US$20 por mes desde que la app se abre al público. Antes del lanzamiento hay que pasar al plan Starter y poner alertas de gasto. Como la ruta se pide sola, se piden más rutas que con un botón; la espera de 600 ms junta en un pedido las paradas que se suman seguidas.
- **Calidad:**
  - La ruta no tiene en cuenta el tráfico en vivo.
  - En pueblos chicos, OpenStreetMap puede tener menos calles cargadas que Google.
  - Stadia vende rutas con tráfico, que se pueden sumar más adelante.
- **Fluidez:** un mapa web dentro del teléfono puede andar menos suelto que uno nativo. Hay que probarlo en un teléfono de gama media. Si no alcanza, se pasa a `@maplibre/maplibre-react-native` con el mismo estilo, y eso pide la app de prueba propia.
- **Privacidad:**
  - **OpenFreeMap** recibe la dirección IP y la zona del mapa que se mira, y con eso, más o menos dónde estás.
  - **Stadia Maps** recibe tu ubicación y las paradas cada vez que cambian las paradas, porque la ruta se pide sola. Solo las coordenadas, nada más. La tarjeta lo avisa antes de sumar la primera parada.
  - Los dos entran en el inventario de proveedores y en la [política de privacidad](../roadmap/politica-de-privacidad-y-consentimiento.md).
  - Antes de abrir la app hay que confirmar dónde están los servidores de OpenFreeMap y qué guarda cada proveedor.
- **Pendiente de revisar:** si las condiciones de Apple y de Google permiten mostrar las direcciones del buscador del teléfono sobre un mapa que no es de ellos. Si no lo permiten, el buscador pasa a Stadia, que además le daría búsqueda a la web.
- **Babel no tiene que tocar MapLibre.** En los componentes DOM, el preset de Expo pasa todo a JavaScript viejo y suma funciones auxiliares, y MapLibre arma sus hilos copiando sus propias funciones como texto: en el iPhone los hilos se caían y no se dibujaban las calles. `babel.config.js` deja su archivo como viene ([Errores conocidos](../mapa-y-ubicacion.md#errores-conocidos)).
- **OpenFreeMap puede dejar de andar,** porque no da garantías. La dirección de las calles está en un solo lugar (`estilo-del-mapa.ts`), así que cambiar de proveedor es cambiar esa línea.

## Para quien lo construye

- **Primer paso: una prueba corta.** Un componente DOM con `maplibre-gl` y el estilo, en la web y en el iPhone con Expo Go.
  - **La prueba pasa si,** en el iPhone del dueño, el mapa se mueve y se acerca sin saltos a la vista, mantener apretado suma una parada y se ve bien. En la primera prueba se veía muy oscuro: de ahí el mapa siempre claro.
  - **El trabajo se frena ahí** hasta que el dueño lo confirma.
  - **Si la vista web no puede dibujar el mapa (WebGL), o lo dibuja pero no anda suelto,** se vuelve a esta decisión con el dueño antes de seguir. Pasar al motor nativo pide la app de prueba propia, y para el iPhone, la cuenta de Apple.
- **Dónde va:** en el mismo PR #23, que todavía no se mezcló.
  - Google Maps nunca llega a `main`: las dependencias, `app.config.ts`, las variables y el secreto de Google no se suman, en lugar de sumarse y después borrarse.
  - La entrada del registro de cambios del 6 de diciembre se reescribe.
  - La 0015 queda como «Reemplazada por 0016» para que conste por qué se dejó Google.
- **Las claves de Google:** el secreto `GOOGLE_MAPS_SERVER_API_KEY` nunca se cargó. La clave de la web que ya existe la borra el dueño en Google Cloud, junto con su línea en `.env`.
- **La cuenta de Stadia** la abre el dueño, en el plan gratis, y carga la clave como secreto de Supabase.
  - Hasta entonces, las pruebas usan respuestas de ejemplo de la documentación de Stadia, y la app dice «Las rutas todavía no están configuradas en el servidor».
  - La función nueva se publica con el conector de Supabase.
- **El buscador:** la revisión de las condiciones de Apple y de Google no frena este cambio. Queda como nota pendiente del roadmap.
- **Lo que hay que confirmar en la documentación de cada uno, sin dar nada por sabido:**
  - De Stadia: la dirección de la Unión Europea y el formato de la ruta. La línea viene codificada con 6 decimales; la distancia, en kilómetros, y el tiempo, en segundos.
  - De OpenFreeMap: los nombres de las capas de OpenMapTiles y de sus fuentes.
- **Queda a criterio de quien construye:** los tonos exactos de `ColoresDelMapa`, los anchos de las calles por nivel de zoom y desde qué zoom aparecen los nombres.
- **Documentación:** `mapa-y-ubicacion.md`, `arquitectura.md`, `desarrollo.md` (dependencias y variables), `identidad-visual.md` (el mapa y el punto de tu ubicación), `producto.md`, `CLAUDE.md`, `README.md`, el roadmap y el registro de cambios.
