# Mapa y ubicación

La pestaña **Mapa**, el círculo del medio de la barra: tu ubicación, las paradas que elegís y la ruta en moto entre ellas. El mapa es propio y siempre claro: lo dibuja MapLibre con un estilo nuestro sobre las calles de OpenStreetMap, con el aspecto de las apps de navegación. Por qué está armada así: [decisión 0016](decisiones/0016-mapa-propio-con-maplibre.md), que reemplazó a la [0015](decisiones/0015-mapa-con-google-maps.md); su aspecto, [decisión 0017](decisiones/0017-mapa-con-aspecto-de-navegacion.md).

## Cómo funciona

1. Al entrar, si todavía no diste la ubicación, arriba aparece **Usá tu ubicación** con para qué se usa. *Usar mi ubicación* abre el cartel del sistema; *Ahora no* lo cierra hasta la próxima vez que abras la app. Si la negaste, ofrece *Abrir ajustes*. Sin ubicación el mapa anda igual: arranca en el Obelisco y la ruta sale de la primera parada.
2. Para sumar una parada: **mantené apretado el mapa** (en la web, un clic; el doble clic solo acerca el mapa) o **buscá una dirección** arriba (calle, número y ciudad; si no decís el país, busca en la Argentina). La parada aparece enseguida con sus coordenadas y después toma el nombre de la calle.
3. Con la primera parada aparece la tarjeta de abajo; sin paradas, el mapa queda libre. La tarjeta lista las paradas en orden. La última es el **destino** y va en lima; las otras, en verde. Cada una se puede subir, bajar o quitar, y *Borrar todo* las saca todas. Hasta 10.
4. **La ruta se traza sola.** Un momento después de sumar, mover o quitar una parada (o cuando llega tu ubicación por primera vez), la pide en moto desde tu ubicación (o desde la primera parada) pasando por todas, la dibuja por las calles y muestra la distancia y el tiempo. Mientras la pide, la tarjeta dice *Trazando la ruta por las calles…*; con la ruta, avisa que la ruta en moto de Stadia Maps todavía está en prueba. Si falla, dice por qué y ofrece *Probar de nuevo*. Que te muevas no la vuelve a pedir, y sumar varias paradas seguidas hace un solo pedido.

Abajo a la derecha, justo encima de la tarjeta (o abajo de todo, sin paradas), van siempre los créditos de los datos de las calles (OpenFreeMap, OpenMapTiles y OpenStreetMap), también sin conexión. En el teléfono, tocar uno abre su página en el navegador sin salir del mapa.

