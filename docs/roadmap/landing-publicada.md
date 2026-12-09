---
tipo: roadmap
grupo: Ley y tiendas
estado: En curso
orden: 10
---
# Landing publicada

La landing promocional de `sitio/` ([landing.md](../landing.md), [decisión 0022](../decisiones/0022-landing-estatica-en-sitio.md)) está publicada en `https://motosargentina.com` desde el 2026-12-09, servida desde la VPS de prueba ([decisión 0023](../decisiones/0023-landing-publicada-en-la-vps.md)).

- [x] **Dónde se sirve:** en `motosargentina.com` ([decisión 0013](../decisiones/0013-dominio-motosargentina-com.md)), con HTTPS, sin registro de accesos y con el `<link rel="canonical">` puesto.

Lo que falta:

- **Un servidor que no sea de prueba:** hoy comparte la VPS de prueba con proyectos de terceros (controles 8.22 y 8.31), y Hostinger y la VPS tienen que quedar anotados como proveedores (controles 5.19 a 5.23).
- **Alta en Google Search Console y Bing Webmaster Tools,** verificando el dominio con un registro TXT en Hostinger, y envío del `sitemap.xml` ([buscadores](../landing.md#buscadores)). Necesita una cuenta de Google del dueño, que tiene que quedar con verificación en dos pasos (control 5.17).
- **Política de privacidad enlazada desde el pie,** la misma que piden las tiendas ([política de privacidad](politica-de-privacidad-y-consentimiento.md)). Hoy el enlace «Privacidad» del pie lleva a la sección de la propia página, que no es una política.
- **Licencia del kit de la skill de diseño** (`sitio/assets/`): no trae una licencia escrita. Hay que confirmar con su autor que se puede redistribuir en un repositorio público, o reemplazarlo (control 5.32).
- **Las insignias con enlace** a la ficha de cada tienda, recién cuando la app esté publicada ([etapa 5](etapa-5-tiendas.md), [landing.md](../landing.md#al-publicar-en-las-tiendas)).
- **Sin analíticas ni cookies** mientras no haya una política que las cubra; si se suman, con aviso y consentimiento (Ley 25.326).

Parte del [camino hacia la certificación ISO](../roadmap.md#camino-hacia-la-certificación-iso).
