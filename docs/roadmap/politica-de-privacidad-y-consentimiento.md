---
tipo: roadmap
grupo: Ley y tiendas
estado: En curso
orden: 2
---
# Política de privacidad y consentimiento

Política de privacidad con todo lo que pide el art. 6, y consentimiento expreso al registrarse (guardando versión y fecha).

Tiene que contar que la pestaña Mapa usa la ubicación solo con la app abierta y no la guarda, y quién más la ve, todos fuera del país ([decisión 0016](../decisiones/0016-mapa-propio-con-maplibre.md)): Stadia Maps recibe la ubicación y el destino para calcular la ruta (en la Unión Europea), OpenFreeMap ve la zona del mapa que se mira, y el buscador de direcciones es el del teléfono (Apple en iOS, Google en Android).

Hecho (2026-12-10):

- [x] Primera versión publicada en `https://motosargentina.com/privacidad/` ([páginas legales](../landing.md#páginas-legales), [decisión 0026](../decisiones/0026-paginas-legales-en-la-landing.md)). Cubre lo del art. 6 (responsable y domicilio, finalidad, destinatarios, datos obligatorios, derechos y cómo ejercerlos), los proveedores (Supabase en Frankfurt, el servidor de rutas o Stadia Maps, OpenFreeMap, el buscador del teléfono, Google y Hostinger), la transferencia internacional, los plazos de los arts. 14 y 16, la leyenda de la AAIP, la edad mínima (18 años) y que la web no usa cookies ni analíticas.
- [x] Enlazada desde el pie de todas las páginas de la landing, en lugar de la sección `#privacidad` de la portada.

Lo que falta:

- **Completar los datos marcados** en el texto: `[NOMBRE O RAZÓN SOCIAL]`, `[CUIT]`, `[DOMICILIO]`, `[NÚMERO DE INSCRIPCIÓN]` (sale de [inscribir la base de datos](inscribir-la-base-de-datos.md)) y `[FECHA DE VIGENCIA]`. Después, sacar `"noIndexar": true` de la página en `sitio-fuente/paginas.json`. Una prueba impide indexar una página que todavía tenga datos sin completar.
- **Crear la casilla `privacidad@motosargentina.com`** en Hostinger: es la dirección para los pedidos de acceso, rectificación y supresión ([circuito](pedidos-de-acceso-rectificacion-y-supresion.md)).
- **Revisión de un abogado** especializado en datos personales, incluido el texto exacto que pide la Res. AAIP 14/2018 ([informe](../informe-normas-iso.md)).
- **El consentimiento en la app:** una casilla en el último paso del registro (y en `completar-perfil`, para quien entra con Google) con enlaces a las dos páginas, guardando en `perfiles` la versión aceptada y la fecha. Hoy el registro muestra solo `AvisoPrivacidad`.
- **Mantenerla al día:** cada vez que la app sume un dato o un proveedor (fotos o chats en Supabase, notificaciones push, pedidos en el servidor), se actualiza el texto y su versión. Hoy las publicaciones, el Market, los chats y los pedidos viven solo en el teléfono.
- **El enlace en la ficha de cada tienda,** al publicar ([etapa 5](etapa-5-tiendas.md)).

Parte del [camino hacia la certificación ISO](../roadmap.md#camino-hacia-la-certificación-iso).
