---
area: Sitio
clase: Decisión
tipo: decision
estado: Aceptada
fecha: 2026-12-09
---
# 0024 — Las páginas de la landing se arman con un generador chico, y lo armado se sube

## Contexto

La landing pasó de una sola página a varias, una por tema ([plan](../plan-paginas-por-tema.md)). Todas comparten el encabezado, el menú, el pie, los estilos y las etiquetas para buscadores y redes. Escrito a mano en cada página, un cambio en el menú o en el pie había que repetirlo en todas, y era fácil que una quedara distinta. Además, los datos estructurados de las preguntas frecuentes tienen que coincidir palabra por palabra con las que se ven.

El servidor ([decisión 0023](0023-landing-publicada-en-la-vps.md)) copia `sitio/` tal cual desde `main`, sin armar nada, y conviene que siga así: no instala Node ni corre código del repositorio para publicar.

## Decisión

- **`sitio-fuente/`** guarda la fuente:
  - `plantilla.html`: el documento común con el encabezado, el menú y el pie;
  - `paginas.json`: título, descripción, dirección y fecha de cada página;
  - `paginas/<id>.html`: el contenido de cada una.
- **`scripts/armar-sitio.ts`** (`npm run sitio:armar`) junta todo y escribe las páginas en `sitio/`. También le pone a cada una:
  - su `canonical` y sus etiquetas para redes;
  - sus datos estructurados (las preguntas frecuentes las lee de la propia página, y las páginas por tema llevan su ruta de migas);
  - la marca de la palabra del menú en la que estás.

  También escribe `sitio/sitemap.xml`. No usa dependencias: solo Node.
- **Lo armado se sube al repositorio.** El servidor sigue copiando `sitio/` sin armar nada.
- **Una prueba** (`scripts/__tests__/armar-sitio.test.ts`) falla si lo subido no está al día con la fuente. También comprueba:
  - títulos y descripciones únicos y de largo justo;
  - el `sitemap.xml` y los `canonical`;
  - que las preguntas de los datos estructurados sean las que se ven;
  - que no haya código incrustado (la política de contenido del servidor lo bloquea);
  - que cada enlace interno lleve a algo que existe.
- **Los estilos comunes** pasaron del `<style>` de la portada a `sitio/estilos.css`, y todas las direcciones del sitio son absolutas (`/assets/…`), para que sirvan desde cualquier carpeta.

## Consecuencias

- Las páginas de `sitio/` no se editan a mano: se cambia `sitio-fuente/` y se corre `npm run sitio:armar`. Si alguien edita `sitio/` directo, la prueba falla en el CI.
- Una página nueva es una entrada en `paginas.json` y su archivo en `paginas/`. El `sitemap.xml` y los datos estructurados salen solos.
- Lo que la skill de diseño pide para cada página (una sección por pantalla, bordes, textos) se sigue revisando con sus chequeos; el generador no lo comprueba.
