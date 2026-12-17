---
area: Privacidad
clase: Decisión
tipo: decision
estado: Aceptada
fecha: 2026-12-10
---
# 0026 — Política de privacidad y términos en la landing, sin indexar hasta completar los datos

## Contexto

La Ley 25.326 (arts. 5, 6 y 12) pide informar a cada persona qué se hace con sus datos antes de pedírselos, y Apple y Google piden una dirección pública con la política de privacidad y con las condiciones de uso. El pie de la landing tenía un enlace «Privacidad» que llevaba a una sección de la portada, que no es una política. No había términos y condiciones.

El texto legal necesita datos que todavía no están: quién es el responsable, su CUIT y su domicilio, el número de inscripción en el Registro Nacional de Bases de Datos y la fecha desde la que vale. El dueño pidió armar todo con esos datos marcados como `[NOMBRE]` y completarlos después.

## Decisión

- **Las dos páginas son parte de la landing** (`/privacidad/` y `/terminos/`), armadas con el mismo generador ([decisión 0024](0024-landing-armada-con-un-generador.md)), en la misma dirección que van a enlazar las tiendas y la app.
- **Los datos que faltan van entre corchetes en mayúsculas** (`[CUIT]`). El kit de diseño ya los marca con un recuadro rojo en la página, así que no pasan desapercibidos.
- **Mientras tengan datos sin completar, no se indexan** (`"noIndexar": true` en `paginas.json`: `noindex`, sin `canonical` y fuera del `sitemap.xml`). Una prueba falla si una página indexable tiene algo entre corchetes.
- **Un solo contacto,** `privacidad@motosargentina.com`, para los derechos sobre los datos, las denuncias y los reclamos.
- **Texto claro primero:** cada página empieza con un resumen de cuatro renglones y sigue en voseo, como el resto de la app. La leyenda de la AAIP va tal como la pide la autoridad.

## Consecuencias

- Al mergear, las dos páginas quedan públicas en motosargentina.com con los datos marcados. Se completan antes de publicar la app o de cargar datos reales.
- Cada versión lleva número y fecha. Cuando la app sume datos o proveedores, el texto se actualiza en el mismo cambio.
- Falta el consentimiento en la app (casilla al registrarse, con versión y fecha guardadas en `perfiles`) y la revisión de un abogado: [política de privacidad](../roadmap/politica-de-privacidad-y-consentimiento.md) y [términos y condiciones](../roadmap/terminos-y-condiciones.md).
