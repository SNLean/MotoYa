---
area: Privacidad
clase: Roadmap
tipo: roadmap
grupo: Ley y tiendas
estado: Pendiente
orden: 9
---
# Avisos de licencias en la app

Algunas librerías de código abierto que viajan dentro de la app piden mostrar su aviso de copyright y su licencia en la app publicada. Por ejemplo, MapLibre GL JS (BSD 3), que dibuja el mapa, y en la etapa 3 de [MotoYa Maps](../motoya-maps.md#licencias-y-créditos), `pmtiles` (BSD 3). Hoy la app no los muestra en ningún lado. Se encontró al revisar las licencias de MotoYa Maps ([decisión 0019](../decisiones/0019-motoya-maps-por-etapas.md)).

Antes de publicar en las tiendas:

- Sacar la lista de licencias de las dependencias que van en la app (no las de desarrollo), con una herramienta que la arme sola desde `package-lock.json`, para que no quede vieja.
- Mostrarla en la app, por ejemplo en **Perfil → Licencias**, con el texto de cada aviso.
- Revisarla en cada PR que suma una dependencia.

Para ISO/IEC 27001 es el control 5.32 (derechos de propiedad intelectual).

Parte del [camino hacia la certificación ISO](../roadmap.md#camino-hacia-la-certificación-iso).
