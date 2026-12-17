---
area: Mapa
clase: Decisión
tipo: decision
estado: Aceptada
fecha: 2026-12-08
---
# 0019 — MotoYa Maps: mapas propios por etapas, con interruptor y precio sugerido

## Contexto

El 8 de diciembre el dueño pidió **MotoYa Maps**, los mapas propios de la app:

- Valhalla como motor de rutas en moto;
- MapLibre con un archivo de calles propio en formato PMTiles;
- Photon para buscar direcciones;
- Supabase para seguir en vivo el GPS de quien lleva un pedido;
- un precio automático por kilómetros y minutos, con los datos de Valhalla;
- asignar los pedidos por el tiempo que tarda cada conductor en llegar, no solo por la distancia;
- dejar Stadia Maps detrás de un interruptor, sin romper nada que ya funcione;
- pruebas automáticas y en la calle, en CABA y el GBA, con mediciones de precisión, de tiempo de respuesta y de consumo;
- la documentación para instalarlo y operarlo;
- en una segunda etapa, VROOM, para repartir varias entregas;
- y cumplir las licencias y los créditos.

Cuando se le mostró qué choca con lo que ya está, pidió arrancar sin más preguntas.

Lo que ya había ([decisión 0016](0016-mapa-propio-con-maplibre.md) y [decisión 0018](0018-hoja-de-abajo-y-un-solo-destino.md)):

- **MapLibre ya dibuja el mapa.** Las calles vienen de OpenFreeMap, no de Stadia.
- **Valhalla ya calcula la ruta,** con el perfil de moto, en los servidores de Stadia. Todo pasa por la función `calcular-ruta`, el único lugar que sabe quién calcula la ruta.
- **El buscador es el del teléfono** (Apple o Google). Falta revisar sus condiciones ([condiciones del buscador](../roadmap/condiciones-del-buscador.md)) y en la web no hay.
- **Los pedidos viven solo en el teléfono:** el origen y el destino son texto, sin coordenadas, y el precio lo ofrece quien pide.

Lo que choca:

- **La 0016 descartó un Valhalla propio** para no mantener un servidor. MotoYa Maps suma tres (rutas, buscador y calles), con lo que piden los controles de ISO/IEC 27001: parches (8.8), registros (8.15 y 8.16) y proveedores de nube (5.23).
- **La 0016 dice que la ubicación nunca va a la base.** El seguimiento en vivo cambia eso. Además, el proyecto de Supabase está en EE.UU., que no es un destino adecuado para la Ley 25.326 ([región de Supabase](../roadmap/region-de-supabase.md)): no se pueden guardar ubicaciones reales hasta resolverlo.
- **El seguimiento con la app cerrada** necesita el permiso «siempre», que `app.json` hoy no pide, y la app de prueba propia.
- **Cotizar, asignar y seguir un pedido** necesitan los pedidos en Supabase, con coordenadas. Es la etapa 1 del roadmap, que todavía no llegó a los pedidos.

## Lo que se busca

- Rutas, calles y direcciones con datos abiertos, en servidores elegidos por MotoYa.
- Un precio sugerido que sale de la ruta en moto, el mismo para todos.
- Que nada de lo que hoy anda deje de andar mientras se cambia.
- Saber con números si lo propio es tan bueno como lo de afuera antes de pasar a usarlo.

**No se busca:** tráfico en vivo, navegación paso a paso (es el botón *Ir ahora*, aparte) ni un mapa sin conexión.

**Sería un fracaso:**

- que la ruta deje de andar por el servidor propio;
- guardar el recorrido de la gente;
- o un precio que la gente no puede cambiar.

## Caminos que se miraron

1. **Todo junto, en un solo cambio.** Descartado: cambia a la vez el mapa, el buscador, las rutas y los pedidos, no se puede probar por partes y, si algo falla, falla todo.
2. **Por etapas, cada una con su interruptor y con lo de antes como respaldo. Elegido.** Cada etapa se prende sola, se mide contra lo que reemplaza y se puede apagar sin publicar otra versión.
3. **Quedarse con Stadia para todo:** su buscador, su matriz de tiempos y sus calles. Es lo más simple y no suma servidores, pero el dueño quiere lo propio. Queda como plan B de cada etapa.

Dentro del camino 2:

- **Dónde se calcula el precio.**
  - **Elegido:** en la función `calcular-ruta`, con la ruta. La tarifa cambia publicando de nuevo la función, sin una versión nueva de la app, y es la misma cuenta que va a validar el precio cuando los pedidos estén en Supabase.
  - **Descartado:** en la app. Cada versión vieja calcularía con su propia tarifa.