En **modo de prueba** (sin Supabase) las paradas se unen con líneas rectas punteadas y la tarjeta lo dice. Si la función de la ruta no está publicada o le falta su clave, también van en recta y la tarjeta dice que las rutas todavía no están configuradas.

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
| `src/components/mapa/mapa-de-paradas.tsx` | El mapa: un componente DOM (`'use dom'`) con MapLibre (`maplibre-gl`). En la web se muestra tal cual y en el teléfono, dentro de una vista web. Le pasa los datos al estilo, pone las paradas, mueve la cámara, avisa el punto elegido, sube los créditos encima de la tarjeta y, en el teléfono, manda sus enlaces a la app. Las paradas, la ruta y tu ubicación pasan por `useMismoContenido`, que deja la anterior si llega una igual. |
| `src/components/mapa/panel-de-paradas.tsx` | La tarjeta de abajo, que aparece con la primera parada: lista, cómo va la ruta, el aviso de que la ubicación y las paradas pasan por Stadia Maps, errores, *Probar de nuevo* y *Borrar todo*. |
| `src/components/mapa/buscador-de-direcciones.tsx` | El buscador de arriba, solo en el teléfono. |
| `src/components/mapa/numero-de-parada.tsx` | El círculo con el número de la parada en la lista del panel. En el mapa, el mismo círculo lo pone `mapa-de-paradas.tsx`. |
| `src/components/mapa/comun.ts` | Las propiedades del mapa, el centro inicial, el zoom al ir a tu ubicación y qué línea dibujar. También `enElTelefono` (si el mapa corre en la vista web del teléfono), `mismoContenido` (si lo que llega es igual a lo que había) y `encuadrar` (el margen de la tarjeta y el encuadre de la ruta, en un solo paso). |
| `src/lib/estilo-del-mapa.ts` | El estilo propio, siempre claro, con el aspecto de las apps de navegación ([decisión 0017](decisiones/0017-mapa-con-aspecto-de-navegacion.md)) y `ColoresDelMapa` de `src/constants/theme.ts`: tierra, agua, parques y plazas, calles, avenidas y autopistas, flechas de mano única, trenes y nombres (calles, barrios, plazas y algunos lugares, sin íconos), más la línea de la ruta y tu ubicación. Las calles salen de OpenFreeMap. Los créditos de los datos (`CREDITOS`) van fijos acá. |
| `src/lib/toque-largo.ts` | Mantener apretado el mapa en el teléfono: avisa a los 500 ms si el dedo no se movió más de 10 px y no hay dos dedos. |
| `src/lib/clic-simple.ts` | El clic en el mapa de la web: espera 300 ms por si es un doble clic, que solo acerca el mapa. |
| `src/hooks/use-ubicacion.ts` | El permiso y tu ubicación, solo mientras la pestaña está a la vista. |
| `src/lib/paradas.ts` | Sumar, quitar y mover paradas, armar los tramos de la ruta (origen, intermedias y destino) y la caja que la encierra para encuadrarla. |
| `src/lib/direcciones.ts` | Buscar una dirección y ponerle nombre a un punto con el buscador del sistema. |
| `src/lib/ruta.ts` | Pide la ruta a la función `calcular-ruta`, traduce sus errores al español y dice si hay ruta por las calles (`hayRutaPorLasCalles`: no en modo de prueba). `crearTurnos` numera los pedidos: solo vale la respuesta del último. |
| `src/lib/formato.ts` | `formatearDistancia` («12,3 km») y `formatearDuracion` («1 h 20 min»). |
| `supabase/functions/calcular-ruta/index.ts` | La función de Supabase (corre en Deno): revisa la sesión y le pide la ruta a Stadia Maps. |
| `supabase/functions/calcular-ruta/ruta.ts` | Lo que la función hace con los datos: revisar el pedido, armar el de Stadia (Valhalla, perfil de moto), decodificar la línea, juntar los tramos y reconocer cuando no hay camino. También `pedirAStadia`, que corta el pedido si Stadia no termina de contestar en 10 s; recibe el `fetch` de afuera para que las pruebas no salgan a la red. Lo prueba Jest. |

Las pruebas están en `src/lib/__tests__/` (`paradas`, `direcciones`, `ruta`, `formato`, `estilo-del-mapa`, `toque-largo` y `clic-simple`), en `src/components/mapa/__tests__/` (`comun` y `babel`) y en `supabase/functions/calcular-ruta/__tests__/`.

## Privacidad

La ubicación es un dato personal (Ley 25.326 y ISO/IEC 27701), así que:

- Se pide solo **mientras usás la app**. iOS no pide «siempre» ni el sensor de movimiento: `app.json` los deja afuera.
- Antes del cartel del sistema, la app dice para qué la usa y que no la guarda. Sin darla, el mapa anda igual.
- Se sigue solo mientras la pestaña Mapa está a la vista, con precisión media y cada 25 m.
- La ubicación, las paradas y la ruta viven en la memoria de la app. No van al almacenamiento del teléfono ni a la base de Supabase, y se pierden al cerrarla.
- La ruta se pide sola cuando cambian las paradas: tu ubicación y las paradas pasan por la función de Supabase hacia Stadia Maps, que las procesa en la Unión Europea (destino adecuado para la Ley 25.326). Solo viajan las coordenadas. La función no las guarda y en sus registros solo anota el estado de la respuesta de Stadia. La tarjeta lo avisa en cuanto sumás la primera parada, antes de que salga el pedido, que espera 600 ms. Antes lo decía la tarjeta vacía, antes de la primera parada, pero el dueño pidió sacarla (2026-12-08).
- Para dibujar las calles, el mapa las pide a OpenFreeMap, que recibe la dirección IP y la zona del mapa que se mira. No recibe tus coordenadas ni las paradas, pero como el mapa va a tu ubicación y encuadra la ruta, con la zona sabe más o menos dónde estás.
- Al buscar una dirección o nombrar un punto, el texto o las coordenadas van al buscador del sistema (Apple en iOS, Google en Android).

