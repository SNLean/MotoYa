---
area: Mapa
clase: Decisión
tipo: decision
estado: Aceptada
fecha: 2026-12-08
---
# 0018 — La hoja «¿Adónde vas?», un solo destino y los créditos plegables

## Contexto

La pestaña Mapa tenía un buscador arriba (solo en el teléfono), una tarjeta abajo con la lista de paradas (hasta 10, que se podían subir, bajar y quitar) y la ruta, que se pedía sola 600 ms después de cada cambio. Abajo a la derecha iban siempre a la vista los créditos de las calles: MapLibre, OpenFreeMap, © OpenMapTiles y © OpenStreetMap ([decisión 0016](0016-mapa-propio-con-maplibre.md)).

El 8 de diciembre el dueño pidió, con capturas de Waze:

- una hoja abajo, deslizable para esconderla, con «¿Adónde vas?» en lugar del buscador de arriba;
- sacar las paradas, que por ahora no sirven («lo consideraremos a futuro»);
- que mantener apretado un punto del mapa muestre una sola opción, «Ir hacia»;
- después, una vista de la ruta parecida a la de Waze, pero solo en moto;
- que la hoja tape la línea de los créditos, para que el mapa quede limpio. Después pidió que la tapara apenas, para que se vieran pero quedaran «invisibles».

Lo que dicen las licencias de los créditos:

