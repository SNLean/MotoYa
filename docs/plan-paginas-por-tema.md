---
area: Sitio
clase: Plan
---
# Plan: una página por tema en la landing

Es el punto 1 de la investigación sobre tráfico orgánico del 2026-12-09: hoy la landing (`https://motosargentina.com`, [landing.md](landing.md)) es una sola página y compite por todas las búsquedas a la vez. Google posiciona páginas, no sitios, así que cada búsqueda importante necesita una página propia, con su título, su descripción y un contenido que la responda.

**Estado:** la fase 1 está hecha (2026-12-09): las páginas de comprar y vender, de grupos y de ruta en moto, la 404, los enlaces y el generador ([decisión 0024](decisiones/0024-landing-armada-con-un-generador.md)). Falta la fase 2. Se arma por fases, un PR por fase.

## Principios

- **Una intención por página.** Cada página responde una búsqueda («quiero vender mi moto», «busco gente para salir a rodar»), no repite la portada con otro título.
- **Solo lo que la app hace.** Todo sale de [producto.md](producto.md), [mapa-y-ubicacion.md](mapa-y-ubicacion.md) y [motoya-maps.md](motoya-maps.md). Nada de cifras, ciudades, opiniones ni funciones que no existan. La app todavía no está en las tiendas y sus datos todavía no son públicos: cada página lo dice («Muy pronto») y no promete que ya haya gente publicando.
- **Nada de páginas puerta.** No se arma una página por ciudad ni por marca de moto con el mismo texto cambiado: Google las penaliza. Una página por ciudad solo tendría sentido con actividad real de la comunidad en esa ciudad.
- **Contenido que sirva aunque no bajes la app.** Cada página suma algo útil sobre el tema (cómo comprar una moto usada con los papeles en regla, cómo armar una salida en grupo), además de cómo lo resuelve MotoYa.
- **La portada sigue siendo el centro:** se queda con «app para motoqueros», «red social de motos» y «comunidad motoquera», y enlaza a cada página.

## Páginas

