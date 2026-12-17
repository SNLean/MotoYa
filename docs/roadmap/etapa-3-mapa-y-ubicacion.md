---
area: Mapa
clase: Roadmap
tipo: roadmap
grupo: Etapas
estado: En curso
orden: 3
---
# Etapa 3 — Mapa y ubicación

- [x] **16/12:** [estaciones de servicio](../mapa-y-ubicacion.md) en mapa y previsualizaciones desde zoom 13. Pendiente revisión en celular.

## Rutas compartidas · 15/12/2026

- [x] **16/12:** [arrastre sin paradas y acceso desde GPS](../decisiones/0052-acceso-al-trazado.md) implementados localmente. Pendiente [prueba física](../pruebas-beta.md).

- [x] **16/12:** [Ruta en el Muro](../muro.md), vista aérea automática al completar origen y destino, mismo trazado en el borrador y exclusión de fotos en el editor y en Frankfurt. Pendiente revisión visual al editar paradas.

- **16/12:** se retiraron del panel inicial del mapa los accesos a planificar y grabar. El detalle de una ruta calculada conserva la opción de compartir.

- [x] **Configuración y actividad → [Tus rutas](../../src/app/%28app%29/tus-rutas.tsx)** reúne rutas guardadas del Muro, incluidas citas y reposts. Se puede iniciar el trazado original o abrir la publicación guardada para quitar el marcador.

- [x] En desarrollo: [planificador y publicación](../../src/components/mapa/crear-recorrido.tsx), grabación voluntaria y [vista previa](../../src/components/ruta-adjunta.tsx). [Decisión 0042](../decisiones/0042-rutas-compartidas.md).
- [x] Clave de Stadia configurada en Frankfurt el 15/12.
- [ ] Verificar el cálculo por calles y probar en dos celulares: seguir el trazado, guardarlo y abrirlo desde el chat. Comprobar interrupción del GPS, bloqueo y eliminación.

Origen y destino en el mapa para viajes y envíos.

- [x] Pestaña **Mapa** en el medio de la barra: mapa propio con MapLibre, ubicación GPS en primer plano y un punto elegido. La tarjeta superior muestra los extremos de la ruta y permite intercambiarlos; **Ir hacia** calcula la ruta en moto por las calles ([mapa y ubicación](../mapa-y-ubicacion.md#cómo-funciona), [decisión 0016](../decisiones/0016-mapa-propio-con-maplibre.md)).
- [x] La función `calcular-ruta` publicada, con la clave de Stadia Maps en los secretos de Supabase ([pasos](../mapa-y-ubicacion.md#configuración-una-sola-vez)).
- [x] Los arreglos que encontró la revisión final de la pestaña Mapa, empezando por el toque largo en el teléfono ([registro de cambios](../registro-de-cambios.md)).
- [x] El mapa con el aspecto de las apps de navegación, como Waze, y sin la tarjeta vacía ([decisión 0017](../decisiones/0017-mapa-con-aspecto-de-navegacion.md)).
- [x] La hoja «¿Adónde vas?» abajo, deslizable; un solo destino con «Ir hacia» y la ruta en moto; los créditos plegables ([decisión 0018](../decisiones/0018-hoja-de-abajo-y-un-solo-destino.md)).
- [x] Buscador con Photon en teléfono y web, sugerencias por proximidad con GPS y búsqueda explícita por localidad. **Hogar** y **Trabajo** se guardan por cuenta con confirmación ([decisión 0031](../decisiones/0031-hogar-y-trabajo.md)).
- [x] Brújula para volver al norte y velocímetro con lecturas GPS recientes.
- [x] Avisos viales temporales: punto proyectado a una calle cercana, panel de confirmación y detalle, y marcadores agrupados que se actualizan en vivo ([decisión 0032](../decisiones/0032-avisos-viales.md)).
- [ ] Validar en el teléfono los arreglos, la hoja y los flujos de búsqueda, lugares privados y avisos; comprobar también la búsqueda en web ([qué probar](../mapa-y-ubicacion.md#pendiente)).
- [x] **Ir hacia** inicia la navegación en perspectiva, con próximo giro, calle actual, detalle, vista aérea y retorno a la conducción. [Implementación](../mapa-y-ubicacion.md).
- [ ] Comprobar en iPhone y Android el paso desde el inicio provisional al GPS, giro en cruces, pérdida de señal y recuperación de las pestañas al detener la ruta. Pendiente el recálculo al salir del trazado.
- [ ] Paradas intermedias, que el dueño dejó para más adelante ([pendiente](../mapa-y-ubicacion.md#pendiente)).
- [ ] Los proveedores del mapa listos para abrir la app: plan, alertas, inventario y respaldo ([proveedores del mapa](proveedores-del-mapa.md)).
- [ ] Elegir el origen y el destino de un pedido de viaje o de envío en el mapa. Necesita guardar las paradas en Supabase, con sus reglas de acceso.
- [ ] **MotoYa Maps**, los mapas propios por etapas ([motoya-maps.md](../motoya-maps.md), [decisión 0019](../decisiones/0019-motoya-maps-por-etapas.md)):
  - [x] Etapa 1, el código: el interruptor `PROVEEDOR_DE_RUTAS` entre Stadia y el Valhalla propio, con Stadia de respaldo; el precio sugerido por kilómetros y minutos en los pedidos; el servidor descrito en `infra/valhalla/`; y la comparación `npm run rutas:comparar`.
  - [ ] Etapa 1, en marcha: instalar el servidor propio, medir en CABA y el GBA y prender el interruptor, primero en desarrollo ([pruebas](../motoya-maps.md#pruebas)). Hay un [servidor de prueba](../motoya-maps.md#servidor-de-prueba) desde el 2026-12-08, solo para medir.
  - [x] Etapa 2: [Photon](../motoya-maps.md#etapa-2-buscador-con-photon) instalado en la VPS detrás de nginx, con el acceso HTTPS probado y el buscador integrado en Mapa. Queda la revisión de los [usos del geocodificador del teléfono](condiciones-del-buscador.md).
  - [ ] Etapa 3: calles propias en PMTiles.
  - [ ] Etapa 4: pedidos en Supabase con coordenadas (con la [etapa 1](etapa-1-supabase.md)).
  - [ ] Etapa 5: seguimiento en vivo de quien lleva el pedido, con su propia decisión de privacidad.
  - [ ] Etapa 6: asignar los pedidos por el tiempo de llegada.
  - [ ] Etapa 7: varias entregas con VROOM.

Parte de las [etapas del roadmap](../roadmap.md#etapas).
