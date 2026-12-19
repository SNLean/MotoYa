---
area: Sitio
clase: Roadmap
tipo: roadmap
grupo: Ley y tiendas
estado: En curso
orden: 10
---
# Landing publicada

- [x] Rediseño azul y [guías actualizadas](../landing.md) en local (18/12/2026).
- [ ] Aprobar la vista previa y publicar la nueva versión. Verificar la portada y la imagen compartida desde el dominio.

La landing promocional de `sitio/` ([landing.md](../landing.md), [decisión 0022](../decisiones/0022-landing-estatica-en-sitio.md)) está publicada en `https://motosargentina.com` desde el 2026-12-09, servida desde la VPS de prueba ([decisión 0023](../decisiones/0023-landing-publicada-en-la-vps.md)).

- [x] **Dónde se sirve:** en `motosargentina.com` ([decisión 0013](../decisiones/0013-dominio-motosargentina-com.md)), con HTTPS, sin registro de accesos y con el `<link rel="canonical">` puesto.
- [x] **Bing Webmaster Tools:** importado desde Search Console, `sitemap.xml` enviado y las cuatro direcciones mandadas, el 2026-12-09 ([buscadores](../landing.md#buscadores)).
- [x] **Google Search Console:** propiedad de dominio verificada con un registro TXT en Hostinger, `sitemap.xml` enviado e indexación de la portada pedida, el 2026-12-09 ([buscadores](../landing.md#buscadores)).

Lo que falta:

- **Un servidor que no sea de prueba:** hoy comparte la VPS de prueba con proyectos de terceros (controles 8.22 y 8.31), y Hostinger y la VPS tienen que quedar anotados como proveedores (controles 5.19 a 5.23).
- **IndexNow**, para avisarle a Bing y a otros buscadores cada vez que se publica un cambio ([buscadores](../landing.md#buscadores)). Search Console y Bing Webmaster Tools ya están hechos (ver arriba).
- **Verificación en dos pasos en la cuenta de Google que es dueña de la propiedad de Search Console y de Bing Webmaster Tools** (control 5.17): quien entra a esa cuenta puede cambiar cómo aparece el sitio en Google y en Bing. Hecho: el dueño confirmó el 2026-12-10 que todas sus cuentas personales tienen la verificación en dos pasos activa.
- **Completar la política de privacidad y los términos:** desde el 2026-12-10 están en `/privacidad/` y `/terminos/`, enlazados desde el pie, pero con los datos del responsable por completar y fuera de los buscadores ([páginas legales](../landing.md#páginas-legales), [política de privacidad](politica-de-privacidad-y-consentimiento.md), [términos](terminos-y-condiciones.md)).
- **Licencia del kit de la skill de diseño** (`sitio/assets/`): no trae una licencia escrita. Hay que confirmar con su autor que se puede redistribuir en un repositorio público, o reemplazarlo (control 5.32).
- **Las insignias con enlace** a la ficha de cada tienda, recién cuando la app esté publicada ([etapa 5](etapa-5-tiendas.md), [landing.md](../landing.md#al-publicar-en-las-tiendas)).
- **Sin analíticas ni cookies** mientras no haya una política que las cubra; si se suman, con aviso y consentimiento (Ley 25.326).

Parte del [camino hacia la certificación ISO](../roadmap.md#camino-hacia-la-certificación-iso).