- **Cómo se protege el Valhalla propio.**
  - **Elegido:** detrás de Caddy, con HTTPS y un token que solo conoce la función. La app nunca le habla directo, así que el servidor no ve la dirección IP de la gente, solo la de Supabase.
  - **Descartado:** abierto a internet, porque cualquiera gastaría el servidor.
- **Dónde va el servidor:** en la Unión Europea, como Stadia, que la Ley 25.326 reconoce como destino adecuado. En la Argentina también serviría, pero el aviso de la app dice «Unión Europea».
- **Las calles propias (etapa 3):**
  - **Elegido:** Planetiler, con el esquema OpenMapTiles, pasado a PMTiles. El estilo de hoy (`estilo-del-mapa.ts`) ya usa las capas de OpenMapTiles y sirve tal cual.
  - **Descartado:** el mapa base de Protomaps, que tiene otras capas y obliga a rehacer el estilo.
- **El seguimiento en vivo (etapa 5):**
  - **Propuesto:** mensajes de Realtime (*Broadcast*) en un canal privado por pedido, que Supabase no guarda.
  - **Descartado:** una tabla de posiciones, que guarda el recorrido.

## Decisión

### Las etapas

| Etapa | Qué | Interruptor | Necesita antes |
| --- | --- | --- | --- |
| 1 | Rutas en el Valhalla propio, con Stadia de respaldo, y precio sugerido | Secreto `PROVEEDOR_DE_RUTAS` | Nada: está en este cambio. Falta instalar el servidor. |
| 2 | Buscador de direcciones con Photon propio, también en la web | Una variable de la app con la dirección de Photon | El servidor de Photon |
| 3 | Calles propias en un archivo PMTiles, con las letras propias | Una variable de la app con la dirección del archivo | El archivo armado con Planetiler y un lugar para servirlo |
| 4 | Los pedidos en Supabase, con el origen y el destino en coordenadas | — (es la [etapa 1 del roadmap](../roadmap/etapa-1-supabase.md)) | Seguridad por fila y región de Supabase |
| 5 | Seguimiento en vivo de quien lleva el pedido | Se prende por pedido | Etapa 4, una decisión de privacidad propia, el consentimiento y la región |
| 6 | Asignar el pedido por el tiempo de llegada | Se prende en el servidor | Etapas 4 y 5 |
| 7 | Varias entregas por conductor con VROOM (segunda etapa) | Se prende en el servidor | Etapa 6 |

Reglas para todas:

- **Apagada, no cambia nada.** Cada etapa llega apagada y el camino de antes sigue hasta que las mediciones digan que lo nuevo está a la altura.
- **Lo de antes queda de respaldo** mientras dura la migración.
- **La ubicación y el destino no se guardan.** Una etapa que necesite guardarlos (la 5) lleva su propia decisión, con consentimiento, plazo de borrado y seguridad por fila.

### Etapa 1, la de este cambio

- **El interruptor.**
  - La función `calcular-ruta` lee el secreto `PROVEEDOR_DE_RUTAS`.
  - Sin él, o con `stadia`, todo sigue yendo a Stadia, como hasta hoy.
  - Con `propio`, la ruta se pide primero al Valhalla propio (`VALHALLA_URL`, solo `https://`, con el token `VALHALLA_TOKEN`) y, si no contesta o contesta con error, a Stadia.
  - Si el Valhalla propio dice que no hay camino, no se le pregunta a Stadia: los dos usan los mismos datos, y así las coordenadas no pasan por otro servidor sin necesidad.
  - Si el interruptor pide algo que falta, sigue con Stadia y lo avisa en los registros.
- **Los registros.** Una línea por pedido con quién contestó, su estado y cuánto tardó, nunca las coordenadas. Con eso se miden los tiempos y se ve cuándo se usó el respaldo.
- **La respuesta suma dos datos:**
  - `proveedor`: la hoja de la ruta nombra a quien la calculó (MotoYa o Stadia Maps);
  - `precioSugerido`: el precio de un viaje así, en pesos, que sale de la tarifa (`supabase/functions/calcular-ruta/cotizacion.ts`): una bajada, más un tanto por kilómetro y otro por minuto, con un mínimo, redondeado hacia arriba a la centena.

  La app acepta una respuesta sin estos datos (la de la función de antes).
