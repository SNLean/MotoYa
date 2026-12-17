---
area: Sitio
clase: Decisión
tipo: decision
estado: Aceptada
fecha: 2026-12-09
---
# 0022 — Landing promocional estática en `sitio/`, con las insignias oficiales de las tiendas

## Contexto

El dueño pidió una página web promocional para la app, con los dos botones típicos para bajarla de App Store y Google Play. La app ya tiene una versión web (Expo), pero es la app entera: pide cuenta, pesa varios megas de JavaScript y no sirve para que un buscador o una persona que llega de un enlace entienda en segundos qué es MotoYa.

Para armarla se usó la skill de diseño `design-taste-frontend`, que trae un kit de CSS y JavaScript sin dependencias y unos chequeos que corren la página en Chrome. Apple y Google tienen reglas para sus insignias: hay que usar el dibujo oficial sin cambiarlo, y cada una tiene que llevar a la ficha de la app en su tienda.

## Decisión

- **La landing es un sitio estático aparte, en `sitio/`**: un `index.html` escrito a mano, sin compilar, con la identidad visual de la app ([identidad-visual.md](../identidad-visual.md)): sus colores, la letra Archivo y las pantallas de la app dibujadas en HTML con los datos de ejemplo de `src/data/semilla.ts`. No reemplaza a la versión web de la app.
- **Sin pedidos a terceros:** la letra se sirve desde el propio sitio (`sitio/fuentes/`, copia de `assets/fonts/`), no desde Google Fonts, y la página no carga mapas, analíticas ni nada de afuera. La visita no le pasa datos a nadie más (Ley 25.326, control 5.34).
- **Las insignias son las oficiales y no se tocan:** la de App Store en SVG, del sitio de marketing de Apple (`toolbox.marketingtools.apple.com`, versión `es-es`, «Consíguelo en el App Store»), y la de Google Play en PNG de 646 × 250 px, de su página pública de insignias (`play.google.com/intl/en_us/badges`, versión `es`, «Disponible en Google Play»). Google tiene el SVG solo en su Partner Marketing Hub, que pide cuenta de socio. Al pie va la línea de marcas registradas de Apple y de Google.
- **Hasta que la app esté publicada, las insignias no llevan enlace** y la página dice «Muy pronto». El día que se publique, cada una va dentro de un enlace a su ficha ([landing.md](../landing.md#al-publicar-en-las-tiendas)).
- **Del kit de la skill viaja solo lo que usa la página** (unos 395 KB en `sitio/assets/`), sin cambios. ESLint no lo revisa, porque no es código del proyecto.

## Consecuencias

- La landing no comparte código con la app: si cambian los colores, la letra o una pantalla de la app, hay que actualizarla a mano.
- Todavía no está publicada. Falta decidir dónde se sirve (el dominio `motosargentina.com` está libre para eso, [decisión 0013](0013-dominio-motosargentina-com.md)) y escribir la política de privacidad, que tiene que estar enlazada desde ahí ([roadmap](../roadmap/landing-publicada.md)).
- El kit de la skill no trae una licencia escrita. Antes de publicar hay que confirmar con su autor que se puede usar y redistribuir en un repositorio público (control 5.32, derechos de propiedad intelectual).
- Las insignias tienen que quedar al día: si Apple o Google cambian su dibujo, se reemplaza el archivo, nunca se redibuja.
