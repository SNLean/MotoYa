---
tipo: roadmap
grupo: Etapas
estado: En curso
orden: 3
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

Parte de las [etapas del roadmap](../roadmap.md#etapas).
