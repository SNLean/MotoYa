---
area: Mapa
clase: Roadmap
tipo: roadmap
grupo: Seguridad técnica
estado: Pendiente
orden: 10
---
# Proveedores del mapa

La pestaña Mapa usa dos proveedores de afuera ([decisión 0016](../decisiones/0016-mapa-propio-con-maplibre.md)): **OpenFreeMap**, que da las calles, y **Stadia Maps**, que calcula la ruta en moto a través de la función `calcular-ruta`. Con [MotoYa Maps](../motoya-maps.md) ([decisión 0019](../decisiones/0019-motoya-maps-por-etapas.md)) se suma un **servidor de rutas propio** (Valhalla detrás de Caddy), y Stadia queda de respaldo. El código ya está listo; falta esto antes de abrir la app al público:

- Pasar Stadia al plan Starter y poner alertas de gasto: el plan gratis es para desarrollar. La ruta se pide una vez por cada *Ir hacia* ([decisión 0018](../decisiones/0018-hoja-de-abajo-y-un-solo-destino.md)).
- La clave de Stadia solo en los secretos de Supabase (`STADIA_MAPS_API_KEY`), nunca en la app ni en el repositorio. Claves separadas para desarrollo y producción, junto con los [entornos separados](plan-pro-entornos-y-backups.md).
- ✅ Un límite de pedidos de ruta por persona en `calcular-ruta` (2026-12-11): 30 por hora, contados en la base por `gastar_pedido_de_ruta` ([modelo-de-datos.md](../modelo-de-datos.md)). La base guarda solo cuántos pedidos hizo cada persona en cada hora, y borra lo de más de un día.
- Confirmar dónde están los servidores de OpenFreeMap y qué guarda cada proveedor, y por cuánto tiempo.
- Actualizar el inventario del SGSI (controles 5.19 a 5.23): OpenFreeMap ve la IP y la zona consultada; el motor de rutas recibe los extremos. [Photon en Brasil](../../infra/photon/README.md) recibe la consulta y, si está disponible, la zona aproximada. Revisar también la [búsqueda alternativa del sistema](condiciones-del-buscador.md).
- Un respaldo por si OpenFreeMap deja de andar, porque no da garantías. La dirección de las calles está en un solo lugar, `src/lib/estilo-del-mapa.ts`. La etapa 3 de MotoYa Maps (calles propias en PMTiles) es ese respaldo.
- **El servidor de rutas propio** ([cómo se instala y se opera](../motoya-maps.md#servidor-de-rutas-propio)):
  - en la Unión Europea, con acceso solo por llave SSH y el cortafuegos abierto en los puertos 22, 80 y 443 (controles 8.2, 8.5 y 8.20);
  - el token de Caddy solo en el `.env` del servidor y en los secretos de Supabase, distinto en desarrollo y en producción;
  - parches del sistema, de Valhalla y de Caddy una vez por mes, con las versiones fijas en `infra/valhalla/compose.yaml` (8.8 y 8.32);
  - confirmar en la primera instalación que los registros de Valhalla no anotan coordenadas (8.15 y 5.34);
  - una alerta si se cae, además de lo que muestran los registros de la función (8.16);
  - el proveedor del servidor en el inventario de proveedores, con su contrato y dónde guarda los datos (5.19 a 5.23);
  - mientras tanto, hay uno de prueba en Brasil, solo para medir, con sus propios pendientes ([Servidor de rutas de prueba compartido](servidor-de-rutas-de-prueba.md)).

Parte del [camino hacia la certificación ISO](../roadmap.md#camino-hacia-la-certificación-iso).
