---
area: Mapa
clase: Decisión
tipo: decision
estado: Reemplazada por 0016
fecha: 2026-12-06
---
# 0015 — Mapa con Google Maps, ruta por una función de Supabase y ubicación solo en memoria

**Reemplazada por la [decisión 0016](0016-mapa-propio-con-maplibre.md).** Google no deja mostrar su ruta sobre un mapa que no sea de Google, y el dueño eligió un mapa propio con rutas abiertas. Queda acá para que conste por qué se dejó Google: nada de esto llegó a `main`.

## Contexto

El dueño pidió una pestaña **Mapa** en el medio de la barra, con un botón circular más grande: un Google Maps donde elegir un destino o varios. Es el primer paso de la [etapa 3](../roadmap/etapa-3-mapa-y-ubicacion.md).

Lo que importa:

- **Google Maps en el iPhone necesita un development build.** Expo Go trae `react-native-maps`, pero en iOS solo con Apple Maps: el SDK de Google para iOS no viene adentro.
- **La web también tiene que andar.** `react-native-maps` no funciona en la web.
- **La ruta entre paradas** (Routes API de Google) se paga por pedido. Si la clave viaja en la app, cualquiera la puede sacar y usarla a nuestra cuenta. Google recomienda pedirla desde un servidor propio.
- **La ubicación es un dato personal** (Ley 25.326, ISO/IEC 27701 y control 5.34 de la 27001). Se pide con un motivo claro, solo lo necesario, y no se guarda ni se manda sin necesidad.

## Decisión

- **Teléfono:** `react-native-maps` con el proveedor de Google, en la app de prueba propia (development build) que arma EAS, la misma de la isla dinámica ([decisión 0014](0014-isla-dinamica-con-expo-widgets.md)). `app.config.ts` le mete las claves de iOS y Android al armarla. En Expo Go el iPhone muestra Apple Maps y Android, Google Maps, así se puede seguir probando sin armar nada. Si la app de prueba se armó sin la clave de iOS, también muestra Apple Maps: así la clave no frena la compilación de la isla.
- **Web:** `@vis.gl/react-google-maps` (Maps JavaScript API), con una clave limitada a nuestros dominios y un Map ID. Sin clave, la pestaña muestra un aviso en lugar del mapa.
- **Elegir paradas:** mantener apretado el mapa (en la web, un clic) o buscar una dirección con el buscador del propio sistema (`expo-location`, gratis; Apple en iOS y Google en Android). Hasta 10 paradas en orden, la última es el destino; se suben, se bajan y se quitan.
- **Ruta:** la pide la función de Supabase `calcular-ruta`, que guarda la clave de Google como secreto y solo atiende a quien tiene sesión (`withSupabase({ auth: 'user' })` y la revisión del token de la plataforma, `verify_jwt`, que queda prendida). Usa el modo `TWO_WHEELER`, la ruta para moto, que Google todavía tiene en prueba: la app lo avisa debajo de la ruta. En modo de prueba, sin sesión o sin servidor, las paradas se unen con líneas rectas punteadas.
- **Privacidad:**
  - Solo el permiso «mientras usás la app». `app.json` saca los textos de «siempre» y de movimiento, así iOS no los pide.
  - Antes del cartel del sistema, la app muestra para qué la usa y que no la guarda. Se puede seguir sin darla.
  - La ubicación se sigue solo mientras la pestaña Mapa está a la vista.
  - La ubicación, las paradas y la ruta viven en memoria: no van al almacenamiento del teléfono ni a la base de Supabase. La función no guarda nada y en sus registros solo escribe el código de error de Google, nunca coordenadas.

Se descartaron:

- **`expo-maps`**, el módulo oficial de Expo: en iOS dibuja solo Apple Maps, no anda en la web y también necesita un development build.
- **Apple Maps u OpenStreetMap:** el dueño pidió Google Maps.
- **Llamar a la Routes API desde la app:** la clave quedaría a la vista y sin límite de quién la usa.
- **Buscar con Google Places:** cobra cada búsqueda y necesita otra clave en la app. El buscador del sistema alcanza con calle, número y ciudad.
- **Abrir la app de Google Maps con las paradas:** el dueño quiere la ruta dentro de MotoYa.

## Consecuencias

- Hay cuatro claves de Google (iOS, Android, web y la del servidor), cada una limitada a su app o su dominio y a su API. Las de la app viajan dentro de ella y se pueden ver: por eso se limitan. La del servidor solo vive en los secretos de Supabase. Cómo sacarlas y limitarlas: [mapa-y-ubicacion.md](../mapa-y-ubicacion.md).
- Para ver Google Maps en el iPhone hace falta la app de prueba propia, armada con EAS y con la clave de iOS, y para instalarla en un iPhone, la cuenta paga de Apple Developer.
- No suma `expo-dev-client`: se instala recién con la primera compilación, como dice la decisión 0014, así `npx expo start` sigue abriendo Expo Go.
- Google cobra por uso, con un cupo gratis por mes. Antes de abrir la app a más gente hay que poner cuotas y alertas de presupuesto ([nota del roadmap](../roadmap/proveedores-del-mapa.md), que con la 0016 pasó a ser la de los proveedores del mapa).
- La ubicación y las paradas pasan por Google (mapa, ruta y buscador en Android) y por Apple (buscador y mapa en iOS), fuera del país. La [política de privacidad](../roadmap/politica-de-privacidad-y-consentimiento.md) tiene que decirlo.
- La ruta en moto de Google puede mandar por caminos que no convienen mientras siga en prueba. Si cambia o se discontinúa, alcanza con cambiar `travelMode` en `supabase/functions/calcular-ruta/ruta.ts`.
- Si más adelante los pedidos de viajes y envíos usan el mapa, las paradas van a necesitar guardarse en Supabase. Eso es una decisión nueva, con sus reglas de acceso (RLS).
