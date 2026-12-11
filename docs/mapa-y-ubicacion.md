# Mapa y ubicación

La pestaña **Mapa**, el círculo del medio de la barra: tu ubicación, el destino que elegís y la ruta en moto hasta él. Los mapas propios que se arman por etapas (el Valhalla propio, Photon, PMTiles, el seguimiento en vivo) están en [motoya-maps.md](motoya-maps.md). El mapa es propio y siempre claro: lo dibuja MapLibre con un estilo nuestro sobre las calles de OpenStreetMap, con el aspecto de las apps de navegación. Por qué está armada así: [decisión 0016](decisiones/0016-mapa-propio-con-maplibre.md), que reemplazó a la [0015](decisiones/0015-mapa-con-google-maps.md); su aspecto, [decisión 0017](decisiones/0017-mapa-con-aspecto-de-navegacion.md); la hoja de abajo, el destino único y los créditos, [decisión 0018](decisiones/0018-hoja-de-abajo-y-un-solo-destino.md).

## Cómo funciona

1. Al entrar, si todavía no diste la ubicación, arriba aparece **Usá tu ubicación** con para qué se usa. *Usar mi ubicación* abre el cartel del sistema; *Ahora no* lo cierra hasta la próxima vez que abras la app. Si la negaste, ofrece *Abrir ajustes*. Sin ubicación el mapa anda igual y arranca en el Obelisco.
2. Abajo está la **hoja «¿Adónde vas?»**, pegada a la barra de pestañas. Se arrastra hacia abajo para esconderla (queda la manija) y hacia arriba para volver a verla; tocar la manija hace lo mismo. En el teléfono, tocar «¿Adónde vas?» abre el **buscador en toda la pantalla**, con el campo arriba (sin el título «Mapa») para que el teclado no tape nada, como en Waze: calle, número y ciudad (si no decís el país, busca en la Argentina). La flecha del campo, *Elegir en el mapa* o, en Android, el botón de volver lo cierran. En la web no hay buscador y la hoja lo dice.
3. Para elegir adónde vas: **mantené apretado el mapa** (en la web, un clic; el doble clic solo acerca el mapa) o **buscá la dirección**. El punto se marca con un círculo lima y la hoja se abre con su nombre (primero las coordenadas, después la calle) y **una sola opción, Ir hacia**, con el aviso de que tu ubicación y el destino pasan por nuestro servidor de rutas o por el de Stadia Maps, los dos en la Unión Europea. Si la dirección buscada quedaba fuera de la vista, el mapa va hasta ella. Hay un solo destino: elegir otro punto lo cambia, y la cruz vuelve a «¿Adónde vas?».
4. **Ir hacia** pide la ruta en moto desde tu ubicación, la dibuja por las calles y la hoja muestra «Tu ubicación → destino», en moto, con el tiempo grande y la distancia. Mientras la pide dice *Trazando la ruta por las calles…*; con la ruta, avisa que la ruta en moto todavía está en prueba y nombra a quien la calculó (MotoYa o Stadia Maps). Si falla, dice por qué y ofrece *Probar de nuevo*. Sin tu ubicación, la hoja pide que la dejes usar, vuelve el aviso de arriba y la ruta se pide cuando llega. Que te muevas no la vuelve a pedir.

Mientras el mapa arranca se ve **«Cargando el mapa…»**, sobre el color de la tierra del mapa: el círculo lima del botón Mapa da un latido y larga una onda, cada 1,6 s. Si el mapa llega en menos de 300 ms, no se ve. Se va con un fundido cuando el mapa muestra las primeras calles o cuando no pudo bajarlas (sin conexión queda el mapa vacío, con los créditos). La hoja queda encima, así que se puede buscar mientras tanto. Con «reducir movimiento», el círculo no late: solo cambia de opacidad.

Los créditos de los datos de las calles (© OpenMapTiles y © OpenStreetMap, los que piden las licencias) van abajo a la derecha, justo encima de la hoja, también sin conexión. Se ven en cuanto aparecen las calles y se pliegan en un botón ⓘ que los vuelve a mostrar: en cuanto movés el mapa o, si no lo tocás, a los tres segundos. La guía de OpenStreetMap pide cinco: es un desvío pendiente ([créditos del mapa](roadmap/creditos-del-mapa.md)). En el teléfono, tocar uno abre su página en el navegador sin salir del mapa.