- **OpenStreetMap (ODbL).** Su [guía de créditos](https://osmfoundation.org/wiki/Licence/Attribution_Guidelines) pide un crédito que se pueda leer, teniendo en cuenta la letra, el tamaño, el contraste y dónde está puesto, y que no haga falta tocar nada para verlo. Permite plegarlo en cuanto se mueve el mapa, siempre que se pueda volver a encontrar, por ejemplo con un botón «(i)» en la esquina.
- **OpenMapTiles (CC BY).** Pide nombrarlo.
- **MapLibre (BSD) y OpenFreeMap.** No piden crédito sobre el mapa.

Un crédito tapado a medias no se lee, así que no cumple. Tampoco cumpliría el control 5.32 de ISO/IEC 27001 (derechos de propiedad intelectual), y la regla del proyecto es no aflojar un control que ya está.

## Decisión

- **La hoja de abajo** (`src/components/mapa/hoja-del-mapa.tsx`):
  - va pegada a la barra de pestañas, con una manija arriba;
  - se arrastra hacia abajo para esconderla (queda la manija a la vista) y hacia arriba para volver a verla, y tocar la manija hace lo mismo;
  - el arrastre usa react-native-gesture-handler (ya instalado, versión 3, con `usePanGesture`) y Reanimated, en el hilo de la interfaz;
  - toda la app queda envuelta en `GestureHandlerRootView` (`src/app/_layout.tsx`), que es lo que pide la librería para que anden sus gestos;
  - no lleva nada que se escriba (ver «El buscador, arriba de todo», más abajo).
- **Lo que muestra la hoja:**
  - sin destino, «¿Adónde vas?»: en el teléfono, un botón con forma de campo que abre el buscador. En la web dice que se elige con un clic en el mapa;
  - con un punto elegido (mantener apretado, un clic en la web o una dirección buscada): el nombre del punto y una sola opción, **Ir hacia**, con el aviso de Stadia Maps;
  - después de «Ir hacia»: «Tu ubicación → destino», en moto, con el tiempo y la distancia;
  - una cruz vuelve a «¿Adónde vas?».
- **Un solo destino.** Se van la lista de paradas, subir, bajar, quitar y el límite de 10. El destino es un círculo lima con un punto en el centro.
  - Las paradas intermedias quedan para más adelante: los tramos de la ruta (`tramosDeLaRuta`) y la función `calcular-ruta` ya las aceptan, así que volver a sumarlas solo toca la pantalla.
- **La ruta se pide al tocar «Ir hacia»**, ya no sola con cada cambio. Si todavía no se sabe dónde estás, se pide cuando llega tu ubicación. El aviso de Stadia se ve antes de tocar «Ir hacia», que es lo que manda el pedido.
- **Los créditos:**
  - solo los que piden las licencias, © OpenMapTiles y © OpenStreetMap; salen MapLibre y OpenFreeMap;
  - van con el control plegable de MapLibre (`compact: true`): se ven al abrir el mapa, se pliegan en un botón ⓘ en cuanto lo movés o, si no lo tocás, a los tres segundos, y tocar el ⓘ los vuelve a mostrar;
  - quedan justo encima de la hoja, nunca debajo, así que nada los tapa.
- **El buscador, arriba de todo.** Al principio «¿Adónde vas?» era un campo dentro de la hoja, que subía con el teclado (`KeyboardAvoidingView` en iOS). Probado en el iPhone el mismo día, la hoja quedaba debajo del teclado: `KeyboardAvoidingView` calcula cuánto subir con su lugar dentro de la pantalla, sin contar el título «Mapa» de arriba, y no la subía lo suficiente. El dueño pidió que el buscador fuera hasta arriba, con una captura del de Waze. Ahora:
  - tocar «¿Adónde vas?» abre el buscador en toda la pantalla de la pestaña, sin el título, con el campo arriba y el teclado abierto: el teclado ya no puede tapar el campo;
  - la flecha del campo, *Elegir en el mapa* y, en Android, el botón de volver lo cierran;
  - la hoja no lleva nada que se escriba y deja de usar `KeyboardAvoidingView`;
  - del buscador de Waze no se hicieron los guardados, Casa, Trabajo, los recientes ni las categorías: los primeros guardan destinos, que esta app no guarda ([decisión 0016](0016-mapa-propio-con-maplibre.md)), y las categorías piden un proveedor de lugares. Quedan anotados en [mapa-y-ubicacion.md](../mapa-y-ubicacion.md#pendiente).
- **Los tres segundos.** El mismo día, el dueño preguntó si el ⓘ podía arrancar plegado. No: la guía pide que no haga falta tocar nada para ver los créditos. Pidió entonces que se plegaran solos a los tres segundos. Se le explicó que la guía permite plegarlos solos recién a los cinco, y lo pidió igual. Quedan en tres, y es un desvío de la guía anotado como pendiente: [créditos del mapa](../roadmap/creditos-del-mapa.md). Lo hace `plegarCreditos`, con `CREDITOS_A_LA_VISTA_MS` (`src/components/mapa/comun.ts`), y una prueba cuida que no baje de tres segundos.
- **«Cargando el mapa…».** El mismo día se sumó una capa que tapa el mapa mientras arranca. Para que no les reste tiempo a la vista a los créditos que tapa, los tres segundos se cuentan desde que el mapa muestra las calles, no desde que se crea: el mapa avisa con `onListo` (el primer `idle` de MapLibre, o `error` si no pudo bajarlas), la pantalla saca la capa y recién ahí empieza la cuenta. En la web, el mapa aísla sus capas (`isolation: isolate`), para que los controles de MapLibre, que llevan `z-index`, no se vean por encima de esa capa ni de nada de la pantalla.
- **No hace falta:**
  - el resumen de la calle principal de Waze («Por Av. Rivadavia»): la función no devuelve las calles;
  - el micrófono: el reconocimiento de voz necesita un módulo nativo que no está en Expo Go, y el teclado del teléfono ya tiene dictado.

Esta decisión cambia de la [decisión 0016](0016-mapa-propio-con-maplibre.md) las paradas, los créditos siempre a la vista y la ruta que se pide sola. En lo demás, la 0016 sigue aceptada.

## Consecuencias

- El mapa queda casi libre: abajo, la hoja con «¿Adónde vas?»; en la esquina, solo el ⓘ.
- Se piden menos rutas: una por «Ir hacia» en lugar de una por cada cambio de paradas. Eso le sirve al costo de Stadia ([proveedores del mapa](../roadmap/proveedores-del-mapa.md)).
- Elegir un punto ya no manda nada a Stadia. Recién «Ir hacia» manda tu ubicación y el destino.
- Una dependencia que ya estaba instalada pasa a usarse: react-native-gesture-handler. Viene con Expo Go, así que no pide una app de prueba propia.
- Los créditos se siguen viendo y nada los tapa, pero se pliegan solos antes de lo que permite la guía de OpenStreetMap: hasta cerrar [ese pendiente](../roadmap/creditos-del-mapa.md), no cumplen del todo. Si algún día se tapan con otra cosa, tampoco.
- **Falta probar en el teléfono:**
  - el arrastre y su resorte;
  - el buscador arriba, con el teclado abierto, y volver al mapa;
  - que el ⓘ se pueda tocar bien: mide 24 px, menos de los 44 que pide la guía de accesibilidad, y es el de MapLibre.
- **Para más adelante:** el botón **Ir ahora**, que arranca el recorrido, y las paradas intermedias ([mapa-y-ubicacion.md](../mapa-y-ubicacion.md#pendiente)).
