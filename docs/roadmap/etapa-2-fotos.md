---
area: Comunidad
clase: Roadmap
tipo: roadmap
grupo: Etapas
estado: En curso
orden: 2
---
# Etapa 2 — Fotos

Foto de perfil, de publicaciones y de artículos del market.

- [x] [Marketplace](../market-y-fotos.md) con portadas cuadradas, favoritos y filtros. Diseño aprobado por el titular.

- **Hecho:** fotos de los artículos del Market, guardadas en el teléfono: galería o cámara, hasta 10, ordenadas, la primera como portada y al menos una para publicar, sin EXIF ([market-y-fotos.md](../market-y-fotos.md), [decisión 0025](../decisiones/0025-fotos-de-articulos-en-el-telefono.md)).
- **Hecho:** con Supabase, las fotos del Market se suben a Storage (bucket privado `fotos-articulos`, direcciones firmadas), recodificadas y sin EXIF ([decisión 0028](../decisiones/0028-datos-de-la-comunidad-en-supabase.md)). Aplicado en el proyecto de prueba.
- **Hecho:** el [muro](../muro.md) admite hasta diez fotos. [Historias](../../infra/historias/README.md) procesa fotos y miniaturas WebP y videos MP4 en la VPS privada.
- **Falta:** fotos de perfil, conversión de muro, citas y Market a WebP privado, compatibilidad con fotos anteriores y [pruebas entre dispositivos](../pruebas-beta.md).

Parte de las [etapas del roadmap](../roadmap.md#etapas).
