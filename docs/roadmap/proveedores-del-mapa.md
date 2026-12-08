---
tipo: roadmap
grupo: Seguridad técnica
estado: Pendiente
orden: 10
---
# Proveedores del mapa

La pestaña Mapa usa dos proveedores de afuera ([decisión 0016](../decisiones/0016-mapa-propio-con-maplibre.md)): **OpenFreeMap**, que da las calles, y **Stadia Maps**, que calcula la ruta en moto a través de la función `calcular-ruta`. El código ya está listo; falta esto antes de abrir la app al público:

- Pasar Stadia al plan Starter y poner alertas de gasto: el plan gratis es para desarrollar. La ruta se pide una vez por cada *Ir hacia* ([decisión 0018](../decisiones/0018-hoja-de-abajo-y-un-solo-destino.md)).
- La clave de Stadia solo en los secretos de Supabase (`STADIA_MAPS_API_KEY`), nunca en la app ni en el repositorio. Claves separadas para desarrollo y producción, junto con los [entornos separados](plan-pro-entornos-y-backups.md).
- Un límite de pedidos de ruta por persona en `calcular-ruta`: hoy cualquiera con sesión puede gastar créditos de Stadia sin tope.
- Confirmar dónde están los servidores de OpenFreeMap y qué guarda cada proveedor, y por cuánto tiempo.
- Los dos proveedores en el inventario de proveedores del SGSI (controles 5.19 a 5.23): OpenFreeMap ve la dirección IP y la zona del mapa que se mira; Stadia, la ubicación y el destino.
- Un respaldo por si OpenFreeMap deja de andar, porque no da garantías. La dirección de las calles está en un solo lugar, `src/lib/estilo-del-mapa.ts`.

Parte del [camino hacia la certificación ISO](../roadmap.md#camino-hacia-la-certificación-iso).