## Configuración (una sola vez)

Sin nada de esto la pestaña ya anda: el mapa no pide ninguna clave y las paradas se unen en línea recta. Esto hace falta para la ruta por las calles.

### 1. Cuenta de Stadia Maps

1. Crear una cuenta en [Stadia Maps](https://client.stadiamaps.com/signup/), en el plan gratis. Alcanza para desarrollar y probar; para abrir la app al público hace falta el plan Starter ([decisión 0016](decisiones/0016-mapa-propio-con-maplibre.md)).
2. En el panel de Stadia, crear una propiedad (*property*) para MotoYa y, dentro, una clave de API (*API key*).
3. La clave nunca va en la app ni en `.env.local`: solo en el secreto de Supabase del paso siguiente.

### 2. Función de Supabase

1. En el panel de Supabase, **Edge Functions → Secrets**, agregar `STADIA_MAPS_API_KEY` con la clave de Stadia. Desde el panel, para que la clave no quede en el historial de la terminal.
2. Publicar la función:

   ```powershell
   npx supabase login
   ```

   ```powershell
   npx supabase functions deploy calcular-ruta --project-ref <ref-del-proyecto>
   ```

   La revisión del token (`verify_jwt`) queda prendida, como viene: solo llega a la función quien tiene sesión. También se le puede pedir a Claude, que la publica con el conector de Supabase. Cada cambio en `supabase/functions/calcular-ruta/` se publica de nuevo de la misma forma.

Hasta que esté publicada y con su secreto, la tarjeta dice que las rutas todavía no están configuradas, ofrece *Probar de nuevo* y las paradas siguen en línea recta. `src/lib/ruta.ts` lo distingue de «no hay camino» por el código que manda la función (`sin-ruta`, `sin-clave`). En la web, mientras la función no esté publicada, dice «No pudimos trazar la ruta. Revisá la conexión…»: Supabase contesta sin los permisos de CORS y el navegador no deja leer la respuesta. Publicada, la función ya los manda.

### 3. Arrancar Expo

Mientras `expo-dev-client` no esté instalado, `npx expo start` abre **Expo Go**, como siempre:

```powershell
npx expo start --tunnel -c
```

Con la [app de prueba propia](desarrollo.md#app-de-prueba-propia-development-build) instalada (y `expo-dev-client` en el proyecto), `npx expo start --dev-client --tunnel`. Desde entonces, para volver a Expo Go hay que sumar `--go`.

## Errores conocidos

- **«Unable to find the 'DomWebView' view with tag…» en el iPhone.** Es un error de Expo 58, no del mapa ([expo/expo#52503](https://github.com/expo/expo/issues/52503) y [#54028](https://github.com/expo/expo/issues/54028), abiertos): al montar un componente DOM, Expo le manda los datos a la vista web antes de que el iPhone la registre y no atrapa el error. Los vuelve a mandar cuando la vista está lista, así que el mapa anda igual. `mapa.tsx` oculta ese aviso, y solo ese, con `LogBox.ignoreLogs`. Hay que sacarlo cuando Expo publique el arreglo.
- **El mapa sin calles en el iPhone, con `DOM  ERROR  null` en la terminal (arreglado).** En los componentes DOM, el preset de Babel de Expo pasa todo a JavaScript viejo, también `node_modules`, para las vistas web viejas de Android, y suma funciones auxiliares arriba de cada archivo. MapLibre arma el código de sus hilos de trabajo, los que convierten los datos de OpenFreeMap en calles, copiando dos de sus funciones como texto, y esas auxiliares quedaban afuera: los hilos se caían al arrancar con «Can't find variable: _wrapNativeSuper». Expo pasa a la terminal todo error que llega a la vista web, y estos llegan sin el objeto del error, por eso decía `null`. En la web no pasaba, porque ahí no se convierten las clases. Arreglo: `babel.config.js` deja el archivo de MapLibre como viene, ya compilado para navegadores, y su prueba (`src/components/mapa/__tests__/babel.test.ts`) lo cuida. Con eso, MapLibre tampoco anda en las vistas web muy viejas de Android, pero MapLibre 5 ya pide WebGL 2 para funcionar.
- **En el teléfono, un toque simple sumaba una parada (arreglado).** `mapa-de-paradas.tsx` se fijaba si estaba en el teléfono al cargar el archivo, pero Expo define `process.env.EXPO_DOM_HOST_OS` recién después, al montar el componente DOM (`registerDOMComponent`): el mapa creía estar en la web y escuchaba clics. Ahora pregunta `enElTelefono()` dentro del efecto, cuando el mapa ya está armado.
- **En el teléfono, la cámara volvía a encuadrar la ruta cada vez que te movías (arreglado).** Expo le manda a la vista web todas las propiedades de nuevo en cada render de la pantalla, y las listas llegan nuevas aunque sean iguales. Los efectos del mapa dependían de que la lista fuera otra; ahora `useMismoContenido` deja la anterior mientras el contenido no cambie.

## Pendiente

- **Confirmar en el iPhone los arreglos de la revisión final del PR #23** (hechos el 2026-12-06, ver el [registro de cambios](registro-de-cambios.md)). En la web ya se comprobaron; en el teléfono hay que arrancar la app de cero, porque una recarga en caliente puede esconder el primero:
  - un toque simple no suma nada y mantener apretado medio segundo sí suma una parada;
  - con una ruta trazada, acercarse a una parte y caminar unos metros: la cámara se queda donde la dejaste;
  - al llegar la ruta, se ve entera por encima de la tarjeta;
  - los créditos se leen encima de la tarjeta, y tocar «© OpenStreetMap» abre su página en el navegador y al volver el mapa sigue ahí (también en Android, donde antes la página tapaba el mapa).
- **Botón «Iniciar»: el recorrido en tiempo real hasta el destino.** Lo pidió el dueño el 2026-12-06; falta escribir el diseño. Pidió:
  - un botón *Iniciar* para empezar el recorrido hasta el destino;
  - que se vean la ruta y la flecha de hacia dónde vas;
  - que el mapa gire con vos y se vea en perspectiva, siempre como si fueras el conductor.

  Camino acordado con el dueño: un modo recorrido en este mismo mapa (MapLibre en el componente DOM, así sigue andando en Expo Go), con la cámara inclinada detrás de la flecha, la flecha en el tercio de abajo de la pantalla y el mapa girando según hacia dónde vas. Descartados: el MapLibre nativo, que necesita la app de prueba propia y la cuenta paga de Apple (queda de plan B si en la vista web no anda fluido), y abrir Google Maps o Waze, que te saca de MotoYa y deja de lado la ruta en moto de Stadia.

  Propuestas que el dueño no objetó y hay que confirmar en el diseño: la pantalla queda prendida durante el recorrido y se pausa al bloquear el teléfono o salir de la app (sin permiso «siempre»); se ven la distancia y el tiempo que faltan y un botón *Terminar*; cada parada se marca como pasada a unos 30 m y al llegar al destino dice «Llegaste»; si te salís de la ruta, se pide de nuevo desde donde estás; sin voz ni indicaciones de giro por ahora; durante el recorrido la ubicación se pide más seguido y con más precisión, y sigue solo en memoria.

  Próximos pasos: una prueba corta en el iPhone del mapa inclinado y girando (caminando o de acompañante, nunca manejando); una decisión propia con el diseño completo, leída antes por un revisor aparte; y un PR propio, después de los arreglos de arriba.
- Plan, alertas de gasto, inventario y respaldo de los proveedores del mapa antes de abrir la app: [Proveedores del mapa](roadmap/proveedores-del-mapa.md).
- Revisar si las condiciones de Apple y de Google permiten mostrar el buscador del teléfono sobre nuestro mapa: [Condiciones del buscador de direcciones](roadmap/condiciones-del-buscador.md).
- Contar en la [política de privacidad](roadmap/politica-de-privacidad-y-consentimiento.md) que la ubicación y las paradas pasan por Stadia Maps, que OpenFreeMap ve la zona del mapa, y que el buscador es el del teléfono (Apple o Google).
- Usar el mapa en los pedidos de viajes y envíos: [etapa 3](roadmap/etapa-3-mapa-y-ubicacion.md).