En **modo de prueba** (sin Supabase) la ruta va en línea recta punteada y la hoja lo dice. Si la función de la ruta no está publicada o le falta su clave, también va en recta y la hoja dice que las rutas todavía no están configuradas.

| Dónde | Mapa | Buscar una dirección |
| --- | --- | --- |
| iPhone (Expo Go o app de prueba propia) | El propio | Sí, con el buscador de Apple |
| Android (Expo Go o build) | El propio | Sí, con el buscador de Google |
| Web | El propio | No: se elige con un clic en el mapa |

## Piezas del código

| Archivo | Qué hace |
| --- | --- |
| `src/app/(app)/(tabs)/mapa.tsx` | La pantalla: el destino, «Ir hacia», la ruta, el aviso de ubicación y el armado de todo. |
| `src/components/boton-mapa.tsx` | El círculo del medio de la barra (ver [identidad-visual.md](identidad-visual.md#piezas)). |
| `src/components/mapa/mapa-de-paradas.tsx` | El mapa: un componente DOM (`'use dom'`) con MapLibre (`maplibre-gl`). En la web se muestra tal cual y en el teléfono, dentro de una vista web. Le pasa los datos al estilo, marca el destino (y va hasta él si quedó fuera de la vista), mueve la cámara, avisa el punto elegido, avisa cuando ya se ven las calles (`onListo`, con el primer `idle` de MapLibre, o `error` si no pudo bajarlas), pone los créditos plegables encima de la hoja (los pliega solos a los tres segundos de ese aviso) y, en el teléfono, manda sus enlaces a la app. El destino, la ruta y tu ubicación pasan por `useMismoContenido`, que deja el anterior si llega uno igual. |
| `src/components/mapa/hoja-del-mapa.tsx` | La hoja de abajo: la manija, el arrastre para esconderla y mostrarla (react-native-gesture-handler y Reanimated, en el hilo de la interfaz) y lo que tapa del mapa (`onAltoVisible`). No lleva nada que se escriba, así que el teclado no la tapa. |
| `src/components/mapa/cargando-el-mapa.tsx` | «Cargando el mapa…»: tapa el mapa con el color de su tierra hasta que la pantalla recibe `onListo`. El círculo lima late y larga una onda (animaciones CSS de Reanimated); con «reducir movimiento», solo cambia de opacidad. Se va con un fundido. |
| `src/components/mapa/buscador-de-direcciones.tsx` | «¿Adónde vas?»: `CampoAdondeVas`, el botón de la hoja con forma de campo (en la web, el aviso de que se elige con un clic), y `BuscadorDeDirecciones`, el buscador del teléfono en toda la pantalla, con el campo arriba, la flecha para volver y *Elegir en el mapa*. Mientras está abierto, la pantalla esconde el título «Mapa». |
| `src/components/mapa/panel-de-destino.tsx` | Lo que muestra la hoja con un punto elegido: el nombre, *Ir hacia* y el aviso de adónde van tu ubicación y el destino; después, la ruta en moto con el tiempo, la distancia y quién la calculó, errores y *Probar de nuevo*. |
| `src/components/mapa/comun.ts` | Las propiedades del mapa, el centro inicial, el zoom al ir a tu ubicación y qué línea dibujar (`puntosDeLaLinea`: nada hasta *Ir hacia*). También `enElTelefono` (si el mapa corre en la vista web del teléfono), `mismoContenido` (si lo que llega es igual a lo que había), `encuadrar` (el margen de la hoja y el encuadre de la ruta, en un solo paso) y `plegarCreditos` (pliega los créditos en el ⓘ, como MapLibre al mover el mapa), con `CREDITOS_A_LA_VISTA_MS`, los tres segundos que quedan a la vista. |
| `src/lib/estilo-del-mapa.ts` | El estilo propio, siempre claro, con el aspecto de las apps de navegación ([decisión 0017](decisiones/0017-mapa-con-aspecto-de-navegacion.md)) y `ColoresDelMapa` de `src/constants/theme.ts`: tierra, agua, parques y plazas, calles, avenidas y autopistas, flechas de mano única, trenes y nombres (calles, barrios, plazas y algunos lugares, sin íconos), más la línea de la ruta y tu ubicación. Las calles salen de OpenFreeMap. Los créditos de los datos (`CREDITOS`, solo los que piden las licencias) van fijos acá. |
| `src/lib/toque-largo.ts` | Mantener apretado el mapa en el teléfono: avisa a los 500 ms si el dedo no se movió más de 10 px y no hay dos dedos. |
| `src/lib/clic-simple.ts` | El clic en el mapa de la web: espera 300 ms por si es un doble clic, que solo acerca el mapa. |
| `src/hooks/use-ubicacion.ts` | El permiso y tu ubicación, solo mientras la pestaña está a la vista. |
| `src/lib/paradas.ts` | El destino (`Parada`), los tramos de la ruta (origen, intermedias y destino; por ahora sin intermedias) y la caja que la encierra para encuadrarla. |
| `src/lib/direcciones.ts` | Buscar una dirección y ponerle nombre a un punto con el buscador del sistema. |
| `src/lib/ruta.ts` | Pide la ruta a la función `calcular-ruta`, traduce sus errores al español y dice si hay ruta por las calles (`hayRutaPorLasCalles`: no en modo de prueba). `crearTurnos` numera los pedidos: solo vale la respuesta del último. `nombreDelProveedor` dice a quién nombrar como autor de la ruta. La ruta trae también el precio sugerido, que usan los pedidos ([cotización](motoya-maps.md#cotización)). |
| `src/lib/formato.ts` | `formatearDistancia` («12,3 km») y `formatearDuracion` («1 h 20 min»). |
| `supabase/functions/calcular-ruta/index.ts` | La función de Supabase (corre en Deno): revisa la sesión, cuenta el pedido en la base con `gastar_pedido_de_ruta` (30 por hora por persona; si se pasa contesta 429 `tope`, y si no puede contar, 503 sin pedir la ruta), elige quién calcula la ruta con el interruptor `PROVEEDOR_DE_RUTAS` (Stadia Maps o el Valhalla propio, con Stadia de respaldo) y anota en los registros quién contestó y cuánto tardó, sin coordenadas ([MotoYa Maps](motoya-maps.md#el-interruptor)). |
| `supabase/functions/calcular-ruta/ruta.ts` | Lo que la función hace con los datos: revisar el pedido, elegir los proveedores (`proveedoresDeRuta`), armar el pedido para Valhalla (perfil de moto), decodificar la línea, juntar los tramos, reconocer cuando no hay camino y pasar al respaldo cuando el primero falla (`calcularRuta`). `pedirAlProveedor` corta el pedido si el proveedor no termina de contestar en 10 s; recibe el `fetch` de afuera para que las pruebas no salgan a la red. `respuestaParaLaApp` suma quién la calculó y el precio sugerido. Lo prueba Jest. |
| `supabase/functions/calcular-ruta/cotizacion.ts` | La tarifa y la cuenta del precio sugerido por kilómetros y minutos ([cotización](motoya-maps.md#cotización)). |

Las pruebas están en `src/lib/__tests__/` (`paradas`, `direcciones`, `ruta`, `formato`, `estilo-del-mapa`, `toque-largo` y `clic-simple`), en `src/components/mapa/__tests__/` (`comun` y `babel`) y en `supabase/functions/calcular-ruta/__tests__/` (`ruta` y `cotizacion`).

## Privacidad

La ubicación es un dato personal (Ley 25.326 y ISO/IEC 27701), así que:

- Se pide solo **mientras usás la app**. iOS no pide «siempre» ni el sensor de movimiento: `app.json` los deja afuera.
- Antes del cartel del sistema, la app dice para qué la usa y que no la guarda. Sin darla, el mapa anda igual.
- Se sigue solo mientras la pestaña Mapa está a la vista, con precisión media y cada 25 m.
- La ubicación, el destino y la ruta viven en la memoria de la app. No van al almacenamiento del teléfono ni a la base de Supabase, y se pierden al cerrarla.
- La ruta se pide al tocar *Ir hacia*: tu ubicación y el destino pasan por la función de Supabase hacia Stadia Maps o, con el interruptor de [MotoYa Maps](motoya-maps.md#el-interruptor) prendido, hacia nuestro servidor de rutas, con Stadia de respaldo. Los dos los procesan en la Unión Europea (destino adecuado para la Ley 25.326). Solo viajan las coordenadas, y nuestro servidor solo ve la dirección IP de Supabase, no la tuya. La función no las guarda y en sus registros solo anota quién contestó, su estado y cuánto tardó. La hoja lo avisa al lado de *Ir hacia*, antes del pedido. Elegir un punto no manda nada a ningún servidor de rutas.
- Para dibujar las calles, el mapa las pide a OpenFreeMap, que recibe la dirección IP y la zona del mapa que se mira. No recibe tus coordenadas ni el destino, pero como el mapa va a tu ubicación y encuadra la ruta, con la zona sabe más o menos dónde estás.
- Al buscar una dirección o nombrar un punto, el texto o las coordenadas van al buscador del sistema (Apple en iOS, Google en Android).

## Configuración (una sola vez)

Sin nada de esto la pestaña ya anda: el mapa no pide ninguna clave y la ruta va en línea recta. Esto hace falta para la ruta por las calles.

### 1. Cuenta de Stadia Maps

1. Crear una cuenta en [Stadia Maps](https://client.stadiamaps.com/signup/), en el plan gratis. Alcanza para desarrollar y probar; para abrir la app al público hace falta el plan Starter ([decisión 0016](decisiones/0016-mapa-propio-con-maplibre.md)).
2. En el panel de Stadia, crear una propiedad (*property*) para MotoYa y, dentro, una clave de API (*API key*).
3. La clave nunca va en la app ni en `.env.local`: solo en el secreto de Supabase del paso siguiente.

### 2. Función de Supabase

1. En el panel de Supabase, **Edge Functions → Secrets**, agregar `STADIA_MAPS_API_KEY` con la clave de Stadia. Desde el panel, para que la clave no quede en el historial de la terminal. El servidor de rutas propio suma `PROVEEDOR_DE_RUTAS`, `VALHALLA_URL` y `VALHALLA_TOKEN`: ver [el interruptor](motoya-maps.md#el-interruptor). Sin ellos, todo sigue con Stadia.
2. Publicar la función:

   ```powershell
   npx supabase login
   ```

   ```powershell
   npx supabase functions deploy calcular-ruta --project-ref <ref-del-proyecto>
   ```

   La revisión del token (`verify_jwt`) queda prendida, como viene: solo llega a la función quien tiene sesión. Si hace falta, se publica desde el panel o con la CLI de Supabase (el conector que usaba Claude se revocó el 2026-12-10, ver [Claves de Supabase y verificación en dos pasos](roadmap/claves-y-mfa.md)). Cada cambio en `supabase/functions/calcular-ruta/` se publica de nuevo de la misma forma.

Hasta que esté publicada y con su secreto, la hoja dice que las rutas todavía no están configuradas, ofrece *Probar de nuevo* y la ruta sigue en línea recta. `src/lib/ruta.ts` lo distingue de «no hay camino» por el código que manda la función (`sin-ruta`, `sin-clave`). Con el código `tope` dice que se pidieron muchas rutas en la última hora. En la web, mientras la función no esté publicada, dice «No pudimos trazar la ruta. Revisá la conexión…»: Supabase contesta sin los permisos de CORS y el navegador no deja leer la respuesta. Publicada, la función ya los manda.

### 3. Arrancar Expo

Mientras `expo-dev-client` no esté instalado, `npx expo start` abre **Expo Go**, como siempre:

```powershell
npx expo start --tunnel -c
```

Con la [app de prueba propia](desarrollo.md#app-de-prueba-propia-development-build) instalada (y `expo-dev-client` en el proyecto), `npx expo start --dev-client --tunnel`. Desde entonces, para volver a Expo Go hay que sumar `--go`.

## Errores conocidos

- **«Unable to find the 'DomWebView' view with tag…» en el iPhone.** Es un error de Expo 58, no del mapa ([expo/expo#52503](https://github.com/expo/expo/issues/52503) y [#54028](https://github.com/expo/expo/issues/54028), abiertos): al montar un componente DOM, Expo le manda los datos a la vista web antes de que el iPhone la registre y no atrapa el error. Los vuelve a mandar cuando la vista está lista, así que el mapa anda igual. `mapa.tsx` oculta ese aviso, y solo ese, con `LogBox.ignoreLogs`. Hay que sacarlo cuando Expo publique el arreglo.
- **«Unable to resolve "./../../../../../../src/components/mapa/mapa-de-paradas.tsx" from "node_modules\expo\dom\entry.js"» al abrir el Mapa (arreglado).** En modo desarrollo, Expo guarda en el código convertido de un componente `'use dom'` la ruta absoluta de su archivo. Metro guardaba esa conversión en una caché de la carpeta temporal de Windows, una sola para la carpeta principal y todos los worktrees. Como `mapa-de-paradas.tsx` tiene el mismo contenido y la misma ruta relativa en todas las copias, una copia reusaba la conversión de otra, con la ruta de esa otra copia adentro, y Metro no la encontraba porque está fuera de la carpeta que sirve. Después salía también el aviso de `DomWebView` (el de arriba), porque la vista web no llegaba a montarse. Arreglo: `metro.config.js` le da a cada copia su propia caché en `node_modules/.cache/metro` ([desarrollo.md](desarrollo.md#archivos-de-configuración)). En una copia que todavía no lo tiene, se arregla arrancando Expo con `--clear`.
- **El mapa sin calles en el iPhone, con `DOM  ERROR  null` en la terminal (arreglado).** En los componentes DOM, el preset de Babel de Expo pasa todo a JavaScript viejo, también `node_modules`, para las vistas web viejas de Android, y suma funciones auxiliares arriba de cada archivo. MapLibre arma el código de sus hilos de trabajo, los que convierten los datos de OpenFreeMap en calles, copiando dos de sus funciones como texto, y esas auxiliares quedaban afuera: los hilos se caían al arrancar con «Can't find variable: _wrapNativeSuper». Expo pasa a la terminal todo error que llega a la vista web, y estos llegan sin el objeto del error, por eso decía `null`. En la web no pasaba, porque ahí no se convierten las clases. Arreglo: `babel.config.js` deja el archivo de MapLibre como viene, ya compilado para navegadores, y su prueba (`src/components/mapa/__tests__/babel.test.ts`) lo cuida. Con eso, MapLibre tampoco anda en las vistas web muy viejas de Android, pero MapLibre 5 ya pide WebGL 2 para funcionar.
- **En el teléfono, un toque simple sumaba una parada (arreglado).** `mapa-de-paradas.tsx` se fijaba si estaba en el teléfono al cargar el archivo, pero Expo define `process.env.EXPO_DOM_HOST_OS` recién después, al montar el componente DOM (`registerDOMComponent`): el mapa creía estar en la web y escuchaba clics. Ahora pregunta `enElTelefono()` dentro del efecto, cuando el mapa ya está armado.
- **En el teléfono, la cámara volvía a encuadrar la ruta cada vez que te movías (arreglado).** Expo le manda a la vista web todas las propiedades de nuevo en cada render de la pantalla, y las listas llegan nuevas aunque sean iguales. Los efectos del mapa dependían de que la lista fuera otra; ahora `useMismoContenido` deja la anterior mientras el contenido no cambie.

## Pendiente

- **Confirmar en el iPhone los arreglos de la revisión final del PR #23** (hechos el 2026-12-06, ver el [registro de cambios](registro-de-cambios.md)). En la web ya se comprobaron; en el teléfono hay que arrancar la app de cero, porque una recarga en caliente puede esconder el primero:
  - un toque simple no elige nada y mantener apretado medio segundo sí elige el destino;
  - con una ruta trazada, acercarse a una parte y caminar unos metros: la cámara se queda donde la dejaste;
  - al llegar la ruta, se ve entera por encima de la hoja;
  - los créditos se leen encima de la hoja, y tocar «© OpenStreetMap» abre su página en el navegador y al volver el mapa sigue ahí (también en Android, donde antes la página tapaba el mapa).
- **Confirmar en el teléfono la hoja de abajo** ([decisión 0018](decisiones/0018-hoja-de-abajo-y-un-solo-destino.md)). En la web ya se comprobó:
  - arrastrarla hacia abajo la esconde y hacia arriba la muestra, también con un movimiento rápido y corto, sin saltos al soltarla;
  - tocar «¿Adónde vas?» abre el buscador en toda la pantalla, con el campo arriba, sin el título «Mapa» y con el teclado abierto; el teclado no tapa el campo ni el error (iPhone y Android). La flecha y *Elegir en el mapa* vuelven al mapa con el título, y en Android también el botón de volver;
  - el ⓘ de los créditos se puede tocar bien: mide 24 px, menos que los 44 que pide la guía de accesibilidad. Si cuesta, agrandarle el área de toque;
  - con «reducir movimiento» prendido, la hoja salta sin resorte.
- **Confirmar en el teléfono «Cargando el mapa…»** (hecho el 2026-12-08; en la web ya se comprobó). Arrancar la app de cero y entrar al Mapa: se ve la carga mientras la vista web arma el mapa (en modo desarrollo, varios segundos la primera vez), el latido va parejo y sin trabarse, se va cuando aparecen las calles y los créditos quedan desplegados tres segundos desde ahí. Con «reducir movimiento», solo cambia la opacidad.
- **Lo que falta del buscador de Waze.** El dueño mostró el de Waze el 2026-12-08 («algo así debería quedar»). Se hizo el buscador en toda la pantalla con el campo arriba. Quedó afuera:
  - **Guardados, Casa, Trabajo y Recientes:** guardan destinos, y la [decisión 0016](decisiones/0016-mapa-propio-con-maplibre.md) dice que el destino no se guarda en ningún lado. Hacerlos pide una decisión nueva sobre qué se guarda, dónde, cifrado y con qué consentimiento (ISO/IEC 27701 y Ley 25.326). Unos recientes que vivan solo en memoria mientras la app está abierta no la cambiarían;
  - **Combustible, Alimentos, Estacionamiento:** buscar lugares por tipo pide un proveedor de lugares, porque el buscador del teléfono solo encuentra direcciones. El candidato es Stadia Maps, que ya da la ruta y es el plan B de las [condiciones del buscador](roadmap/condiciones-del-buscador.md);
  - **el micrófono:** ver la [decisión 0018](decisiones/0018-hoja-de-abajo-y-un-solo-destino.md).
- **Botón «Ir ahora»: el recorrido en tiempo real hasta el destino.** Lo pidió el dueño el 2026-12-06 como *Iniciar*; desde la [decisión 0018](decisiones/0018-hoja-de-abajo-y-un-solo-destino.md) va en la hoja de la ruta, como en Waze, con el nombre *Ir ahora*. Falta escribir el diseño. Pidió:
  - un botón para empezar el recorrido hasta el destino;
  - que se vean la ruta y la flecha de hacia dónde vas;
  - que el mapa gire con vos y se vea en perspectiva, siempre como si fueras el conductor.

  Camino acordado con el dueño: un modo recorrido en este mismo mapa (MapLibre en el componente DOM, así sigue andando en Expo Go), con la cámara inclinada detrás de la flecha, la flecha en el tercio de abajo de la pantalla y el mapa girando según hacia dónde vas. Descartados: el MapLibre nativo, que necesita la app de prueba propia y la cuenta paga de Apple (queda de plan B si en la vista web no anda fluido), y abrir Google Maps o Waze, que te saca de MotoYa y deja de lado la ruta en moto de Stadia.

  Propuestas que el dueño no objetó y hay que confirmar en el diseño: la pantalla queda prendida durante el recorrido y se pausa al bloquear el teléfono o salir de la app (sin permiso «siempre»); se ven la distancia y el tiempo que faltan y un botón *Terminar*; al llegar al destino, a unos 30 m, dice «Llegaste»; si te salís de la ruta, se pide de nuevo desde donde estás; sin voz ni indicaciones de giro por ahora; durante el recorrido la ubicación se pide más seguido y con más precisión, y sigue solo en memoria.

  Próximos pasos: una prueba corta en el iPhone del mapa inclinado y girando (caminando o de acompañante, nunca manejando); una decisión propia con el diseño completo, leída antes por un revisor aparte; y un PR propio, después de los arreglos de arriba.
- Plan, alertas de gasto, inventario y respaldo de los proveedores del mapa antes de abrir la app: [Proveedores del mapa](roadmap/proveedores-del-mapa.md).
- Revisar si las condiciones de Apple y de Google permiten mostrar el buscador del teléfono sobre nuestro mapa: [Condiciones del buscador de direcciones](roadmap/condiciones-del-buscador.md).
- Los créditos se pliegan solos a los tres segundos, antes de los cinco que permite la guía de OpenStreetMap: [Créditos del mapa](roadmap/creditos-del-mapa.md).
- **Paradas intermedias**, para más adelante: el dueño las sacó el 2026-12-08 porque por ahora no sirven. Los tramos de la ruta (`tramosDeLaRuta`) y la función `calcular-ruta` ya las aceptan; volver a sumarlas solo toca la pantalla y la hoja.
- **El resumen de la calle principal** de la ruta («Por Av. Rivadavia», como en Waze): la función tendría que devolver la calle principal, sacada de las maniobras de Valhalla, y publicarse de nuevo.
- Contar en la [política de privacidad](roadmap/politica-de-privacidad-y-consentimiento.md) que la ubicación y el destino pasan por nuestro servidor de rutas o por Stadia Maps, que OpenFreeMap ve la zona del mapa, que el buscador es el del teléfono (Apple o Google), y que el precio sugerido de un pedido manda el origen y el destino escritos al buscador y al servidor de rutas.
- Usar el mapa en los pedidos de viajes y envíos: [etapa 3](roadmap/etapa-3-mapa-y-ubicacion.md).