- **El precio sugerido en los pedidos.**
  - El formulario «Pedir» de Viajes suma *Calcular precio sugerido*.
  - Busca el origen y el destino escritos con el buscador del teléfono, pide la ruta y pone el precio en «¿Cuánto ofrecés?», que se puede cambiar. El modelo no cambia: sigue siendo el precio que ofrece quien pide.
  - Antes del botón, un aviso dice adónde van el origen y el destino.
  - Nada se guarda: el pedido sigue con su texto.
  - Solo en el teléfono y con Supabase: en la web no hay buscador hasta la etapa 2, y en modo de prueba no hay ruta.
- **Los avisos de la app** dicen que la ubicación y el destino pasan «por nuestro servidor de rutas o por el de Stadia Maps, los dos en la Unión Europea».
- **El servidor propio** está descrito en `infra/valhalla/`:
  - Valhalla 3.9.3 con los datos de la Argentina de Geofabrik;
  - Caddy 2.11.9 delante, que deja pasar solo `/route` con el token;
  - las versiones fijas y los registros que se borran solos.

  Los pasos están en [motoya-maps.md](../motoya-maps.md).
- **La comparación.** `npm run rutas:comparar` pide 12 recorridos fijos de CABA y el GBA a los dos proveedores, con el mismo código de la función, y da el tiempo de respuesta y la diferencia de distancia y de tiempo entre las rutas.

  El interruptor pasa a `propio` en producción cuando se cumplen los umbrales y las pruebas en la calle de [motoya-maps.md](../motoya-maps.md#pruebas).

## Consecuencias

- **Por ahora no cambia nada para la gente.** El interruptor está apagado y la ruta la sigue calculando Stadia.
- **Lo visible:** el precio sugerido en los pedidos y los avisos nuevos. Llegan cuando se publique la función nueva; hasta entonces, el botón dice que el precio sugerido no está configurado.
- **Hay un servidor más para cuidar.** Con él:
  - un costo mensual;
  - parches del sistema y de las imágenes;
  - datos de OpenStreetMap actualizados;
  - registros y alertas;
  - el inventario de proveedores (controles 5.19 a 5.23, 8.8, 8.15 y 8.16).

  Está anotado en [proveedores del mapa](../roadmap/proveedores-del-mapa.md). Mientras el servidor se cae o se actualiza, Stadia lo cubre.
- **Privacidad:**
  - el Valhalla propio recibe solo las coordenadas, desde Supabase, y no la dirección IP de la gente;
  - sus registros y los de Caddy no anotan los cuerpos de los pedidos. Falta confirmar en la primera instalación que Valhalla tampoco los anote cuando un pedido tarda;
  - el precio sugerido manda el texto del origen y del destino al buscador del teléfono, como el Mapa.
- **TypeScript acepta importar archivos `.ts` con su extensión** (`allowImportingTsExtensions`). Deno lo pide en la función, y Node lo pide en el script de comparación, que usa el mismo código.
- **Licencias:**
  - los datos siguen siendo de OpenStreetMap (ODbL) y el esquema, de OpenMapTiles (CC BY): los créditos del mapa no cambian;
  - Valhalla es MIT y Caddy, Apache 2.0. Se usan sus imágenes oficiales, sin modificar y sin distribuirlas;
  - se encontró un pendiente que ya existía: las librerías con licencia BSD que van dentro de la app, como MapLibre, piden mostrar su aviso en la app publicada ([avisos de licencias](../roadmap/avisos-de-licencias.md)).
- **La tarifa es provisoria.** Son valores para probar; el dueño los fija antes de abrir la app.

## Para quien lo construye

- **Instalar el servidor propio** con los pasos de [motoya-maps.md](../motoya-maps.md#servidor-de-rutas-propio) y confirmar lo que quedó marcado como «a confirmar»: memoria, tiempo de armado y registros. Confirmado el 2026-12-08 en el [servidor de prueba](../motoya-maps.md#servidor-de-prueba), en Brasil y solo para medir; falta el servidor en la Unión Europea.
- **Publicar la función** después de mezclar este cambio, primero con el interruptor apagado. Hecho el 2026-12-08 ([registro de cambios](../historial/2026-12-08.md#2026-12-08--función-calcular-ruta-publicada-con-la-etapa-1)).
- **Correr la comparación** y las pruebas en la calle, y pasar el interruptor a `propio` primero en desarrollo y después en producción.
- **Cada etapa siguiente** lleva su propio PR y, la 5, su propia decisión. El diseño de cada una está en [motoya-maps.md](../motoya-maps.md#próximas-etapas).