Los volúmenes de búsqueda no se conocen: no hay acceso a herramientas de palabras clave. Las palabras salen de lo que se vio en Google para Argentina ([landing.md](landing.md#buscadores)) y se ajustan con lo que muestre Search Console a las 4 y a las 8 semanas.

| Fase | Dirección | Búsqueda principal | Otras búsquedas | Título grande (`h1`) propuesto |
| --- | --- | --- | --- | --- |
| 1 | `/comprar-y-vender-motos/` | comprar y vender motos usadas | vender mi moto, motos usadas entre particulares, repuestos de moto usados, cascos e indumentaria de moto | Comprá y vendé motos y repuestos entre motoqueros |
| 1 | `/grupos-para-salir-en-moto/` | grupos para salir en moto | rodadas en moto, salidas en moto, grupos de motoqueros, amigos para rodar | Armá tu grupo para salir a rodar |
| 1 | `/ruta-en-moto/` | ruta en moto | mapa para moto, calcular ruta en moto, cuánto tardo en moto | La ruta en moto, no la del auto |
| 2 | `/envios-en-moto/` | envíos en moto | mandar un paquete en moto, mensajería en moto | Mandá un paquete con alguien que tiene moto |
| En espera | `/viajes-en-moto/` | viaje en moto | — | — |

### Qué lleva cada una

**Comprar y vender motos y repuestos** (`/comprar-y-vender-motos/`)
- Cómo se publica: los pasos del Market y sus categorías (Motos, Repuestos, Indumentaria, Accesorios y Otros, las de `CATEGORIAS_ARTICULO` en `src/types/models.ts`).
- Cómo se compra: buscar, ver el detalle y hablar con quien vende por chat, sin intermediarios.
- Guía corta para comprar una moto usada en Argentina: título y cédula, informe de dominio, verificación policial para transferir, ver la moto antes de pagar y encontrarse en un lugar público. Cada dato se confirma con la fuente oficial (DNRPA) antes de publicarlo, y se enlaza.
- **El Market es gratis:** publicar y comprar no cobra comisión (lo confirmó el dueño el 2026-12-09). Va en la portada de la página y en sus preguntas.
- Preguntas propias: si cobra comisión (no), qué se puede vender, cómo se contacta a quien vende.

**Grupos para salir en moto** (`/grupos-para-salir-en-moto/`)
- Cómo se arma la salida: el muro para invitar, las solicitudes de amistad, el grupo de chat para la hora y el punto de encuentro.
- Que entran todas las cilindradas, y también quien todavía no tiene moto.
- Una guía corta para organizar una rodada (ritmo, punto de encuentro, quién abre y quién cierra la fila), escrita con gente que sale de verdad o revisada por ella.
- Es la búsqueda con menos competencia argentina: buena para empezar.

**Ruta en moto** (`/ruta-en-moto/`)
- Cómo funciona: elegir el destino (buscar la dirección o mantener apretado el mapa), tocar «Ir hacia» y ver el tiempo y la distancia.
- Por qué la ruta es de moto: el servidor de rutas usa el perfil de moto de Valhalla ([motoya-maps.md](motoya-maps.md)), y el mapa sale de datos abiertos (OpenStreetMap).
- Privacidad de la ubicación: solo con la app abierta, no se guarda ni se comparte.
- **No** se presenta como navegador con indicaciones paso a paso: la app no lo hace.

**Envíos en moto** (`/envios-en-moto/`, fase 2)
- Cómo se pide, el precio que ofrecés y el sugerido por la ruta, quién lo acepta («Lo llevo») y cómo se marca entregado.
- **Antes de publicarla, revisión legal:** en CABA la mensajería en moto tiene un registro propio (RUTRAMUR) para quienes la hacen, y hay que ver qué le corresponde a la app y a quien lleva el paquete, y qué pasa con el seguro.

**Viajes en moto** (en espera)
- Llevar a una persona en moto cobrando está en una zona gris en la Argentina: no se encontró una norma que lo habilite ni que lo prohíba en CABA, y lo regula cada jurisdicción. Hasta tener una opinión legal, **no se arma una página** que apunte a «viaje en moto» o «mototaxi». Los viajes siguen nombrados en la portada y en la página de envíos, sin posicionarlos.

## Cómo es cada página

Todas con el mismo esqueleto, en el estilo de la landing ([identidad-visual.md](identidad-visual.md)):

1. **Portada propia:** el `h1` con la búsqueda principal, una frase que la responda, el botón *Descargar la app* (lleva a la sección de descarga de la portada) y una pantalla de la app dibujada en HTML, como en la landing.
2. **Cómo funciona en MotoYa:** tres o cuatro pasos, cada uno con su pedazo de pantalla.
3. **La parte útil del tema:** la guía o los consejos de arriba.
4. **Preguntas frecuentes propias:** de tres a cinco, distintas de las de la portada.
5. **Otras páginas:** enlaces a dos páginas relacionadas y a la portada.
6. **Cierre:** el botón de descarga y el pie de siempre.

Entre 500 y 800 palabras cada una, sin repetir los textos de la portada ni de las otras páginas. Título de hasta 60 caracteres y descripción de hasta 155, distintos en cada página.

## Enlaces entre páginas

- **Portada:** cada tarjeta de funciones suma su enlace («Cómo funciona el Market»), y el menú desplegable *Funciones* lleva a las páginas en lugar de a la sección.
- **Pie:** la columna «La app» lista las páginas.
- **Cada página:** una ruta arriba («Inicio › Market») y dos páginas relacionadas abajo.

## Parte técnica

- **Direcciones** como carpetas (`sitio/comprar-y-vender-motos/index.html`), con barra al final. nginx y `npm run sitio` ya las sirven así; no hay que tocar el servidor.
- **En cada página:** su `canonical`, Open Graph y Twitter propios, y datos estructurados de schema.org: `WebPage` (parte del `WebSite` de la portada), `BreadcrumbList` y `FAQPage` con las mismas preguntas que se ven.
- **`sitemap.xml`** con todas las páginas y su `lastmod`.
- **Una página 404 propia,** con la misma navegación, para que un enlace roto no sea un callejón sin salida (`error_page` en `infra/landing/nginx.conf`; es el único cambio del servidor, y se instala a mano).
- **Cómo se arman** (se decidió así en la fase 1, [decisión 0024](decisiones/0024-landing-armada-con-un-generador.md)): escribir a mano cinco páginas con el mismo encabezado, menú y pie es fácil de desordenar. La propuesta es un generador chico, `scripts/armar-sitio.ts` (`npm run sitio:armar`), con una plantilla y un archivo por página (sus metadatos y su contenido). El generador escribe las páginas en `sitio/` y también el `sitemap.xml`. Lo generado se sube al repositorio, así el servidor sigue copiando `sitio/` tal cual, sin armar nada.
  - Una prueba de Jest comprueba que lo subido esté al día con el generador, que títulos y descripciones sean únicos y del largo justo, que cada página esté en el `sitemap.xml` con su `canonical`, que el `FAQPage` sea igual a las preguntas visibles y que no haya código incrustado (la política de seguridad lo bloquea).
  - Se anota como decisión nueva cuando se haga.
- **Chequeos de la skill de diseño** en cada página nueva: el de estructura (`check.mjs`) y el de textos (`copy-lint`).

## Fases

1. **Fase 1:** el generador y la plantilla, las páginas de comprar y vender, de grupos y de ruta en moto, los enlaces desde la portada y el pie, la 404 y el `sitemap.xml`. Un PR.
2. **Fase 2:** la página de envíos, después de la revisión legal. Un PR.
3. **Después:** los viajes, solo con opinión legal favorable.

Al publicar cada fase: mandar a inspeccionar cada dirección nueva en Search Console y pedir su indexación.

## Cómo se mide

- **A las 4 y a las 8 semanas de cada fase**, en Search Console → Rendimiento, filtrando por página: con qué búsquedas aparece, cuántas veces, en qué posición y cuántos clics recibe.
- Si una página aparece mucho y recibe pocos clics, se cambian su título y su descripción.
- Si no aparece para su búsqueda principal, se revisa si el contenido la responde de verdad o si conviene apuntar a otra búsqueda.

## Qué falta definir con el dueño

- **La revisión legal de envíos y viajes en moto,** antes de la fase 2.
- **Quién revisa las guías:** los consejos para salir en grupo y para comprar una moto usada conviene que los lea alguien que lo hace seguido. Los datos de la compra de una moto usada se confirmaron con el [trámite oficial del informe de dominio](https://www.argentina.gob.ar/servicio/solicitar-un-informe-de-dominio-del-automotor); la verificación policial y los costos los confirma cada registro, por eso la página no da montos.
- **El visto bueno a la lista de búsquedas** de la tabla de arriba.

## Fuentes

- Búsquedas en Google para Argentina del 2026-12-09 ([landing.md](landing.md#buscadores)).
- [Guía de SEO para principiantes de Google](https://developers.google.com/search/docs/fundamentals/seo-starter-guide): contenido útil, escrito para personas, y una página clara por tema.
- [AppTweak](https://www.apptweak.com/en/aso-blog/seo-for-apps) y [Mobile Action](https://www.mobileaction.co/blog/seo-for-apps/): el SEO de la web de una app trae a la gente y la ficha de la tienda la convierte.
- Transporte en moto: el [registro RUTRAMUR de CABA](https://buenosaires.gob.ar/movilidad-e-infraestructura/movilidad/rutramur) y la [Ley 5526 de CABA](https://boletinoficial.buenosaires.gob.ar/normativaba/norma/318322). No es asesoramiento legal.
