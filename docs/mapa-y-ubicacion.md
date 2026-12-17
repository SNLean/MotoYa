---
area: Mapa
clase: Guía
---
# Mapa y ubicación

**Estaciones de servicio.** El [mapa](../src/lib/estilo-del-mapa.ts) muestra [surtidores](../src/components/mapa/surtidor.ts) desde zoom 13 con coordenadas de la [Secretaría de Energía](https://datos.energia.gob.ar/dataset/precios-en-surtidor) (CC BY, 16/12/2026), procesadas con [este script](../scripts/actualizar-estaciones.py). Desde zoom 14 usa los puntos `fuel` de OpenFreeMap.

**Iniciar ruta** en una publicación o en Tus rutas permite elegir **Desde el inicio de la ruta** (recorrido completo) o **Desde mi ubicación** (acceso al punto más cercano y recorrido restante). Si el acceso falla, se puede reintentar. No se recalcula el camino publicado hasta el destino. Ver [decisión 0052](decisiones/0052-acceso-al-trazado.md).

**Mapa a pantalla completa:** la barra de pestañas queda visible al entrar, elegir destino y calcular la ruta. Solo se oculta cuando hay una ruta activa. **Detener** borra la ruta y recupera la barra. **Continuar** baja el panel y vuelve al recorrido sin recalcularlo.

**Calle actual y detalle:** la [hoja inferior](../src/components/mapa/hoja-del-mapa.tsx) muestra la calle en una etiqueta entre el velocímetro y los reportes. El [cálculo local](../src/lib/indicaciones.ts) usa las calles con nombre de [OpenMapTiles](https://openmaptiles.org/schema/#transportation_name) próximas y alineadas con la marcha; si no hay coincidencia, usa la última maniobra realizada. Sin nombre conocido se oculta. La calle del próximo giro permanece arriba.

Deslizá la manija hacia arriba o tocala para abrir el [detalle del recorrido](../src/components/mapa/panel-de-destino.tsx). La distancia restante se estima según el avance sobre el trazado y el tiempo se prorratea con la duración original, sin tráfico en vivo. El detalle muestra destino, hasta tres vías identificadas, progreso y avisos por delante a menos de 40 m de la línea, ordenados por cercanía. Esto puede incluir vías paralelas. Probar el gesto, el acceso a un aviso, **Continuar** y **Detener** en los dos sistemas.

**Próximo giro:** después de «Ir hacia», la [franja superior](../src/components/mapa/indicacion.tsx) muestra flecha, distancia y calle. Tocala para ver las opciones del recorrido. En vista aérea se compacta. La [función de rutas](../supabase/functions/calcular-ruta/ruta.ts) pide [maniobras a Valhalla](https://valhalla.github.io/valhalla/api/turn-by-turn/api-reference/) en español. El [teléfono](../src/lib/indicaciones.ts) proyecta cada lectura sobre el trazado y suma metros hasta el próximo giro sin nuevas consultas. El seguimiento requiere una lectura de menos de cinco segundos, precisión de hasta 40 m y distancia al trazado menor de 40 m.

**Producción (12 de diciembre de 2026):** `calcular-ruta` versión 12 activa, con verificación JWT y rechazo sin sesión (HTTP 401). Pendiente: calcular una ruta nueva con sesión y comprobar en ambos sistemas el cambio de calle al doblar, cruces con tramos superpuestos, pérdida de señal y llegada. Ver [pruebas de distancia](../src/lib/__tests__/indicaciones.test.ts).

**Perspectiva del conductor:** al recibir la ruta desde tu ubicación, también para Hogar y Trabajo, el [mapa](../src/components/mapa/mapa-de-paradas.tsx) inclina la cámara 55°. Mientras la indicación dice **Desde el inicio**, la moto marca el comienzo del trazado y el punto GPS sigue separado. Al entrar en el recorrido, la misma moto pasa a seguir tu posición. El [rumbo](../src/lib/indicaciones.ts) sigue el tramo más cercano. Se filtran desplazamientos menores de 4 m. Si después se pierde la señal o se sale del trazado, se pausan las indicaciones y se conserva la última posición en perspectiva. La vista aérea se activa manualmente. Con la ruta invertida se muestra el plano.

**Vista aérea:** tocá la bifurcación a la derecha del [resumen](../src/components/mapa/panel-de-destino.tsx) para ver todo el recorrido con el norte arriba. **Reanudar** vuelve a seguir la posición actual de la moto. Cambiar de vista no vuelve a solicitar una ruta ni calcula alternativas.

La pestaña **Mapa**, el círculo del medio de la barra: tu ubicación, el destino que elegís y la ruta en moto hasta él. Los mapas propios que se arman por etapas (el Valhalla propio, Photon, PMTiles, el seguimiento en vivo) están en [motoya-maps.md](motoya-maps.md). El mapa es propio y siempre claro: lo dibuja MapLibre con un estilo nuestro sobre las calles de OpenStreetMap, con el aspecto de las apps de navegación. Por qué está armada así: [decisión 0016](decisiones/0016-mapa-propio-con-maplibre.md), que reemplazó a la [0015](decisiones/0015-mapa-con-google-maps.md); su aspecto, [decisión 0017](decisiones/0017-mapa-con-aspecto-de-navegacion.md); la hoja de abajo, el destino único y los créditos, [decisión 0018](decisiones/0018-hoja-de-abajo-y-un-solo-destino.md).

## Cómo funciona

1. Al entrar, si todavía no diste la ubicación, arriba aparece **Usá tu ubicación** con para qué se usa. *Usar mi ubicación* abre el cartel del sistema; *Ahora no* cierra el aviso. Si el sistema ya no deja volver a pedir el permiso, aparece *Abrir ajustes*. El mapa arranca en el Obelisco y se centra en vos cuando llega la primera ubicación, si todavía no elegiste un destino.
2. Abajo está la **hoja «¿Adónde vas?»**, pegada a la barra de pestañas. Se arrastra hacia abajo para esconderla y hacia arriba para volver a verla. Tocá el campo y escribí tres caracteres o más. Tras 350 ms sin escribir aparecen hasta seis direcciones o lugares de Argentina de [Photon](motoya-maps.md#etapa-2-buscador-con-photon). Con GPS ves la distancia en línea recta y, salvo que escribas la localidad después de una coma, primero aparecen los resultados más cercanos. Tocá una sugerencia o usá **Buscar** para elegir la primera. Si no hay sugerencias o falla la consulta, **Buscar** en el teléfono prueba con el geocodificador del sistema. La flecha, *Seleccionar en el mapa* y el botón de volver de Android cierran el buscador.
3. **Mantené apretado el mapa** (en la web, un clic) o **buscá la dirección**. El punto se marca en lima y aparece la [tarjeta superior](../src/components/mapa/panel-de-destino.tsx) con «Tu ubicación» y el lugar elegido. Tocá el lugar para cambiarlo, las dos flechas para invertir el recorrido o la flecha izquierda para volver a «¿Adónde vas?».
4. **Ir hacia** pide la ruta en moto en el sentido elegido. La hoja inferior muestra tiempo, distancia y proveedor. Invertir una ruta ya solicitada vuelve a calcularla por las calles. Si falla, se ofrece *Probar de nuevo*. Sin ubicación, vuelve el aviso para dar permiso y la ruta se calcula cuando llega la posición. Moverse no vuelve a pedirla.

- **Hogar y Trabajo:** en **¿Adónde vas?**, elegí uno de los dos, buscá una dirección y confirmá con **Guardar**. **Ir a Hogar** e **Ir a Trabajo** inician la navegación desde tu ubicación, incluso si reemplazás una ruta invertida. Con GPS válido sobre el trazado aparecen la perspectiva y la próxima maniobra. El lápiz permite editar o eliminar sin iniciar una ruta.
- **Brújula y velocímetro:** la aguja roja señala el norte. Tocala para volver a centrar el mapa en tu ubicación con el norte arriba. En navegación recupera la perspectiva, el zoom y el rumbo de la moto. Sin ubicación solo orienta al norte. La brújula no usa el magnetómetro. El [velocímetro](../src/components/mapa/hoja-del-mapa.tsx) acompaña la esquina inferior izquierda al mover la hoja y queda encima del panel vial cuando se abre. Muestra km/h, «—» si la lectura no es válida o pasan cinco segundos sin datos, y se oculta sin permiso.
- **Avisos viales:** tocá **!** abajo a la derecha. El dispositivo toma una lectura de GPS reciente o pide una nueva y [proyecta el punto sobre el tramo de calle apto más cercano](../src/lib/calle-del-aviso.ts), hasta 150 m, con las teselas de OpenFreeMap de máximo detalle, aunque la cámara esté mirando otro lugar. Si falta GPS reciente, no hay una calle dentro del radio o no se puede consultar, el panel explica el problema y no deja publicar. Elegí la categoría en **¿Qué ves?** y confirmá con **Publicar aviso**. Los marcadores cercanos se agrupan y se actualizan en vivo. Al tocarlos, el [panel de detalle](../src/components/mapa/reporte-vial.tsx) muestra quién publicó cada aviso y hace cuánto; el autor puede retirarlo.

Mientras el mapa arranca se ve **«Cargando el mapa…»**, sobre el color de la tierra del mapa: el círculo lima del botón Mapa da un latido y larga una onda, cada 1,6 s. Si el mapa llega en menos de 300 ms, no se ve. Se va con un fundido cuando el mapa muestra las primeras calles o cuando no pudo bajarlas (sin conexión queda el mapa vacío, con los créditos). La hoja queda encima, así que se puede buscar mientras tanto. Con «reducir movimiento», el círculo no late: solo cambia de opacidad.

Los créditos de los datos de las calles (© OpenMapTiles y © OpenStreetMap, los que piden las licencias) van abajo a la derecha, justo encima de la hoja, también sin conexión. Se ven en cuanto aparecen las calles y se pliegan en un botón ⓘ que los vuelve a mostrar: en cuanto movés el mapa o, si no lo tocás, a los tres segundos. La guía de OpenStreetMap pide cinco: es un desvío pendiente ([créditos del mapa](roadmap/creditos-del-mapa.md)). En el teléfono, tocar uno abre su página en el navegador sin salir del mapa.

En **modo de prueba** (sin Supabase) la hoja avisa que solo hay una línea recta punteada. Con Supabase, la línea punteada es una referencia mientras se calcula la ruta o si el cálculo falla; si la función no está publicada o le falta la clave, la hoja muestra el error.

| Dónde | Mapa | Buscar una dirección |
| --- | --- | --- |
| iPhone (Expo Go o app de prueba propia) | El propio | Photon; búsqueda manual alternativa con Apple |
| Android (Expo Go o build) | El propio | Photon; búsqueda manual alternativa con el teléfono |
| Web | El propio | Photon o clic en el mapa |

## Piezas del código

| Archivo | Qué hace |
| --- | --- |
| `src/app/(app)/(tabs)/mapa.tsx` | La pantalla: el destino, «Ir hacia», la ruta, el aviso de ubicación y el armado de todo. |
| `src/components/boton-mapa.tsx` | El círculo del medio de la barra (ver [identidad-visual.md](identidad-visual.md#piezas)). |
| `src/components/mapa/mapa-de-paradas.tsx` | El mapa: un componente DOM (`'use dom'`) con MapLibre (`maplibre-gl`). En la web se muestra tal cual y en el teléfono, dentro de una vista web. Le pasa los datos al estilo, marca el destino (y va hasta él si quedó fuera de la vista), mueve la cámara, avisa el punto elegido, avisa cuando ya se ven las calles (`onListo`, con el primer `idle` de MapLibre, o `error` si no pudo bajarlas), pone los créditos plegables encima de la hoja (los pliega solos a los tres segundos de ese aviso) y, en el teléfono, manda sus enlaces a la app. El destino, la ruta y tu ubicación pasan por `useMismoContenido`, que deja el anterior si llega uno igual. |
| `src/components/mapa/hoja-del-mapa.tsx` | La hoja de abajo: la manija, el arrastre para esconderla y mostrarla (react-native-gesture-handler y Reanimated, en el hilo de la interfaz) y lo que tapa del mapa (`onAltoVisible`). No lleva nada que se escriba, así que el teclado no la tapa. |
| `src/components/mapa/cargando-el-mapa.tsx` | «Cargando el mapa…»: tapa el mapa con el color de su tierra hasta que la pantalla recibe `onListo`. El círculo lima late y larga una onda (animaciones CSS de Reanimated); con «reducir movimiento», solo cambia de opacidad. Se va con un fundido. |
| `src/components/mapa/buscador-de-direcciones.tsx` | «¿Adónde vas?»: abre el buscador, cancela consultas anteriores y permite elegir una sugerencia o un punto del mapa. |
| [sugerencias-mapa.ts](../src/lib/sugerencias-mapa.ts) | Consulta [Photon](../infra/photon/README.md) y convierte los resultados GeoJSON a destinos del mapa. |
| `src/components/mapa/panel-de-destino.tsx` | La cabecera con origen y destino, y la hoja con *Ir hacia* y el aviso de adónde van las coordenadas. Luego, muestra el resumen de la ruta en moto o el error con *Probar de nuevo*. |
| `src/components/mapa/comun.ts` | Las propiedades del mapa, el centro inicial, el zoom al ir a tu ubicación y qué línea dibujar (`puntosDeLaLinea`: nada hasta *Ir hacia*). También `enElTelefono` (si el mapa corre en la vista web del teléfono), `mismoContenido` (si lo que llega es igual a lo que había), `encuadrar` (el margen de la hoja y el encuadre de la ruta, en un solo paso) y `plegarCreditos` (pliega los créditos en el ⓘ, como MapLibre al mover el mapa), con `CREDITOS_A_LA_VISTA_MS`, los tres segundos que quedan a la vista. |
| `src/lib/estilo-del-mapa.ts` | El estilo propio, siempre claro, con el aspecto de las apps de navegación ([decisión 0017](decisiones/0017-mapa-con-aspecto-de-navegacion.md)) y `ColoresDelMapa` de `src/constants/theme.ts`: tierra, agua, parques y plazas, calles, avenidas y autopistas, flechas de mano única, trenes, nombres y surtidores, más la línea de la ruta y tu ubicación. Las calles salen de OpenFreeMap. Los créditos de los datos (`CREDITOS`, solo los que piden las licencias) van fijos acá. |
| `src/lib/toque-largo.ts` | Mantener apretado el mapa en el teléfono: avisa a los 500 ms si el dedo no se movió más de 10 px y no hay dos dedos. |
| `src/lib/clic-simple.ts` | El clic en el mapa de la web: espera 300 ms por si es un doble clic, que solo acerca el mapa. |
| `src/hooks/use-ubicacion.ts` | Permiso en primer plano, suscripción de GPS mientras Mapa está a la vista, lectura reciente y velocidad. |
| `src/components/mapa/reporte-vial.tsx` y `src/hooks/use-alertas-viales.ts` | Paneles para publicar, consultar y retirar avisos; consulta y actualización de los avisos vigentes con Supabase Realtime. |
| `src/lib/calle-del-aviso.ts` y `src/lib/calle-cercana.ts` | Cargan las calles alrededor del GPS y proyectan el punto en el segmento más cercano dentro del radio. |
| `src/lib/paradas.ts` | El destino (`Parada`), los tramos de la ruta (origen, intermedias y destino; por ahora sin intermedias) y la caja que la encierra para encuadrarla. |
| `src/lib/direcciones.ts` | Buscar una dirección y ponerle nombre a un punto con el buscador del sistema. |
| `src/lib/ruta.ts` | Pide la ruta a la función `calcular-ruta`, traduce sus errores al español y dice si hay ruta por las calles (`hayRutaPorLasCalles`: no en modo de prueba). `crearTurnos` numera los pedidos: solo vale la respuesta del último. `nombreDelProveedor` dice a quién nombrar como autor de la ruta. La ruta trae también el precio sugerido, que usan los pedidos ([cotización](motoya-maps.md#cotización)). |
| `src/lib/formato.ts` | `formatearDistancia` («12,3 km») y `formatearDuracion` («1 h 20 min»). |
| `supabase/functions/calcular-ruta/index.ts` | La función de Supabase (corre en Deno): revisa la sesión, cuenta el pedido en la base con `gastar_pedido_de_ruta` (30 por hora por persona; si se pasa contesta 429 `tope`, y si no puede contar, 503 sin pedir la ruta), elige quién calcula la ruta con el interruptor `PROVEEDOR_DE_RUTAS` (Stadia Maps o el Valhalla propio, con Stadia de respaldo) y anota en los registros quién contestó y cuánto tardó, sin coordenadas ([MotoYa Maps](motoya-maps.md#el-interruptor)). |
| `supabase/functions/calcular-ruta/ruta.ts` | Lo que la función hace con los datos: revisar el pedido, elegir los proveedores (`proveedoresDeRuta`), armar el pedido para Valhalla (perfil de moto), decodificar la línea, juntar los tramos, reconocer cuando no hay camino y pasar al respaldo cuando el primero falla (`calcularRuta`). `pedirAlProveedor` corta el pedido si el proveedor no termina de contestar en 10 s; recibe el `fetch` de afuera para que las pruebas no salgan a la red. `respuestaParaLaApp` suma quién la calculó y el precio sugerido. Lo prueba Jest. |
| `supabase/functions/calcular-ruta/cotizacion.ts` | La tarifa y la cuenta del precio sugerido por kilómetros y minutos ([cotización](motoya-maps.md#cotización)). |

## Pruebas

- `npm test` cubre sugerencias y proximidad ([`sugerencias-mapa.test.ts`](../src/lib/__tests__/sugerencias-mapa.test.ts)), proyección a la calle ([`calle-cercana.test.ts`](../src/lib/__tests__/calle-cercana.test.ts)), selección y encuadre en el mapa (`src/lib/__tests__/` y `src/components/mapa/__tests__/`), cálculo de rutas y cotización (`supabase/functions/calcular-ruta/__tests__/`).
- Las pruebas SQL de [lugares privados](../supabase/pruebas/lugares_privados.sql) y [avisos viales](../supabase/pruebas/alertas_viales.sql) comprueban reglas de acceso y vencimiento según corresponda.
- El servidor de Photon [respondió por HTTPS en la VPS](motoya-maps.md#etapa-2-buscador-con-photon). Las pruebas del flujo completo en el teléfono y la web están en [Pendiente](#pendiente).

## Privacidad

La ubicación es un dato personal (Ley 25.326 y ISO/IEC 27701), así que:

- Se pide solo **mientras usás la app**. iOS no pide «siempre» ni el sensor de movimiento: `app.json` los deja afuera.
- Sin permiso se puede consultar el mapa y los avisos, pero no publicar uno.
- [Ubicación](../src/hooks/use-ubicacion.ts): solo mientras Mapa está a la vista, con precisión alta y sin distancia mínima para detectar detenciones. En Android se pide un intervalo mínimo de un segundo. La app no guarda un historial de GPS ni envía la velocidad.
- **Hogar y Trabajo:** la dirección y sus coordenadas se guardan en Supabase solo al confirmar; las reglas por fila limitan el acceso a su titular con sesión verificada. Los administradores de la base tienen acceso; al eliminar el perfil se eliminan ambos lugares ([decisión 0031](decisiones/0031-hogar-y-trabajo.md)).
- **Avisos viales:** al confirmar se envían a Supabase la categoría y el punto ajustado. El aviso muestra el nombre de la cuenta y el punto no sigue al autor. Supabase determina el vencimiento: 24 h para robo, 6 h para control policial o de tránsito, calle en mal estado, accidente y calle cerrada. Solo cuentas verificadas pueden consultar avisos vigentes y se respeta el bloqueo en ambos sentidos ([decisión 0032](decisiones/0032-avisos-viales.md)).
- La ruta se pide al tocar *Ir hacia*, *Ir a Hogar* o *Ir a Trabajo*: tu ubicación y el destino pasan por la función de Supabase hacia Stadia Maps en la Unión Europea. El [interruptor de rutas propias](motoya-maps.md#el-interruptor) permite usar un Valhalla propio con Stadia de respaldo; para datos reales, el servidor propio debe estar en la Unión Europea. El proveedor recibe solo las coordenadas, y el servidor propio ve la dirección IP de Supabase. La función no guarda las coordenadas y en sus registros solo anota quién contestó, su estado y cuánto tardó. Elegir un punto del mapa no manda nada a un servidor de rutas.
- OpenFreeMap recibe la dirección IP y las zonas de las teselas que se consultan para dibujar las calles o proyectar un aviso. Las consultas pueden revelar una zona aproximada de tu ubicación o del destino.
- Las sugerencias envían a MotoYa el texto y, si hay ubicación, una zona aproximada (un decimal). Al escribir una localidad tras la coma se omite la zona. La búsqueda manual del teléfono y el nombre de un punto elegido pueden usar el geocodificador del sistema; en la web el punto elegido conserva sus coordenadas como nombre. Ver [condiciones del buscador](roadmap/condiciones-del-buscador.md).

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

- **Validar los flujos actuales:** en teléfono y web, buscar con GPS y sin él, probar una dirección con localidad explícita y elegir un punto si Photon falla. En el teléfono, verificar también la búsqueda manual, guardar/reemplazar/eliminar Hogar y Trabajo con una cuenta de prueba y comprobar la brújula y el velocímetro. Probar un aviso con GPS reciente y calle cercana, otro sin calle en el radio, y comprobar desde otra cuenta verificada el detalle, la actualización y el retiro.
- **Confirmar en el iPhone los arreglos de la revisión final del PR #23** (hechos el 2026-12-06, ver el [registro de cambios](registro-de-cambios.md)). En la web ya se comprobaron; en el teléfono hay que arrancar la app de cero, porque una recarga en caliente puede esconder el primero:
  - un toque simple no elige nada y mantener apretado medio segundo sí elige el destino;
  - abrir la vista aérea, avanzar y tocar **Reanudar**: la cámara vuelve a la posición actual, no al punto anterior;
  - al llegar la ruta, se ve entera por encima de la hoja;
  - los créditos se leen encima de la hoja, y tocar «© OpenStreetMap» abre su página en el navegador y al volver el mapa sigue ahí (también en Android, donde antes la página tapaba el mapa).
- **Confirmar en el teléfono la hoja de abajo** ([decisión 0018](decisiones/0018-hoja-de-abajo-y-un-solo-destino.md)). En la web ya se comprobó:
  - arrastrarla hacia abajo la esconde y hacia arriba la muestra, también con un movimiento rápido y corto, sin saltos al soltarla;
  - tocar «¿Adónde vas?» abre el buscador en toda la pantalla, con el campo arriba, sin el título «Mapa» y con el teclado abierto; el teclado no tapa el campo ni el error (iPhone y Android). La flecha y *Seleccionar en el mapa* vuelven al mapa con el título, y en Android también el botón de volver;
  - el ⓘ de los créditos se puede tocar bien: mide 24 px, menos que los 44 que pide la guía de accesibilidad. Si cuesta, agrandarle el área de toque;
  - con «reducir movimiento» prendido, la hoja salta sin resorte.
- **Confirmar en el teléfono «Cargando el mapa…»** (hecho el 2026-12-08; en la web ya se comprobó). Arrancar la app de cero y entrar al Mapa: se ve la carga mientras la vista web arma el mapa (en modo desarrollo, varios segundos la primera vez), el latido va parejo y sin trabarse, se va cuando aparecen las calles y los créditos quedan desplegados tres segundos desde ahí. Con «reducir movimiento», solo cambia la opacidad.
- **Lo que falta del buscador de Waze.** El dueño mostró el de Waze el 2026-12-08 («algo así debería quedar»). Se hizo el buscador en toda la pantalla con el campo arriba. Quedó afuera:
  - **Otros guardados y recientes:** no están incluidos en los dos lugares privados de la cuenta;
  - **Combustible, Alimentos, Estacionamiento:** faltan los accesos por categoría; las sugerencias de Photon ya buscan lugares por texto;
  - **el micrófono:** ver la [decisión 0018](decisiones/0018-hoja-de-abajo-y-un-solo-destino.md).
- **Perspectiva del conductor:** validar en iPhone y Android que la moto queda visible al cambiar el alto del panel y que la cámara gira al doblar.

  Pendiente de diseño: mantener la pantalla encendida, definir el radio de llegada y recalcular al salir de la ruta. Las indicaciones visuales no incluyen voz ni ubicación en segundo plano.

- Plan, alertas de gasto, inventario y respaldo de los proveedores del mapa antes de abrir la app: [Proveedores del mapa](roadmap/proveedores-del-mapa.md).
- Revisar las [condiciones del buscador](roadmap/condiciones-del-buscador.md) para los usos que quedan del geocodificador del teléfono.
- Los créditos se pliegan solos a los tres segundos, antes de los cinco que permite la guía de OpenStreetMap: [Créditos del mapa](roadmap/creditos-del-mapa.md).
- **Paradas intermedias**, para más adelante: el dueño las sacó el 2026-12-08 porque por ahora no sirven. Los tramos de la ruta (`tramosDeLaRuta`) y la función `calcular-ruta` ya las aceptan; volver a sumarlas solo toca la pantalla y la hoja.
- Contar en la [política de privacidad](roadmap/politica-de-privacidad-y-consentimiento.md) qué reciben los proveedores de rutas, OpenFreeMap, Photon y el geocodificador del teléfono, y cómo se guardan Hogar y Trabajo y se comparten los avisos viales.
- Usar el mapa en los pedidos de viajes y envíos: [etapa 3](roadmap/etapa-3-mapa-y-ubicacion.md).
