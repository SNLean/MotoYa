---
area: Sitio
clase: Guía
---
# Landing promocional

La página web que presenta MotoYa y lleva a bajarla de las tiendas. Es un sitio estático aparte de la app, en `sitio/` ([decisión 0022](decisiones/0022-landing-estatica-en-sitio.md)). Está publicada en **https://motosargentina.com** desde el 2026-12-09 ([cómo](#publicada-en-motosargentinacom)).

## Páginas

| Dirección | Qué es |
| --- | --- |
| `/` | La portada (abajo). Apunta a «app para motoqueros», «red social de motos» y «comunidad motoquera». |
| `/comprar-y-vender-motos/` | El Market: gratis y sin comisión, cómo funciona y qué revisar antes de pagar una moto usada (informe de dominio, deudas, números de motor y cuadro, verla en persona y la transferencia con el 08). |
| `/grupos-para-salir-en-moto/` | Invitar desde el muro, sumar amigos y coordinar en un grupo, y cómo armar una rodada. |
| `/ruta-en-moto/` | El mapa: elegir el destino, «Ir hacia», tiempo y distancia, por qué la ruta es de moto y qué pasa con la ubicación. Aclara que no hay indicaciones paso a paso. |
| `/privacidad/` | La política de privacidad ([páginas legales](#páginas-legales)). No se indexa mientras tenga datos sin completar. |
| `/eliminar-cuenta/` | [Formulario local de baja y recuperación](../sitio-fuente/paginas/eliminar-cuenta.html). Requiere la función de cuenta y el proxy actualizados. |
| `/terminos/` | Los términos y condiciones ([páginas legales](#páginas-legales)). No se indexa mientras tenga datos sin completar. |
| `/404.html` | La página de «no existe», con enlaces a las demás. No se indexa. |

Cada página por tema tiene su portada con una pantalla dibujada de la app, cómo funciona, una parte útil del tema, sus preguntas frecuentes y enlaces a las otras ([plan](plan-paginas-por-tema.md)). El menú (*Funciones*, *Market*, *Grupos*, *Ruta*, *Preguntas*) y el pie llevan a todas. El pie, además, lleva a las dos páginas legales.

## Páginas legales

**Borrador local del 13/12/2026:** [privacidad](../sitio-fuente/paginas/privacidad.html) incorpora Historias, almacenamiento en Brasil, buscador, lugares privados y avisos viales. Pendientes de [aprobación y publicación](roadmap/politica-de-privacidad-y-consentimiento.md). La fecha de edición del sitio no es la fecha de vigencia.

La política de privacidad (`/privacidad/`) y los términos y condiciones (`/terminos/`) están desde el 2026-12-10 ([decisión 0026](decisiones/0026-paginas-legales-en-la-landing.md)). Son las direcciones que van a enlazar las tiendas y la app.

- **Fuente:** `sitio-fuente/paginas/privacidad.html` y `terminos.html`, con el estilo `.legal` de `sitio/estilos.css` (texto a 68 caracteres de ancho y un recuadro con el resumen arriba).
- **Qué dicen:** solo lo que la app hace hoy, sacado de [producto.md](producto.md), [modelo-de-datos.md](modelo-de-datos.md), [mapa-y-ubicacion.md](mapa-y-ubicacion.md) y [market-y-fotos.md](market-y-fotos.md). Si la app suma un dato, un uso o un proveedor, se actualiza el texto en el mismo cambio, con una versión y una fecha nuevas, y su `actualizada` en `paginas.json`.
- **Contacto:** `privacidad@motosargentina.com` para derechos sobre los datos, denuncias y reclamos. Es un alias de `no-reply@motosargentina.com` en Hostinger. El 13/12/2026 el dueño confirmó la recepción de un correo de prueba.
- **Datos por completar:** van entre corchetes, en mayúsculas. El kit de diseño los marca en la página con un recuadro rojo punteado.

  | Dato | Dónde |
  | --- | --- |
  | `[NOMBRE O RAZÓN SOCIAL]`, `[CUIT]`, `[DOMICILIO]` | Las dos páginas |
  | `[FECHA DE VIGENCIA]` | Las dos páginas, debajo del título |
  | `[NÚMERO DE INSCRIPCIÓN]` | Privacidad, punto 1 ([inscribir la base](roadmap/inscribir-la-base-de-datos.md)) |

- **Para completarlos:** reemplazar los corchetes en `sitio-fuente/paginas/`, sacar `"noIndexar": true` de las dos páginas en `paginas.json`, correr `npm run sitio:armar` y subir todo junto. Recién ahí entran al `sitemap.xml` y llevan `canonical`. La prueba del generador falla si una página indexable todavía tiene algo entre corchetes.
- **Versión:** las dos páginas dicen «Versión 1». La app guarda qué versión aceptó cada persona al crear la cuenta (`VERSION_TERMINOS` en `src/lib/terminos.ts`, [decisión 0027](decisiones/0027-consentimiento-con-version-y-fecha.md)) y una prueba controla que coincida con la de las páginas: si cambia algo importante, se sube en los tres lugares a la vez. Mientras la versión 1 no tenga fecha de vigencia se la puede corregir sin subirla (así se sumó, el 2026-12-10, que se guarda la constancia del consentimiento, y el 2026-12-11, lo de la [decisión 0028](decisiones/0028-datos-de-la-comunidad-en-supabase.md) y el código por mail de la [0029](decisiones/0029-codigo-por-mail-con-la-base-como-guardia.md)).
- **Antes de publicar la app:** la revisión de un abogado ([privacidad](roadmap/politica-de-privacidad-y-consentimiento.md), [términos](roadmap/terminos-y-condiciones.md)). El consentimiento al registrarse ya está en la app ([cuentas-y-login.md](cuentas-y-login.md#consentimiento-a-la-política-y-los-términos)).

## Qué muestra la portada

Una sección por pantalla, en este orden:

| Sección | Qué dice | Qué se ve |
| --- | --- | --- |
| Portada | «La app para motoqueros de Argentina», qué se puede hacer y que sale muy pronto para iPhone y Android. Botones *Descargar la app* (lleva a la sección de descarga) y *Ver las funciones*. | Un teléfono con el muro y la tarjeta de un pedido de viaje que pasa de «Buscando moto» a «Martín te lleva». |
| Funciones (`#funciones`) | Comunidad, Market, Mapa y Chats. | Un pedazo de cada pantalla de la app. |
| Mapa (`#mapa`) | El mapa propio con la ruta en moto, y tres datos: buscar la dirección, ruta para moto y mapa siempre claro. | Un teléfono con la ruta y la hoja con el tiempo y la distancia. |
| Privacidad (`#privacidad`) | Datos privados y uso del mapa. Revisar las excepciones de lugares guardados y avisos en la [política pendiente de actualización](roadmap/politica-de-privacidad-y-consentimiento.md). | Tres tarjetas con lo que ve cada uno. |
| Descarga (`#descargar`) | «Descargá MotoYa en tu teléfono», las insignias de las dos tiendas y los tres pasos para empezar. | Un teléfono con la pantalla de bienvenida. Sobre el verde de la marca, que se abre en círculo al llegar (el movimiento `iris-opens` de la skill; con reducir movimiento o en el teléfono no se anima). |
| Preguntas (`#preguntas`) | Cinco preguntas frecuentes, con respuestas de un renglón, empezando por «¿Qué es MotoYa?». | — |
| Cierre | «Sumate a la comunidad de MotoYa», el botón y el logotipo grande; los enlaces, el año y la línea de marcas registradas. | — |

Los textos van en voseo, como la app. Todo lo que dicen sale de [producto.md](producto.md) y de [mapa-y-ubicacion.md](mapa-y-ubicacion.md); los nombres, publicaciones, artículos y precios de las pantallas son los datos de ejemplo de `src/data/semilla.ts`. No hay cifras, opiniones ni clientes inventados.

## Archivos

| Archivo | Qué es |
| --- | --- |
| `sitio-fuente/` | La fuente de las páginas: `plantilla.html` (encabezado, menú y pie comunes), `paginas.json` (título, descripción, dirección y fecha de cada página) y `paginas/<id>.html` (el contenido). Ver [cómo se arman](#cómo-se-arman-las-páginas). |
| `sitio/index.html`, `sitio/<página>/index.html` y `sitio/404.html` | Las páginas armadas por `npm run sitio:armar`. **No se editan a mano.** No llevan código JavaScript adentro: la política de seguridad del servidor lo prohíbe.|
| `sitio/estilos.css` | Los estilos comunes: las letras, la paleta de la app (`--p-*` y los colores `--mY-*`) y el CSS de las pantallas dibujadas y de las páginas por tema. |
| `sitio/assets/` | Lo que la página usa del kit de la skill `design-taste-frontend`, sin cambios: `system.css` y `system.js` (grilla, botones, navegación), `ui/` (tarjetas), `motion/` (las respuestas al pasar el mouse y al tocar), `layout/` (la portada y la tarjeta que se arma en pasos) y `moments/` (el círculo de la sección de descarga). No se edita a mano: si hace falta otra versión, se vuelve a copiar de la skill. |
| `sitio/fuentes/` | Archivo Regular, SemiBold, Bold, Condensed ExtraBold y SemiExpanded Black, copiados de `assets/fonts/`, con su licencia (`OFL.txt`). |
| `sitio/insignias/` | `app-store.svg` y `google-play.png`, las insignias oficiales (abajo). |
| `sitio/arranque.js` | Lo que corre antes de pintar: marca que hay JavaScript para que la portada espere su entrada y la sección de descarga su círculo (si algo tarda, a los 0,7 s y a los 2,5 s se muestra todo igual). Va en un archivo aparte por la política de seguridad. |
| `sitio/favicon.svg` | El ícono de la app, copia de `assets/marca/icono.svg`. |
| `sitio/robots.txt` y `sitio/sitemap.xml` | Para los buscadores: todo se puede indexar, y el mapa del sitio con todas las páginas indexables, que arma el generador ([buscadores](#buscadores)). |
| `sitio/apple-touch-icon.png` y `sitio/favicon-48.png` | El ícono en PNG para la pantalla de inicio del iPhone y para Google, copias de `assets/images/icon.png` y `favicon.png` (los arma `npm run iconos`). |
| `sitio/share.jpg` | La imagen que muestran las redes al compartir el enlace: una captura de la portada. Si cambia la portada, se vuelve a sacar. |

## Insignias de las tiendas

- **App Store:** SVG oficial de Apple, bajado de `toolbox.marketingtools.apple.com` (negra, `es-es`: «Consíguelo en el App Store»). Apple también tiene la de Latinoamérica (`es-mx`: «Descárgalo en el App Store»).
- **Google Play:** PNG oficial de Google, 646 × 250 px, bajado de `play.google.com/intl/en_us/badges` (`es`: «Disponible en Google Play»). La de Latinoamérica (`es-419`) dice «Descargar en». El SVG oficial está solo en el Partner Marketing Hub de Google, que pide cuenta de socio. Si se consigue, se cambia este archivo y nada más.
- Las dos se muestran a la misma altura visible (48 px). El PNG de Google trae su margen libre alrededor, por eso en el CSS es más alto y lleva margen negativo.
- **No se cambian:** ni colores, ni proporciones, ni el texto. Si Apple o Google publican otra versión, se reemplaza el archivo.
- Al pie va la línea de marcas registradas: «Apple y el logo de Apple son marcas de Apple Inc. App Store es una marca de servicio de Apple Inc. Google Play y el logo de Google Play son marcas de Google LLC.»

### Al publicar en las tiendas

Apple y Google piden que su insignia lleve a la ficha de la app. Mientras la app no está publicada, las insignias van sin enlace y la página dice «Muy pronto». El día que salga:

1. Poner cada `<img class="insignia">` dentro de un `<a>` a su ficha (`https://apps.apple.com/…` y `https://play.google.com/store/apps/details?id=com.motosargentina.app`).
2. Cambiar «Muy pronto» por el texto de disponible en la portada, en la sección de descarga, en el cierre y en la descripción del `<head>`.
3. Hacer que *Descargar la app* lleve directo a la tienda del teléfono, o dejarlo en la sección de descarga.

## Publicada en motosargentina.com

La sirve nginx en la VPS de prueba, por elección del dueño ([decisión 0023](decisiones/0023-landing-publicada-en-la-vps.md)). Los archivos están en `infra/landing/`.

- **Se actualiza sola desde `main`:** cada 10 minutos, `actualizar.sh` (lo corren `motoya-landing-actualizar.service` y `.timer`) mira el último commit de `main` en GitHub. Si cambió, baja solo `sitio/`, comprueba que trae su `index.html` y la publica cambiando el enlace `/var/www/motoya-landing/actual` a `versiones/<commit>`. Guarda las 3 últimas versiones. Si algo falla, sigue la versión de antes y no reintenta ese commit.
- **nginx** (`nginx.conf`, en `/etc/nginx/sites-available/motoya-landing.conf`): HTTP y `www` redirigen a `https://motosargentina.com`; una dirección que no existe muestra `404.html`; sin registro de accesos; HSTS, política de contenido (solo archivos del propio sitio, sin código incrustado), `nosniff`, sin marcos y sin cámara, micrófono ni ubicación. Las letras, el kit y las insignias se guardan un día en el navegador; la página se pide siempre de nuevo.
- **Servicios de la app:** el mismo [nginx](../infra/landing/nginx.conf) deriva `/historias` al [servicio privado](../infra/historias/README.md) y `/direcciones` a [Photon](../infra/photon/README.md). La publicación estática de `sitio/` no actualiza estos procesos ni la configuración del proxy.
- **Certificado:** Let's Encrypt para `motosargentina.com` y `www.motosargentina.com`, pedido con `certbot certonly --webroot -w /var/www/letsencrypt` y la cuenta que usan los otros sitios de la máquina. Se renueva solo y el gancho `reload-nginx.sh` recarga nginx.
- **DNS (Hostinger, hPanel → Dominios → motosargentina.com → DNS / Nameservers):** el registro A de `@` apunta a la IP de la VPS, con TTL 300. `www` es un CNAME a `motosargentina.com`. Los registros del correo (MX, SPF, DKIM y DMARC) son los de Hostinger y no se tocan.

### Instalar o reinstalar

El script y las unidades no se actualizan solos. Si cambian en `main`, desde la raíz del repo en la PC (`<vps>` es la dirección del servidor, que no se anota en el repositorio):

```powershell
scp infra/landing/actualizar.sh root@<vps>:/opt/motoya-landing/actualizar.sh
scp infra/landing/motoya-landing-actualizar.service infra/landing/motoya-landing-actualizar.timer root@<vps>:/etc/systemd/system/
scp infra/landing/nginx.conf root@<vps>:/etc/nginx/sites-available/motoya-landing.conf
ssh root@<vps> "chmod 755 /opt/motoya-landing/actualizar.sh && systemctl daemon-reload && systemctl enable --now motoya-landing-actualizar.timer && nginx -t && systemctl reload nginx"
```

La primera vez, además, el enlace en `sites-enabled` y el certificado: mientras no hay certificado, nginx no arranca con este `nginx.conf`, así que primero va un sitio provisorio solo con el puerto 80 y la carpeta de certbot.

### Ver cómo anda, volver atrás o apagarla

- Qué hizo la última pasada: `journalctl -u motoya-landing-actualizar.service -n 20`.
- Publicarla ya, sin esperar los 10 minutos: `systemctl start motoya-landing-actualizar.service`.
- Volver a una versión anterior: `ln -sfn versiones/<commit> /var/www/motoya-landing/actual` (y apagar el temporizador, si no la vuelve a pisar con `main`).
- Apagarla: `systemctl disable --now motoya-landing-actualizar.timer`, sacar el enlace de `sites-enabled`, recargar nginx y devolver el registro A en Hostinger.

## Buscadores

La página está pensada para que aparezca cuando alguien busca la app o una comunidad de motos en Argentina (2026-12-09).

- **Palabras elegidas:** «app para motoqueros», «motociclistas», «comunidad motoquera», «red social de motos», «comprar y vender motos y repuestos», «grupos para rodar», «ruta en moto» y «viajes o envíos en moto», además de la marca, MotoYa. Las búsquedas genéricas («motos usadas», «envíos en moto») las dominan Mercado Libre, Uber y Cabify; las de comunidad tienen poca competencia argentina, así que los títulos apuntan ahí. Todo lo que dicen es lo que la app hace: nada de precios, ciudades ni cifras que no estén en [producto.md](producto.md).
- **Dónde van:** el `<title>` (56 caracteres) y la descripción (151), el `h1` («La app para motoqueros de Argentina»), los títulos de las secciones y tarjetas, la primera pregunta frecuente y el pie.
- **Para compartir:** Open Graph y Twitter con título, descripción, `es_AR` y `share.jpg` con su tamaño y su texto alternativo.
- **Datos estructurados** (schema.org, en un `<script type="application/ld+json">`, que no se ejecuta y la política de contenido deja pasar): `Organization`, `WebSite`, `MobileApplication` (Android e iOS, red social, Argentina, sin precio porque no está definido) y `FAQPage`. Los tres primeros llevan `alternateName` «Moto Ya», para que Google muestre «MotoYa» como nombre del sitio en vez del dominio y para separar la marca de otros negocios que se llaman igual. La organización también lleva una descripción y `areaServed` Argentina, y la app tiene su `@id` (`#app`), como el sitio y la organización. Faltan, para cuando existan: `sameAs` con los perfiles oficiales en redes, los enlaces a las tiendas y el precio de la app (2026-12-10). Google ya no muestra el `FAQPage` como resultado enriquecido en sitios como este (desde 2023 lo reserva a sitios de gobierno y salud), pero no molesta y se deja. Las preguntas del `FAQPage` tienen que ser **las mismas, palabra por palabra,** que las de la sección `#preguntas`: si se cambia una, se cambian las dos.
- **`robots.txt`** deja indexar todo y nombra el `sitemap.xml`. Cuando cambie el contenido de la página, se actualiza su `lastmod`.
- **`canonical`** a `https://motosargentina.com/`, y `www` y HTTP redirigen ahí, así hay una sola dirección.
- **Google Search Console** (desde el 2026-12-09): la propiedad es de **dominio** (`motosargentina.com`, con todos sus subdominios y con HTTP y HTTPS), a nombre de la cuenta de Google del dueño del repositorio. Se verificó con un registro **TXT `google-site-verification=…` en `@`** en Hostinger: **no hay que borrarlo**, porque sin él se pierde la verificación. El `sitemap.xml` está enviado (Google lo leyó bien, con 1 página) y se pidió la indexación de la portada. El 2026-12-10, la inspección de URLs daba las cuatro páginas como «La URL está en Google». Para sumar a otra persona: Search Console → Configuración → Usuarios y permisos.
- **Bing Webmaster Tools** (desde el 2026-12-09): el sitio se importó desde Search Console, así que no hizo falta verificarlo de nuevo. Es una cuenta de Bing a nombre de la misma cuenta de Google del dueño del repositorio, que le dio a Bing permiso de solo lectura sobre Search Console (`webmasters.readonly`). Bing usa ese permiso para revisar cada tanto que la verificación siga vigente: **si se quita en la cuenta de Google** (Seguridad → Apps de terceros), Bing puede dar el sitio por no verificado. El `sitemap.xml` se mandó a mano, porque la importación no lo trajo, y las cuatro direcciones se mandaron con su envío de URLs. El índice de Bing también lo usan DuckDuckGo, Yahoo, Ecosia y Copilot.
- **Falta IndexNow:** un aviso automático a Bing y otros buscadores cada vez que cambia una página. Necesita un archivo con una clave en el sitio y que el servidor avise al publicar ([roadmap](roadmap/landing-publicada.md)).

## Cómo se arman las páginas

Las páginas salen de un generador chico ([decisión 0024](decisiones/0024-landing-armada-con-un-generador.md)):

```powershell
npm run sitio:armar
```

`scripts/armar-sitio.ts` junta `sitio-fuente/plantilla.html` con el contenido de cada página. Le pone a cada una su título, su descripción, el `canonical`, las etiquetas para redes y la marca del menú, y le arma los datos estructurados:
- en la portada, la organización, el sitio y la app;
- en las páginas por tema, `WebPage` y la ruta de migas;
- en todas, las preguntas frecuentes, que lee de la propia página.

También escribe `sitio/sitemap.xml`. Lo armado se sube al repositorio: el servidor copia `sitio/` sin armar nada.

- **Para cambiar una página:** se edita su archivo de `sitio-fuente/paginas/` (o `paginas.json`, o la plantilla), se corre `npm run sitio:armar` y se sube todo junto. Si cambió el contenido, se actualiza su `actualizada` en `paginas.json`, que va al `sitemap.xml`.
- **Para sumar una página:** una entrada en `paginas.json` y su archivo en `paginas/`, y un enlace desde el menú, el pie o la portada.
- **La prueba `scripts/__tests__/armar-sitio.test.ts`** falla si `sitio/` no está al día con la fuente. También revisa:
  - que títulos y descripciones sean únicos y del largo justo;
  - el `sitemap.xml` y los `canonical`;
  - que las preguntas de los datos estructurados sean las visibles;
  - que no haya código incrustado;
  - que cada enlace interno lleve a algo que existe;
  - que una página con datos entre corchetes (`[CUIT]`) no se indexe;
  - que existan `/privacidad/` y `/terminos/` y que el pie de todas las páginas lleve a ellas.
- **Las direcciones del sitio son absolutas** (`/assets/…`, `/estilos.css`), para que sirvan desde cualquier carpeta.
- **Cada página nueva se revisa también con los chequeos de la skill de diseño** (abajo), desde `sitio/`: `check.mjs --url <página>/index.html --root .` y `copy-lint.mjs`.

## Verla mientras se trabaja

```powershell
npm run sitio
```

Sirve `sitio/` en `http://127.0.0.1:8090` (`scripts/servir-sitio.ts`), solo en la propia PC y solo con archivos de adentro de `sitio/`. En el navegador de la app de escritorio está la configuración `landing` de `.claude/launch.json`. Abrir `index.html` con doble clic no alcanza: el navegador no carga los módulos de JavaScript desde `file://`.

## Chequeos de la skill

La skill `design-taste-frontend` revisa la página en Chrome a 1440, 1024, 820, 768, 390 y 320 px de ancho: que cada sección ocupe una o dos pantallas, los bordes, los textos, el contraste, el teclado y el peso. Sus resultados quedan en `sitio/.taste-skill/` y sus capturas en `sitio/shots/`; las dos carpetas están en `.gitignore`. La revisión del 2026-12-09 terminó con estas observaciones:

- **Aceptadas a propósito** (en `sitio/.taste-skill/waivers.json`, que no se sube):
  - la sección de preguntas no tiene imagen: la skill misma lo permite para las preguntas frecuentes;
  - el detector de títulos no reconoce los sustantivos en español.
- **Abiertas, menores:**
  - mientras se pasa de las preguntas al cierre, durante 4 de 127 posiciones de la página, se ven a la vez el título de las preguntas y el logotipo grande del cierre (3,1 %, el límite es 3 %);
  - a 320 px de ancho, el teléfono del mapa queda un poco más alto que su sección y roza el título de la de privacidad.

## Pendiente

- Publicar solo las funciones disponibles. El [plan de páginas](plan-paginas-por-tema.md) mantiene el historial interno.

- Lo que falta de la publicación: completar los datos de las [páginas legales](#páginas-legales) y la licencia del kit ([roadmap](roadmap/landing-publicada.md)).
- Confirmar la licencia del kit de la skill antes de publicar ([decisión 0022](decisiones/0022-landing-estatica-en-sitio.md)).
- Sumar IndexNow ([buscadores](#buscadores)).
- Achicar las fuentes (también ayuda en los buscadores, que miden la velocidad): hoy van en TTF (unos 600 KB las cinco). En WOFF2 y solo con los caracteres del español pesarían bastante menos.
