# Mapa y ubicación

La pestaña **Mapa**, el círculo del medio de la barra: tu ubicación, las paradas que elegís y la ruta en moto entre ellas. El mapa es propio: lo dibuja MapLibre con un estilo nuestro sobre las calles de OpenStreetMap. Por qué está armada así: [decisión 0016](decisiones/0016-mapa-propio-con-maplibre.md), que reemplazó a la [0015](decisiones/0015-mapa-con-google-maps.md).

## Cómo funciona

1. Al entrar, si todavía no diste la ubicación, arriba aparece **Usá tu ubicación** con para qué se usa. *Usar mi ubicación* abre el cartel del sistema; *Ahora no* lo cierra hasta la próxima vez que abras la app. Si la negaste, ofrece *Abrir ajustes*. Sin ubicación el mapa anda igual: arranca en el Obelisco y la ruta sale de la primera parada.
2. Para sumar una parada: **mantené apretado el mapa** (en la web, un clic) o **buscá una dirección** arriba (calle, número y ciudad; si no decís el país, busca en la Argentina). La parada aparece enseguida con sus coordenadas y después toma el nombre de la calle.
3. La tarjeta de abajo lista las paradas en orden. La última es el **destino** y va en lima; las otras, en verde. Cada una se puede subir, bajar o quitar, y *Borrar todo* las saca todas. Hasta 10.
4. **Trazar ruta** pide la ruta en moto desde tu ubicación (o desde la primera parada) pasando por todas, y muestra la distancia y el tiempo. Debajo avisa que la ruta para moto de Google todavía está en prueba. Cualquier cambio en las paradas borra la ruta, para que no quede una vieja.

En **modo de prueba** (sin Supabase), o si la función de la ruta no está publicada, las paradas se unen con líneas rectas punteadas y *Trazar ruta* explica por qué.

| Dónde | Mapa | Buscar una dirección |
| --- | --- | --- |
| iPhone (Expo Go o app de prueba propia) | El propio | Sí, con el buscador de Apple |
| Android (Expo Go o build) | El propio | Sí, con el buscador de Google |
| Web | El propio | No: se suma con un clic en el mapa |

## Piezas del código

