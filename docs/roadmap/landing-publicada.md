---
tipo: roadmap
grupo: Ley y tiendas
estado: Pendiente
orden: 10
---
# Landing publicada

La landing promocional ya está armada en `sitio/` ([landing.md](../landing.md), [decisión 0022](../decisiones/0022-landing-estatica-en-sitio.md)), pero no está publicada. Antes de ponerla en internet:

- **Dónde se sirve:** en `motosargentina.com` ([decisión 0013](../decisiones/0013-dominio-motosargentina-com.md)), con HTTPS, y que el servidor quede anotado como proveedor (controles 5.19 a 5.23). Al publicarla, se descomenta el `<link rel="canonical">` del `index.html`.
- **Política de privacidad enlazada desde el pie,** la misma que piden las tiendas ([política de privacidad](politica-de-privacidad-y-consentimiento.md)). Hoy el enlace «Privacidad» del pie lleva a la sección de la propia página, que no es una política.
- **Licencia del kit de la skill de diseño** (`sitio/assets/`): no trae una licencia escrita. Hay que confirmar con su autor que se puede redistribuir en un repositorio público, o reemplazarlo (control 5.32).
- **Las insignias con enlace** a la ficha de cada tienda, recién cuando la app esté publicada ([etapa 5](etapa-5-tiendas.md), [landing.md](../landing.md#al-publicar-en-las-tiendas)).
- **Sin analíticas ni cookies** mientras no haya una política que las cubra; si se suman, con aviso y consentimiento (Ley 25.326).

Parte del [camino hacia la certificación ISO](../roadmap.md#camino-hacia-la-certificación-iso).
