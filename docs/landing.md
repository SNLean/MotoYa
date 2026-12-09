# Landing promocional

La página web que presenta MotoYa y lleva a bajarla de las tiendas. Es un sitio estático aparte de la app, en `sitio/` ([decisión 0022](decisiones/0022-landing-estatica-en-sitio.md)). Todavía no está publicada.

## Qué muestra

Una sección por pantalla, en este orden:

| Sección | Qué dice | Qué se ve |
| --- | --- | --- |
| Portada | «La app de la comunidad motoquera argentina», qué se puede hacer y que sale muy pronto para iPhone y Android. Botones *Descargar la app* (lleva a la sección de descarga) y *Ver las funciones*. | Un teléfono con el muro y la tarjeta de un pedido de viaje que pasa de «Buscando moto» a «Martín te lleva». |
| Funciones (`#funciones`) | Muro, Market, Viajes y Chats, una tarjeta cada uno. | Un pedazo de cada pantalla de la app. |
| Mapa (`#mapa`) | El mapa propio con la ruta en moto, y tres datos: buscar la dirección, ruta para moto y mapa siempre claro. | Un teléfono con la ruta y la hoja con el tiempo y la distancia. |
| Privacidad (`#privacidad`) | Que el DNI, el teléfono, el mail y la patente no se muestran, y que la ubicación no se guarda. | Tres tarjetas con lo que ve cada uno. |
| Descarga (`#descargar`) | «Descargá MotoYa en tu teléfono», las insignias de las dos tiendas y los tres pasos para empezar. | Un teléfono con la pantalla de bienvenida. Sobre el verde de la marca, que se abre en círculo al llegar (el movimiento `iris-opens` de la skill; con reducir movimiento o en el teléfono no se anima). |
| Preguntas (`#preguntas`) | Cinco preguntas frecuentes, con respuestas de un renglón. | — |
| Cierre | «Sumate a la comunidad de MotoYa», el botón y el logotipo grande; los enlaces, el año y la línea de marcas registradas. | — |

Los textos van en voseo, como la app. Todo lo que dicen sale de [producto.md](producto.md) y de [mapa-y-ubicacion.md](mapa-y-ubicacion.md); los nombres, publicaciones, artículos y precios de las pantallas son los datos de ejemplo de `src/data/semilla.ts`. No hay cifras, opiniones ni clientes inventados.

## Archivos

| Archivo | Qué es |
| --- | --- |
| `sitio/index.html` | La página. Arriba lleva la paleta de la app (`--p-*` y los colores `--mY-*`) y el CSS de las pantallas dibujadas; el resto viene del kit. |
| `sitio/assets/` | Lo que la página usa del kit de la skill `design-taste-frontend`, sin cambios: `system.css` y `system.js` (grilla, botones, navegación), `ui/` (tarjetas), `motion/` (las respuestas al pasar el mouse y al tocar), `layout/` (la portada y la tarjeta que se arma en pasos) y `moments/` (el círculo de la sección de descarga). No se edita a mano: si hace falta otra versión, se vuelve a copiar de la skill. |
| `sitio/fuentes/` | Archivo Regular, SemiBold, Bold, Condensed ExtraBold y SemiExpanded Black, copiados de `assets/fonts/`, con su licencia (`OFL.txt`). |
| `sitio/insignias/` | `app-store.svg` y `google-play.png`, las insignias oficiales (abajo). |
| `sitio/favicon.svg` | El ícono de la app, copia de `assets/marca/icono.svg`. |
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

- Publicarla: dónde se sirve, el dominio y la política de privacidad enlazada ([roadmap](roadmap/landing-publicada.md)).
- Confirmar la licencia del kit de la skill antes de publicar ([decisión 0022](decisiones/0022-landing-estatica-en-sitio.md)).
- Achicar las fuentes: hoy van en TTF (unos 600 KB las cinco). En WOFF2 y solo con los caracteres del español pesarían bastante menos.
