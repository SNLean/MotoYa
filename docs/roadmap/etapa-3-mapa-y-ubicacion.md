---
tipo: roadmap
grupo: Etapas
estado: En curso
orden: 3
spec: Borrador
---
# Etapa 3 — Mapa y ubicación

Origen y destino en el mapa para viajes y envíos.

- [x] Pestaña **Mapa** en el medio de la barra: mapa propio con MapLibre, tu ubicación, varias paradas en orden y la ruta en moto por las calles ([mapa-y-ubicacion.md](../mapa-y-ubicacion.md), [decisión 0016](../decisiones/0016-mapa-propio-con-maplibre.md)).
- [x] La función `calcular-ruta` publicada, con la clave de Stadia Maps en los secretos de Supabase ([pasos](../mapa-y-ubicacion.md#configuración-una-sola-vez)).
- [x] Los arreglos que encontró la revisión final de la pestaña Mapa, empezando por el toque largo en el teléfono ([registro de cambios](../registro-de-cambios.md)).
- [x] El mapa con el aspecto de las apps de navegación, como Waze, y sin la tarjeta vacía ([decisión 0017](../decisiones/0017-mapa-con-aspecto-de-navegacion.md)).
- [x] La hoja «¿Adónde vas?» abajo, deslizable; un solo destino con «Ir hacia» y la ruta en moto; los créditos plegables ([decisión 0018](../decisiones/0018-hoja-de-abajo-y-un-solo-destino.md)).
- [ ] Confirmar esos arreglos y la hoja en el teléfono ([qué mirar](../mapa-y-ubicacion.md#pendiente)).
- [ ] Botón **Ir ahora** (antes, *Iniciar*): el recorrido en tiempo real hasta el destino, con el mapa en perspectiva que gira con vos ([lo acordado](../mapa-y-ubicacion.md#pendiente)).
- [ ] Paradas intermedias, que el dueño dejó para más adelante ([pendiente](../mapa-y-ubicacion.md#pendiente)).
- [ ] Los proveedores del mapa listos para abrir la app: plan, alertas, inventario y respaldo ([proveedores del mapa](proveedores-del-mapa.md)).
- [ ] Elegir el origen y el destino de un pedido de viaje o de envío en el mapa. Necesita guardar las paradas en Supabase, con sus reglas de acceso.
- [ ] **MotoYa Maps**, los mapas propios por etapas ([motoya-maps.md](../motoya-maps.md), [decisión 0019](../decisiones/0019-motoya-maps-por-etapas.md)):
  - [x] Etapa 1, el código: el interruptor `PROVEEDOR_DE_RUTAS` entre Stadia y el Valhalla propio, con Stadia de respaldo; el precio sugerido por kilómetros y minutos en los pedidos; el servidor descrito en `infra/valhalla/`; y la comparación `npm run rutas:comparar`.
  - [ ] Etapa 1, en marcha: instalar el servidor propio, medir en CABA y el GBA y prender el interruptor, primero en desarrollo ([pruebas](../motoya-maps.md#pruebas)). Hay un [servidor de prueba](../motoya-maps.md#servidor-de-prueba) desde el 2026-12-08, solo para medir.
  - [ ] Etapa 2: buscador con Photon, también en la web.
  - [ ] Etapa 3: calles propias en PMTiles.
  - [ ] Etapa 4: pedidos en Supabase con coordenadas (con la [etapa 1](etapa-1-supabase.md)).
  - [ ] Etapa 5: seguimiento en vivo de quien lleva el pedido, con su propia decisión de privacidad.
  - [ ] Etapa 6: asignar los pedidos por el tiempo de llegada.
  - [ ] Etapa 7: varias entregas con VROOM.

La spec de abajo es anterior a la pestaña Mapa y sirve para el último punto: elegir el origen y el destino de un pedido en el mapa. La librería de mapas, el buscador de direcciones y la ruta ya los resolvió la [decisión 0016](../decisiones/0016-mapa-propio-con-maplibre.md); hay que ponerla al día antes de pasarla a `Lista`.

## Qué hace

El origen y el destino de los viajes y los envíos se eligen en un mapa. Quien tiene moto ve los pedidos ordenados por cercanía.

## Casos

- **Al pedir un viaje o un envío,** el origen y el destino se buscan por dirección o se marcan tocando el mapa.
- **Lista de pedidos:** quien tiene moto y dio permiso de ubicación la ve ordenada por distancia. Sin permiso, la ve por fecha, como hoy.
- **Permiso de ubicación:**
  - se pide solo "mientras se usa la app", al abrir el mapa, con un texto que explica para qué;
  - nunca en segundo plano.
- **Ubicación exacta de un pedido:**
  - antes de que lo acepten, el resto ve solo la zona aproximada;
  - la dirección exacta la ven solo quien lo pidió y quien lo aceptó.
- **Sin historial:** la ubicación actual se usa en el teléfono para ordenar la lista, y no se sube ni se guarda.
- **Sin mapa** (en la web, si la librería no lo dibuja, o sin conexión), el origen y el destino se pueden escribir como texto, como hoy.

## Fuera de alcance

- Seguir el viaje en vivo.
- Calcular el precio o la ruta.

## Datos que toca

- **`Pedido`:** el origen y el destino suman coordenadas. Propuesta: la extensión PostGIS de Supabase, para buscar por distancia.
  - Cambia lo que guarda el store: hay que subir su `version` y migrar.
  - Documentos: [modelo-de-datos.md](../modelo-de-datos.md).
- **Dependencias nuevas,** con `npx expo install`:
  - `expo-location`;
  - una librería de mapas. Antes de elegirla, revisar en la documentación de Expo SDK 58 si funciona en Expo Go y en la web.
- **`app.json`:** los textos del permiso de ubicación en español.
- **Clave del proveedor de mapas,** si hace falta: va en `.env.example` vacía y en [desarrollo.md](../desarrollo.md), y se restringe a la app.
- **Datos personales:** las direcciones pueden ser el domicilio de alguien.

## Controles ISO y ley

- **Privacidad:** control 5.34 (privacidad y protección de datos personales) e ISO/IEC 27701.
  - La ubicación puede revelar el domicilio. Se minimiza con la zona aproximada y sin historial.
  - Se usa solo para los pedidos.
- **Acceso:** la dirección exacta la leen solo las dos personas del pedido, por RLS. Control 8.3 (restricción del acceso a la información).
- **Ley 25.326:** arts. 4 (datos adecuados y no excesivos) y 6. La [política de privacidad](politica-de-privacidad-y-consentimiento.md) suma la ubicación.
- **Proveedores:** el proveedor de mapas recibe las búsquedas de direcciones. Se suma al registro de proveedores (controles 5.19 a 5.22).
- **Tiendas:** la ubicación se declara en sus formularios de privacidad ([Borrar la cuenta y formularios](borrar-la-cuenta.md)).

## Cómo se prueba

- **Jest:** la distancia entre dos puntos y el redondeo de la zona aproximada.
- **Pruebas de la base:** quien no es parte del pedido no lee la dirección exacta.
- **A mano en Android e iOS, y ver qué pasa en la web:**
  - pedir con y sin permiso de ubicación;
  - aceptar y ver la dirección exacta.

## Preguntas abiertas

- **¿Qué librería de mapas se usa, y qué se muestra en la web?**
- **¿Qué tan aproximada es la zona?** Propuesta: un círculo de unos 500 m.
- **¿Qué proveedor busca las direcciones, y cuánto cuesta?**
- **¿Hay un radio máximo** para ver pedidos?

Parte de las [etapas del roadmap](../roadmap.md#etapas).
