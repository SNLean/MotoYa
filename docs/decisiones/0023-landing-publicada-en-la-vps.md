---
area: Sitio
clase: Decisión
tipo: decision
estado: Aceptada
fecha: 2026-12-09
---
# 0023 — La landing se publica en motosargentina.com desde la VPS de prueba

## Contexto

La landing de `sitio/` ([decisión 0022](0022-landing-estatica-en-sitio.md)) estaba lista pero sin publicar, y `motosargentina.com` mostraba la página de «dominio estacionado» de Hostinger. El dueño pidió publicarla en el dominio. Había tres lugares posibles:

- **GitHub Pages:** gratis, con HTTPS y separada de todo lo demás;
- **el hosting web de Hostinger:** hacía falta contratar un plan;
- **la VPS de prueba:** ya tiene nginx y certbot.

El 2026-12-09 el dueño eligió la VPS, sabiendo que es una máquina de prueba compartida con proyectos de terceros y que está en Brasil.

## Decisión

- **Se sirve desde la VPS de prueba**, con nginx, en `https://motosargentina.com`. `www` y HTTP redirigen ahí.
- **Se actualiza sola desde `main`:** cada 10 minutos, `infra/landing/actualizar.sh` (con su temporizador de systemd) baja de GitHub solo la carpeta `sitio/` del último commit y la publica cambiando un enlace de una sola vez. No se arma nada: la landing es HTML, CSS y JavaScript tal cual.
- **Sin registro de accesos:** nginx no guarda las visitas (`access_log off`), así que no quedan direcciones IP en un servidor en Brasil (Ley 25.326, control 5.34). Los errores sí se registran.
- **Cabeceras de seguridad:** HSTS, una política de contenido que solo deja cargar archivos del propio sitio y prohíbe el código incrustado, `nosniff`, sin marcos (`frame-ancestors 'none'` y `X-Frame-Options`) y sin acceso a cámara, micrófono ni ubicación.
- **Certificado de Let's Encrypt** para `motosargentina.com` y `www.motosargentina.com`, con la misma cuenta de certbot que los otros sitios de la máquina. Se renueva solo y recarga nginx.
- **DNS en Hostinger:** el registro A de `@` pasó de `2.57.91.91` (el estacionamiento de Hostinger) a la IP de la VPS, con TTL 300. Lo cambió Claude en hPanel, con la sesión del dueño. `www` ya era un CNAME a `motosargentina.com`, y los registros del correo (MX, SPF, DKIM, DMARC) no se tocaron.

## Consecuencias

- **Producción en una máquina de prueba** (controles 8.31 y 8.22): la página pública comparte la VPS con la web de prueba, el Valhalla de prueba y proyectos de terceros. Un problema en cualquiera de ellos puede tirar la landing, y quien tenga `root` ahí puede cambiarla. Se aceptó porque la landing no guarda ni recibe datos de nadie. Queda anotado en el [servidor de prueba compartido](../roadmap/servidor-de-rutas-de-prueba.md) y en [Landing publicada](../roadmap/landing-publicada.md).
- **Quien puede mezclar en `main` puede cambiar la página pública** en 10 minutos. Se aceptó porque `main` pide PR y CI, igual que en la web de prueba ([decisión 0021](0021-app-web-de-prueba-en-la-vps.md)).
- **Si falla una publicación,** queda en el registro del sistema y sigue la versión anterior, pero nadie recibe un aviso (control 8.16).
- **Cuando haya un servidor propio de producción** (por ejemplo, el de la Unión Europea del [servidor de rutas](../motoya-maps.md#servidor-de-rutas-propio)), la landing se muda ahí. Alcanza con instalar los mismos archivos de `infra/landing/` y cambiar el registro A.
