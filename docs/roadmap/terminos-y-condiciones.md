---
area: Privacidad
clase: Roadmap
tipo: roadmap
grupo: Ley y tiendas
estado: En curso
orden: 11
---
# Términos y condiciones

Las reglas de uso de MotoYa, publicadas en `https://motosargentina.com/terminos/` ([páginas legales](../landing.md#páginas-legales), [decisión 0026](../decisiones/0026-paginas-legales-en-la-landing.md)). Las piden Apple y Google, y hacen falta porque la app tiene compraventa entre personas (Market), viajes y envíos pagos (pedidos) y contenido de la comunidad.

Hecho (2026-12-10):

- [x] Primera versión del texto en `sitio-fuente/paginas/terminos.html`, con cuenta (18 años o más), conducta, contenido, Market, viajes y envíos, mapa, responsabilidad (sin limitar la Ley de Defensa del Consumidor 24.240), suspensión, cambios y ley aplicable.
- [x] Enlazada desde el pie de todas las páginas de la landing.
- [x] **Aceptarlos al registrarse:** la misma casilla que la [política de privacidad](politica-de-privacidad-y-consentimiento.md), con versión y fecha guardadas en `perfiles` ([decisión 0027](../decisiones/0027-consentimiento-con-version-y-fecha.md)).

Lo que falta:

- **Completar los datos marcados** en el texto (es **lo último** del camino a producción; el dueño decidió el 2026-12-10 dejar los nombres y datos legales del responsable para el final, después de todo lo demás): `[NOMBRE O RAZÓN SOCIAL]`, `[CUIT]`, `[DOMICILIO]` y `[FECHA DE VIGENCIA]`. Después, sacar `"noIndexar": true` de la página en `sitio-fuente/paginas.json`.
- [x] 13/12/2026: recepción confirmada en el [alias de privacidad](politica-de-privacidad-y-consentimiento.md), contacto común de los términos y la política.
- **Revisión de un abogado,** sobre todo la parte de viajes y envíos: llevar personas en moto cobrando está en una zona gris y en CABA la mensajería en moto tiene su propio registro (RUTRAMUR) ([plan de páginas por tema](../plan-paginas-por-tema.md)).
- **Pedir la aceptación de nuevo** cuando cambie la versión (y a los perfiles de antes de la casilla): está en la nota de la [política de privacidad](politica-de-privacidad-y-consentimiento.md).
- **Denunciar y bloquear desde la app:** Apple lo pide para apps con contenido de la comunidad. Hoy las denuncias van por mail.
- **El enlace a los términos en la ficha de cada tienda,** al publicar ([etapa 5](etapa-5-tiendas.md)).

Parte del [camino hacia la certificación ISO](../roadmap.md#camino-hacia-la-certificación-iso).