| Archivo | Qué hace |
| --- | --- |
| `src/app/(app)/(tabs)/mapa.tsx` | La pantalla: las paradas, la ruta, el aviso de ubicación y el armado de todo. |
| `src/components/boton-mapa.tsx` | El círculo del medio de la barra (ver [identidad-visual.md](identidad-visual.md#piezas)). |
| `src/components/mapa/mapa-de-paradas.tsx` | El mapa: un componente DOM (`'use dom'`) con MapLibre (`maplibre-gl`). En la web se muestra tal cual y en el teléfono, dentro de una vista web. Le pasa los datos al estilo, pone las paradas, mueve la cámara y avisa el punto elegido. |
| `src/components/mapa/panel-de-paradas.tsx` | La tarjeta de abajo: lista, ruta, errores y botones. |
| `src/components/mapa/buscador-de-direcciones.tsx` | El buscador de arriba, solo en el teléfono. |
| `src/components/mapa/numero-de-parada.tsx` | El círculo con el número de la parada en la lista del panel. En el mapa, el mismo círculo lo pone `mapa-de-paradas.tsx`. |
| `src/components/mapa/comun.ts` | Las propiedades del mapa, el centro inicial, el zoom al ir a tu ubicación y qué línea dibujar. |
| `src/lib/estilo-del-mapa.ts` | El estilo propio: tierra, agua, parques, calles y nombres con la paleta de la app, más la línea de la ruta y tu ubicación. Las calles salen de OpenFreeMap. |
| `src/lib/toque-largo.ts` | Mantener apretado el mapa en el teléfono: avisa a los 500 ms si el dedo no se movió más de 10 px y no hay dos dedos. |
| `src/hooks/use-ubicacion.ts` | El permiso y tu ubicación, solo mientras la pestaña está a la vista. |
| `src/lib/paradas.ts` | Sumar, quitar y mover paradas, armar los tramos de la ruta (origen, intermedias y destino) y la caja que la encierra para encuadrarla. |
| `src/lib/direcciones.ts` | Buscar una dirección y ponerle nombre a un punto con el buscador del sistema. |
| `src/lib/ruta.ts` | Pide la ruta a la función `calcular-ruta` y traduce sus errores al español. |
| `src/lib/formato.ts` | `formatearDistancia` («12,3 km») y `formatearDuracion` («1 h 20 min»). |
| `supabase/functions/calcular-ruta/index.ts` | La función de Supabase (corre en Deno): revisa la sesión y le pide la ruta a Google. |
| `supabase/functions/calcular-ruta/ruta.ts` | Lo que la función hace sin red: revisar el pedido, armar el de Google y leer su respuesta. Lo prueba Jest. |

Las pruebas están en `src/lib/__tests__/` (`paradas`, `direcciones`, `ruta`, `formato`, `estilo-del-mapa` y `toque-largo`) y en `supabase/functions/calcular-ruta/__tests__/`.

## Privacidad

La ubicación es un dato personal (Ley 25.326 y ISO/IEC 27701), así que:

- Se pide solo **mientras usás la app**. iOS no pide «siempre» ni el sensor de movimiento: `app.json` los deja afuera.
- Antes del cartel del sistema, la app dice para qué la usa y que no la guarda. Sin darla, el mapa anda igual.
- Se sigue solo mientras la pestaña Mapa está a la vista, con precisión media y cada 25 m.
- La ubicación, las paradas y la ruta viven en la memoria de la app. No van al almacenamiento del teléfono ni a la base de Supabase, y se pierden al cerrarla.
- Al trazar la ruta, tu ubicación y las paradas pasan por la función de Supabase hacia Google. La función no las guarda y en sus registros solo anota el código de error de Google. La tarjeta lo avisa antes de tocar *Trazar ruta*.
- Al buscar una dirección o nombrar un punto, el texto o las coordenadas van al buscador del sistema (Apple en iOS, Google en Android).

## Configuración (una sola vez)

Sin nada de esto la pestaña ya anda: Apple Maps en el iPhone con Expo Go, Google Maps en Android y líneas rectas entre las paradas. Esto hace falta para Google Maps en la web y en el iPhone, y para la ruta por las calles.

### 1. Proyecto de Google Cloud

1. En [Google Cloud Console](https://console.cloud.google.com), crear un proyecto (o usar el de Google, el del ingreso con Google) con una cuenta de facturación.
2. Activar estas APIs: **Maps SDK for iOS**, **Maps SDK for Android**, **Maps JavaScript API** y **Routes API**.
3. En **Facturación → Presupuestos y alertas**, poner un presupuesto con alertas. Google cobra por uso, con un cupo gratis por mes.

### 2. Claves

Cuatro claves, en **APIs y servicios → Credenciales → Crear credenciales → Clave de API**, cada una limitada a lo suyo:

| Clave | Restricción de aplicación | Restricción de API | Dónde va |
| --- | --- | --- | --- |
| iOS | Apps de iOS: `com.motosargentina.app` | Maps SDK for iOS | `GOOGLE_MAPS_IOS_API_KEY` |
| Android | Apps de Android: `com.motosargentina.app` y la huella SHA-1 del certificado (la muestra `npx eas-cli@latest credentials -p android`) | Maps SDK for Android | `GOOGLE_MAPS_ANDROID_API_KEY` |
| Web | Sitios web: `http://localhost:8081/*` y el dominio de la app cuando exista | Maps JavaScript API | `EXPO_PUBLIC_GOOGLE_MAPS_WEB_API_KEY` |
| Servidor | Ninguna (las funciones de Supabase no tienen una IP fija) | Solo Routes API | Secreto `GOOGLE_MAPS_SERVER_API_KEY` de Supabase |

A la del servidor, además, ponerle un límite por día en **Routes API → Cuotas**, porque no se puede atar a una app.

Las claves de iOS, Android y web quedan dentro de la app y cualquiera las puede ver: por eso se limitan. La del servidor nunca va en la app ni en `.env.local`.

### 3. Map ID de la web

Los marcadores del mapa de la web necesitan un Map ID. En **Google Maps Platform → Administración de mapas → Crear ID de mapa**, tipo JavaScript, y copiarlo en `EXPO_PUBLIC_GOOGLE_MAPS_WEB_MAP_ID`. Vacío, la app usa `DEMO_MAP_ID`, que sirve solo para probar.

### 4. Variables

En `.env.local` (no se sube a GitHub; la plantilla es `.env.example`):

```
EXPO_PUBLIC_GOOGLE_MAPS_WEB_API_KEY=
EXPO_PUBLIC_GOOGLE_MAPS_WEB_MAP_ID=
GOOGLE_MAPS_IOS_API_KEY=
GOOGLE_MAPS_ANDROID_API_KEY=
```

Las dos del teléfono solo sirven para la app de prueba propia: en la computadora (`npx expo run:ios`) salen de acá, y con EAS, de sus variables (paso 6). Expo Go no las usa.

### 5. Función de Supabase

1. En el panel de Supabase, **Edge Functions → Secrets**, agregar `GOOGLE_MAPS_SERVER_API_KEY` con la clave del servidor. Desde el panel, para que la clave no quede en el historial de la terminal.
2. Publicar la función:

   ```powershell
   npx supabase login
   ```

   ```powershell
   npx supabase functions deploy calcular-ruta --project-ref <ref-del-proyecto>
   ```

   La revisión del token (`verify_jwt`) queda prendida, como viene: solo llega a la función quien tiene sesión. También se le puede pedir a Claude, que la publica con el conector de Supabase.

Hasta que esté publicada y con su secreto, *Trazar ruta* dice que las rutas todavía no están configuradas y las paradas siguen en línea recta. `src/lib/ruta.ts` lo distingue de «no hay camino» por el código que manda la función (`sin-ruta`, `sin-clave`). En la web, mientras la función no esté publicada, dice «No pudimos trazar la ruta. Revisá la conexión…»: Supabase contesta sin los permisos de CORS y el navegador no deja leer la respuesta. Publicada, la función ya los manda.

### 6. App de prueba propia (Google Maps en el iPhone)

Es la misma app de prueba propia (development build) que pide la isla dinámica. Cómo armarla, con lo que hace falta (la cuenta paga de Apple Developer, instalar `expo-dev-client`, registrar el iPhone y compilar con EAS): [desarrollo.md](desarrollo.md#app-de-prueba-propia-development-build). Para el mapa se suma esto, antes de compilar:

1. En expo.dev, en el proyecto, **Environment variables**: crear `GOOGLE_MAPS_IOS_API_KEY` y `GOOGLE_MAPS_ANDROID_API_KEY`, con visibilidad *Secret*, en los entornos de EAS que se usen (`development` para la app de prueba; `preview` y `production` más adelante).
2. Si `npx eas-cli@latest init` avisa que no puede escribir en `app.config.ts`, copiar el `projectId` que muestra en `app.json`, dentro de `expo.extra.eas.projectId`.
3. Para Android, la huella SHA-1 que pide la restricción de la clave (paso 2) existe recién cuando EAS crea el certificado, en la primera compilación de Android. La clave se puede crear antes y sumarle la restricción después, con la huella que muestra `npx eas-cli@latest credentials -p android`.

Sin la clave de iOS, la app de prueba muestra Apple Maps, igual que Expo Go: `app.config.ts` le avisa a la app si se armó con la clave (`extra.mapaDeGoogleEnIos`). Sin la de Android, la compilación de Android se corta con un error que lo dice, porque ahí el mapa siempre es de Google y sin clave la pestaña se cerraría.

Conviene tener las mismas claves en `.env.local` y en EAS: con la app de prueba, la configuración que lee la app sale de la computadora que corre Expo.

### 7. Arrancar Expo

Mientras `expo-dev-client` no esté instalado, `npx expo start` abre **Expo Go**, como siempre:

```powershell
npx expo start --tunnel -c
```

Con la app de prueba propia instalada (y `expo-dev-client` en el proyecto), `npx expo start --dev-client --tunnel`. Desde entonces, para volver a Expo Go hay que sumar `--go`.

## Pendiente

- Claves de producción limitadas, cuotas, alertas y Map ID propio: [Claves de Google Maps](roadmap/claves-de-google-maps.md).
- Contar en la [política de privacidad](roadmap/politica-de-privacidad-y-consentimiento.md) que la ubicación pasa por Google y Apple.
- Usar el mapa en los pedidos de viajes y envíos: [etapa 3](roadmap/etapa-3-mapa-y-ubicacion.md).
