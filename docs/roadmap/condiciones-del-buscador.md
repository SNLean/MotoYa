---
area: Mapa
clase: Roadmap
tipo: roadmap
grupo: Ley y tiendas
estado: Pendiente
orden: 7
---
# Condiciones del buscador de direcciones

La pestaña Mapa usa [Photon propio con datos de OpenStreetMap](../motoya-maps.md#etapa-2-buscador-con-photon) para las sugerencias en iOS, Android y la web. La lista acredita a OpenStreetMap. El texto y, cuando corresponde, una zona aproximada llegan al servidor de MotoYa; ver [privacidad del mapa](../mapa-y-ubicacion.md#privacidad).

Antes de publicar en las tiendas queda revisar las condiciones de Apple y Google para los resultados que aún vienen del teléfono (`expo-location`) y se muestran sobre MapLibre ([decisión 0016](../decisiones/0016-mapa-propio-con-maplibre.md)): la búsqueda manual cuando no hay sugerencias y el nombre de un punto elegido en el mapa. La cotización de viajes y envíos también sigue buscando las direcciones con el geocodificador del teléfono; Photon por ahora solo se usa en Mapa. Si las condiciones no permiten esos usos, queda por definir su reemplazo.

Parte del [camino hacia la certificación ISO](../roadmap.md#camino-hacia-la-certificación-iso).
