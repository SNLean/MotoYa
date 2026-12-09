# Landing promocional

La página web que presenta MotoYa y lleva a bajarla de las tiendas. Es un sitio estático aparte de la app, en `sitio/` ([decisión 0022](decisiones/0022-landing-estatica-en-sitio.md)). Está publicada en **https://motosargentina.com** desde el 2026-12-09 ([cómo](#publicada-en-motosargentinacom)).

## Qué muestra

Una sección por pantalla, en este orden:

| Sección | Qué dice | Qué se ve |
| --- | --- | --- |
| Portada | «La app para motoqueros de Argentina», qué se puede hacer y que sale muy pronto para iPhone y Android. Botones *Descargar la app* (lleva a la sección de descarga) y *Ver las funciones*. | Un teléfono con el muro y la tarjeta de un pedido de viaje que pasa de «Buscando moto» a «Martín te lleva». |
| Funciones (`#funciones`) | Muro, Market, Viajes y Chats, una tarjeta cada uno. | Un pedazo de cada pantalla de la app. |
| Mapa (`#mapa`) | El mapa propio con la ruta en moto, y tres datos: buscar la dirección, ruta para moto y mapa siempre claro. | Un teléfono con la ruta y la hoja con el tiempo y la distancia. |
| Privacidad (`#privacidad`) | Que el DNI, el teléfono, el mail y la patente no se muestran, y que la ubicación no se guarda. | Tres tarjetas con lo que ve cada uno. |
| Descarga (`#descargar`) | «Descargá MotoYa en tu teléfono», las insignias de las dos tiendas y los tres pasos para empezar. | Un teléfono con la pantalla de bienvenida. Sobre el verde de la marca, que se abre en círculo al llegar (el movimiento `iris-opens` de la skill; con reducir movimiento o en el teléfono no se anima). |
| Preguntas (`#preguntas`) | Cinco preguntas frecuentes, con respuestas de un renglón, empezando por «¿Qué es MotoYa?». | — |
| Cierre | «Sumate a la comunidad de MotoYa», el botón y el logotipo grande; los enlaces, el año y la línea de marcas registradas. | — |

Los textos van en voseo, como la app. Todo lo que dicen sale de [producto.md](producto.md) y de [mapa-y-ubicacion.md](mapa-y-ubicacion.md); los nombres, publicaciones, artículos y precios de las pantallas son los datos de ejemplo de `src/data/semilla.ts`. No hay cifras, opiniones ni clientes inventados.

## Archivos

| Archivo | Qué es |
| --- | --- |
| `sitio/index.html` | La página. No lleva código JavaScript adentro: la política de seguridad del servidor lo prohíbe. Arriba lleva la paleta de la app (`--p-*` y los colores `--mY-*`) y el CSS de las pantallas dibujadas; el resto viene del kit. |
| `sitio/assets/` | Lo que la página usa del kit de la skill `design-taste-frontend`, sin cambios: `system.css` y `system.js` (grilla, botones, navegación), `ui/` (tarjetas), `motion/` (las respuestas al pasar el mouse y al tocar), `layout/` (la portada y la tarjeta que se arma en pasos) y `moments/` (el círculo de la sección de descarga). No se edita a mano: si hace falta otra versión, se vuelve a copiar de la skill. |
| `sitio/fuentes/` | Archivo Regular, SemiBold, Bold, Condensed ExtraBold y SemiExpanded Black, copiados de `assets/fonts/`, con su licencia (`OFL.txt`). |
| `sitio/insignias/` | `app-store.svg` y `google-play.png`, las insignias oficiales (abajo). |
| `sitio/arranque.js` | Lo que corre antes de pintar: marca que hay JavaScript para que la portada espere su entrada y la sección de descarga su círculo (si algo tarda, a los 0,7 s y a los 2,5 s se muestra todo igual). Va en un archivo aparte por la política de seguridad. |
| `sitio/favicon.svg` | El ícono de la app, copia de `assets/marca/icono.svg`. |
| `sitio/robots.txt` y `sitio/sitemap.xml` | Para los buscadores: todo se puede indexar, y el mapa del sitio con su única dirección ([buscadores](#buscadores)). |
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
- **nginx** (`nginx.conf`, en `/etc/nginx/sites-available/motoya-landing.conf`): HTTP y `www` redirigen a `https://motosargentina.com`; sin registro de accesos; HSTS, política de contenido (solo archivos del propio sitio, sin código incrustado), `nosniff`, sin marcos y sin cámara, micrófono ni ubicación. Las letras, el kit y las insignias se guardan un día en el navegador; la página se pide siempre de nuevo.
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
- **Datos estructurados** (schema.org, en un `<script type="application/ld+json">`, que no se ejecuta y la política de contenido deja pasar): `Organization`, `WebSite`, `MobileApplication` (Android e iOS, red social, Argentina, sin precio porque no está definido) y `FAQPage`. Las preguntas del `FAQPage` tienen que ser **las mismas, palabra por palabra,** que las de la sección `#preguntas`: si se cambia una, se cambian las dos.
- **`robots.txt`** deja indexar todo y nombra el `sitemap.xml`. Cuando cambie el contenido de la página, se actualiza su `lastmod`.
- **`canonical`** a `https://motosargentina.com/`, y `www` y HTTP redirigen ahí, así hay una sola dirección.
- **Google Search Console** (desde el 2026-12-09): la propiedad es de **dominio** (`motosargentina.com`, con todos sus subdominios y con HTTP y HTTPS), a nombre de la cuenta de Google del dueño del repositorio. Se verificó con un registro **TXT `google-site-verification=…` en `@`** en Hostinger: **no hay que borrarlo**, porque sin él se pierde la verificación. El `sitemap.xml` está enviado (Google lo leyó bien, con 1 página) y se pidió la indexación de la portada. Para sumar a otra persona: Search Console → Configuración → Usuarios y permisos.
- **Falta** Bing Webmaster Tools ([roadmap](roadmap/landing-publicada.md)). Bing puede importar la propiedad desde Search Console.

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

- Lo que falta de la publicación: la política de privacidad enlazada y la licencia del kit ([roadmap](roadmap/landing-publicada.md)).
- Confirmar la licencia del kit de la skill antes de publicar ([decisión 0022](decisiones/0022-landing-estatica-en-sitio.md)).
- Darla de alta en Bing Webmaster Tools ([buscadores](#buscadores)).
- Achicar las fuentes (también ayuda en los buscadores, que miden la velocidad): hoy van en TTF (unos 600 KB las cinco). En WOFF2 y solo con los caracteres del español pesarían bastante menos.
