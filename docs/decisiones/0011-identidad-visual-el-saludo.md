---
area: Producto
clase: Decisión
tipo: decision
estado: Aceptada
fecha: 2026-12-06
---
# 0011 — Identidad visual «El saludo»: Archivo, verde taller y lima

## Contexto

MotoYa no tenía identidad propia. Usaba el ícono de ejemplo de Expo, un naranja (`#C2410C`) que comparte con Rappi, DiDi, Strava y las apps de motos de paseo, y la letra del sistema. Nada decía que es una comunidad argentina de motoqueros.

Se buscaba que quien la abra sienta que **es de acá, entre pares**. Había tres riesgos:

- Parecerse a PedidosYa, por el «Ya» del nombre.
- Caer en la estética de carreras o de aventura, que deja afuera a quien usa la moto para trabajar o todavía no tiene.
- Terminar con el aspecto genérico de una app hecha con plantillas.

Se investigó el rubro, se pidió una segunda opinión y se compararon dos íconos en una vista previa.

## Decisión

Se adopta la identidad **«El saludo»**, descrita en [identidad-visual.md](../identidad-visual.md):

- **Ícono:** la Y de MotoYa dada vuelta, que dibuja el saludo motoquero de dos dedos hacia abajo. Va en lima `#C6EC3F` sobre verde taller `#0F6B45`, y no se dibujan motos.
- **Logotipo:** «motoya» en minúscula, todo junto, en Archivo semiexpandida y de un solo color. Es texto, no una imagen.
- **Color:** papel de boleta y tinta en modo claro, asfalto y tiza en el oscuro. El verde taller es para hacer y el lima chaleco para mirar. El rojo queda solo para los errores.
- **Letra:** Archivo, de Omnibus-Type (Buenos Aires), en cinco cortes fijos: Regular, SemiBold y Bold para leer, Condensed ExtraBold para títulos y precios, y SemiExpanded Black para la marca.
- **Movimiento:** corto (150 a 250 ms), con vibración en «me gusta» y al aceptar un pedido, y respetando «reducir movimiento».
- **Tono:** voseo de barrio, con verbos claros («Subilo», «Te llevo»).

Se entrega todo junto en un solo cambio, no por etapas, para que la app nunca quede mitad vieja y mitad nueva.

## Consecuencias

- **Las fuentes viajan en el proyecto.** Están en `assets/fonts/` como archivos TTF fijos, uno por corte, bajados de la descarga oficial de Google Fonts, junto con su licencia (`OFL.txt`, SIL Open Font License 1.1, que permite incluirlas en una app y distribuirla).
  - No se usa `@expo-google-fonts/archivo` porque trae solo el ancho normal.
  - No se usa la fuente variable porque React Native no elige el ancho ni el peso de un archivo variable en todas las plataformas.
  - Cada corte es una familia aparte (`fontFamily`), porque en Android `fontWeight` no elige el archivo.
- **Las fuentes no traban la app.** La pantalla de carga espera a que carguen, pero si fallan la app sigue con la letra del sistema.
- **El ícono se genera de un solo dibujo.** La Y está definida en `scripts/generar-iconos.ts`. `npm run iconos` escribe a partir de ahí:
  - los PNG de `assets/images/`;
  - el ícono de iOS (`assets/expo.icon`);
  - el SVG de `assets/marca/`.

  Los PNG se dibujan con `@resvg/resvg-js`, una dependencia solo de desarrollo con licencia MPL-2.0. Nunca se edita un PNG a mano.
- **El ícono de iOS no se probó en un iPhone.** El `icon.json` de Icon Composer se escribió a mano con el formato que usa esa herramienta, y la app todavía no se compiló para iOS. Hay que revisarlo en el primer *development build*.
- **Hay una dependencia nueva:** `expo-haptics`, para la vibración. Es un módulo oficial de Expo, viene en Expo Go y no pide permisos.
- **El tema tiene claves nuevas** (`accent`, `onAccent`, `borderStrong`) y los colores viejos cambian de valor. Toda pantalla nueva sigue las reglas de [identidad-visual.md](../identidad-visual.md).
- **Mejora la accesibilidad.** Los campos de texto pasan a tener un borde de 3:1 o más (WCAG 1.4.11; antes era de 1,25:1) y todos los textos llegan a 4,5:1.
- **ISO/IEC 27001 y 27701.**
  - Las dependencias nuevas y las fuentes quedan registradas, con su origen y su licencia (control 8.30 y proveedores, 5.19–5.23).
  - Este cambio no junta ni muestra datos personales nuevos.
- **Si en algún momento se cambia la marca,** alcanza con editar el script y el tema; los PNG se vuelven a generar.
