---
tipo: roadmap
grupo: Seguridad técnica
estado: Pendiente
orden: 10
---
# Claves de Google Maps limitadas y con cuota

La pestaña Mapa usa cuatro claves de Google ([decisión 0015](../decisiones/0015-mapa-con-google-maps.md)). El código ya está listo; falta lo que se hace en Google Cloud y en Supabase, como dice [mapa-y-ubicacion.md](../mapa-y-ubicacion.md#configuración-una-sola-vez):

- Cada clave limitada a su app o su dominio y solo a su API. La del servidor, solo a Routes API y con un límite por día, porque no se puede atar a una app.
- La clave del servidor solo en los secretos de Supabase (`GOOGLE_MAPS_SERVER_API_KEY`), nunca en la app ni en el repositorio.
- Presupuesto con alertas en la cuenta de facturación de Google.
- Map ID propio para la web (hoy, sin él, se usa `DEMO_MAP_ID`) y el dominio de producción en la clave de la web.
- Claves separadas para desarrollo y producción, junto con los [entornos separados](plan-pro-entornos-y-backups.md).
- Google como proveedor que recibe ubicaciones, en el inventario de proveedores del SGSI (controles 5.19 a 5.23).

Parte del [camino hacia la certificación ISO](../roadmap.md#camino-hacia-la-certificación-iso).
