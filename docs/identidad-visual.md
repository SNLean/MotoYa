---
area: Producto
clase: Guía
---
# Identidad visual

**[Publicidad del banco](../src/components/anuncio-del-banco.tsx):** logo circular, marca y «Publicidad» arriba, menú de dos líneas a la derecha. Foto 4:5 a todo el ancho. Cuando hay enlace, franja turquesa «Ver más» con icono externo. Debajo, acciones y descripción con la marca en negrita.

**Publicaciones con foto:** primero avatar, autor y menú en una fila independiente. La imagen ocupa todo el ancho, con un alto máximo de 4:5 en vertical y del 56 % de la ventana para dejar lugar a las acciones. Debajo, descripción desplegable y fecha. La [galería](../src/components/galeria-de-fotos.tsx) mantiene el alto de la portada al deslizar. Un toque amplía la foto y dos dan Me gusta.

Cómo se ve, se mueve y habla MotoYa. Es la referencia para cualquier pantalla o pieza nueva: los colores, la letra, el ícono, las piezas, el movimiento y el tono salen de acá. Por qué se eligió así está en la [decisión 0011](decisiones/0011-identidad-visual-el-saludo.md).

## La idea: el saludo

Cuando dos motoqueros se cruzan en la ruta, bajan la mano con dos dedos abiertos. Quiere decir «cuidate, sos de los míos». No importa qué moto tengas, ni si tenés.

Eso es lo que MotoYa tiene que dejar en quien la abre por primera vez: **es de acá, entre pares**. Una comunidad argentina, cercana, de igual a igual. No una app corporativa ni una de carreras.

De ahí salen las reglas de toda la identidad:

- **La gente antes que la máquina.** La marca no dibuja motos, ni ruedas, ni llamas, ni cromados. Así entra también quien todavía no tiene moto.
- **De la calle, no del catálogo.** Los colores y la letra vienen del barrio: el papel de las boletas, el asfalto, el verde de las paredes de los talleres, el lima del chaleco reflectivo y los carteles pintados a mano.
- **Directa y rápida.** Nada te hace esperar, ni en el movimiento ni en los textos.

Lo que **no** queremos:

- Parecernos a PedidosYa: nada de rojo de marca, nada de letra cursiva de «velocidad» y el «Ya» nunca separado ni resaltado.
- La estética de carreras o de aventura con moto grande (fondos negros con fotos de montaña, mayúsculas agresivas), que deja afuera a la mitad de la comunidad.
- Lo que delata una app genérica: degradés, efectos de vidrio, sombras grandes y difusas, todo centrado, puntas muy redondeadas en todas partes.

## Ícono y logotipo

### Ícono: la Y dada vuelta

La Y de MotoYa, girada, dibuja la mano que saluda: el palo de arriba es el brazo y las dos ramas son los dos dedos que apuntan hacia abajo.

- **Forma:** tres trazos con las puntas y las uniones redondeadas. En una grilla de 100 × 100, el trazo va de (50, 18) a (50, 47), y de ahí salen dos ramas a (33, 79) y a (67, 79). El grosor es de 15 y todo el dibujo está girado 25° en el sentido de las agujas del reloj alrededor del centro, así los dedos apuntan abajo a la izquierda, como el saludo hecho con la mano izquierda.
- **Colores:** el trazo es lima `#C6EC3F` y el fondo es verde taller `#0F6B45`. El ícono no cambia en modo oscuro.
- **Sombra:** el trazo lleva una sombra plana del mismo dibujo, negra al 20 % y corrida (1,5; 2,5). En los tamaños chicos (favicon, ícono monocromo de Android) va sin sombra.
- **Archivos:** el dibujo se define en `scripts/generar-iconos.ts`. `npm run iconos` genera a partir de ahí todos los PNG, el ícono de iOS y el dibujo en SVG de `assets/marca/` (`icono.svg` y `simbolo.svg`, para usar fuera de la app). Ver [desarrollo.md](desarrollo.md#íconos-y-fuentes). Nunca se edita un PNG a mano.

| Dónde | Cómo va |
| --- | --- |
| Ícono general (`icon.png`: Android viejo, web y Expo Go) | Cuadrado verde lleno hasta el borde, sin puntas redondeadas: el sistema le pone la forma. |
| iOS | Ícono de Icon Composer (`assets/expo.icon`): relleno verde y la Y como única capa, en SVG. |
| Android, ícono adaptable | Fondo verde (`backgroundColor` en `app.json`) y la Y en lima, achicada a 72/108 para quedar dentro de la zona segura. Versión monocroma en blanco y sin sombra. |
| Pantalla de carga | Fondo verde y la Y en lima en el centro, igual en claro y en oscuro. |
| Favicon de la web | El ícono a 48 px, con las puntas redondeadas y sin sombra. |
| Dentro de la app (bienvenida) | `icon.png` a 88 px, con las puntas redondeadas (20 px). |

### Logotipo

- Dice **motoya**, en minúscula, todo junto y de un solo color.
- Va en Archivo Black (900) semiexpandida, con el espaciado entre letras apretado (−4 % del tamaño).
- Se escribe con la letra de la app, no es una imagen. Va en el encabezado del muro y en la bienvenida.
- Va en tinta sobre papel, en tiza sobre asfalto o en blanco sobre verde. Nunca en lima sobre un fondo claro, y nunca con el «Ya» de otro color, en otra letra o separado.
- En los textos corridos el nombre se sigue escribiendo **MotoYa**.

## Color

Los colores viven en `src/constants/theme.ts` y se leen con `useTheme()`. Cada uno tiene una tarea; ninguno se usa por gusto en otro lugar.

| Clave en el tema | Nombre | Claro | Oscuro | Para qué |
| --- | --- | --- | --- | --- |
| `background` | Papel de boleta / Asfalto | `#F2EEE3` | `#141714` | Fondo de las pantallas. |
| `card` | Tarjeta | `#FBF8F0` | `#1E231F` | Tarjetas, campos, barra de pestañas y encabezados. |
| `backgroundElement` | Papel gastado | `#E8E2D2` | `#252B26` | Fondo de campos de texto sueltos, control segmentado y etiquetas. |
| `backgroundSelected` | — | `#DDD6C6` | `#2E352F` | Lo que está marcado pero no es el color principal. Hoy no lo usa ninguna pieza: los pasos pendientes del registro pasaron a `borderStrong` porque en oscuro casi no se veían. |
| `border` | Línea | `#DDD6C6` | `#2E352F` | Bordes de tarjetas y separadores. Es decorativo: no marca piezas que se tocan. |
| `borderStrong` | Línea firme | `#7E867D` | `#687169` | Borde de los campos de texto, de las opciones y de los controles que hay que distinguir del fondo (3:1 o más), y las barras de los pasos pendientes del registro. |
| `text` | Tinta / Tiza | `#18201B` | `#EDE9DD` | Texto. |
| `textSecondary` | Gris tinta | `#56605A` | `#A3ABA2` | Texto secundario, íconos apagados. |
| `primary` | Verde taller | `#0F6B45` | `#47C58C` | Botón principal, marca, «me gusta», pestaña y enlaces. |
| `onPrimary` | — | `#FFFFFF` | `#141714` | Texto sobre el verde. |
| `primarySoft` | Verde suave | `#DFE8D8` | `#1F3A2B` | Fondos de íconos y avatares. |
| `onPrimarySoft` | — | `#0B4F33` | `#8FD9B4` | Texto e íconos sobre el verde suave. |
| `accent` | Lima chaleco | `#C6EC3F` | `#D4F25A` | Lo que pide atención: la pestaña activa, «Buscando moto», los avisos de «ojo». |
| `onAccent` | — | `#18201B` | `#141714` | Texto e íconos sobre el lima. |
| `danger` | Rojo | `#B42318` | `#F97066` | Solo errores y acciones que borran o cancelan. |
| `rebaja` | Rojo | `#B42318` | `#F97066` | Solo el precio rebajado de un artículo del Market. Es el mismo rojo que `danger`, con otro nombre para que no se mezcle con los errores. |
| `success` | — | `#0F6B45` | `#47C58C` | Lo que salió bien. Es el mismo verde de la marca. |

Reglas:

- **Verde para hacer, lima para mirar, rojo para lo que salió mal.** No hay otro color de acento.
- El lima **nunca** es color de texto ni de ícono sobre un fondo claro (contraste 1,2:1): va siempre de relleno, con `onAccent` encima. En modo claro, un relleno lima chico (una etiqueta) puede llevar un borde de 1 px de `text` para despegarse del papel.
- El rojo no se usa como decoración ni para el «me gusta».
- **Única excepción, pedida por el dueño:** el precio rebajado de un artículo va en `rebaja` (rojo), con el anterior tachado al lado en `textSecondary` (`PrecioArticulo`, `src/components/precio-articulo.tsx`). Nada más en la app usa `rebaja`.
- Las fotos y los dibujos no llevan filtros ni degradés de color encima.

### Contraste

Medido con la fórmula de WCAG 2.1. El mínimo es 4,5:1 para el texto y 3:1 para los bordes de las piezas que se tocan.

| Combinación | Claro | Oscuro |
| --- | --- | --- |
| `text` sobre `background` | 14,4:1 | 14,9:1 |
| `textSecondary` sobre `background` | 5,6:1 | 7,7:1 |
| `textSecondary` sobre `card` | 6,2:1 | 6,8:1 |
| `textSecondary` sobre `backgroundElement` | 5,1:1 | 6,1:1 |
| `onPrimary` sobre `primary` | 6,5:1 | 8,3:1 |
| `primary` sobre `card` | 6,2:1 | 7,3:1 |
| `onPrimarySoft` sobre `primarySoft` | 7,7:1 | 7,5:1 |
| `onAccent` sobre `accent` | 12,3:1 | 14,3:1 |
| `danger` (y `rebaja`) sobre `card` | 6,2:1 | 5,7:1 |
| `borderStrong` sobre `background` | 3,2:1 | 3,6:1 |
| `accent` sobre `background` | 1,2:1 (por eso nunca es texto) | — |

## Letra

Toda la app usa **Archivo**, de Omnibus-Type, un estudio de Buenos Aires. La interfaz mantiene el ancho normal y distingue la jerarquía por tamaño y peso. Solo el logotipo usa el corte ancho. La licencia es la SIL Open Font License 1.1 y viaja junto a los archivos.

| Archivo de la fuente | Nombre en el código | Para qué |
| --- | --- | --- |
| Archivo Regular (400) | `Archivo-Regular` | Texto. |
| Archivo SemiBold (600) | `Archivo-SemiBold` | Etiquetas, chips, pestañas, textos chicos que tienen que leerse rápido. |
| Archivo Bold (700) | `Archivo-Bold` | Títulos, precios, nombres, botones y texto destacado. |
| Archivo SemiExpanded Black (ancho 112,5, 900) | `ArchivoSemiExpanded-Black` | El logotipo. |

- Los archivos están en `assets/fonts/`, junto con la licencia (`OFL.txt`). El diseño raíz (`src/app/_layout.tsx`) los carga con `useFonts` antes de sacar la pantalla de carga.
- En React Native cada corte es una familia aparte: el peso se elige con `fontFamily`, no con `fontWeight`. Los nombres están en la constante `Fuentes` de `src/constants/theme.ts` y nadie escribe el nombre de una fuente a mano en una pantalla. Los textos se escriben con `ThemedText` (que ya trae la escala de abajo) y el logotipo con `Logotipo`.
- Los precios usan números de ancho fijo (`tabular-nums`) y nunca se cortan en dos renglones.
- Si las fuentes no cargan, la app sigue con la letra del sistema: nunca se queda trabada en la pantalla de carga.

### Escala

| Tipo en `ThemedText` | Corte | Tamaño / interlineado | Uso |
| --- | --- | --- | --- |
| `title` | Bold | 34 / 40 | Título de una pantalla. |
| `subtitle` | Bold | 24 / 28 | Título de una sección. |
| `price` | Bold | 20 / 24, números fijos | Precios del Market y de los pedidos. |
| `default` | Regular | 16 / 23 | Texto. |
| `defaultBold` | Bold | 16 / 23 | Nombres, texto destacado. |
| `small` | Regular | 14 / 20 | Texto secundario. |
| `smallBold` | SemiBold | 14 / 20 | Etiquetas. |
| `caption` | SemiBold | 13 / 18 | Fechas, metadatos. Nada baja de 13. |

Los botones van en Bold 16 (14 los compactos), los títulos de los encabezados en Bold 22, y las etiquetas de la barra de pestañas en SemiBold 12.

## Forma y espacio

- **Espaciado:** la escala de `Spacing` (4, 8, 16, 24, 32, 64) no cambia. Densidad cómoda: las tarjetas del muro respiran.
- **Puntas:** `Radius` queda en 8 (chico), 12 (mediano), 20 (grande) y `pill` para chips y etiquetas. Botones, campos y tarjetas usan 12. Nada de puntas muy redondeadas en todo.
- **Bordes:** las tarjetas son planas, con borde de 1 px de `border`. Los campos de texto llevan 1,5 px de `borderStrong` y pasan a `primary` cuando tienen el foco o a `danger` cuando tienen un error. Con el foco el borde engorda a 2 px (también si hay error), así se ve dónde estás escribiendo; el margen de adentro baja medio punto para que el texto no se mueva.
- **Sombras:** no hay. La profundidad la da el borde y el color del fondo.
- **Ancho máximo:** el contenido sigue limitado a `MaxContentWidth` (720) en pantallas anchas.

## Piezas

Todas viven en `src/components/ui/` y leen colores y letra del tema.

- **Botón:** 46 px de alto (36 el compacto), 16 px de margen a los costados, puntas de 12 y letra Bold.
  - `primario`: verde con `onPrimary`;
  - `secundario`: `card` con borde `border` y texto `text`;
  - `texto`: sin fondo, texto `primary`;
  - `peligro`: sin fondo, texto `danger` y borde `border`.
- **Confirmación** (`Confirmacion`, en `src/components/ui/confirmacion.tsx`): antes de borrar algo, un cartel `card` con borde `border`, radio grande, sobre un fondo negro al 50 % que aparece con un fundido. Arriba el título en `subtitle` como pregunta («¿Borrar este artículo?»), debajo qué pasa en `textSecondary`, y dos botones del mismo ancho: *Cancelar* (`secundario`) y la acción (`peligro`, con el ícono del tacho). Tocar afuera cancela. El botón que lo abre es solo el ícono del tacho en `danger`, en la barra de arriba.
- **Chip:** forma de píldora. Sin elegir: borde `border` y texto `text`. Elegido: fondo `text` y letra del color del fondo, como un cartel pintado.
- **Etiqueta de estado** («Buscando moto»): píldora lima con `onAccent`. «Aceptado» va en `primarySoft` con `onPrimarySoft`; «Llegó» o «Entregado», en `backgroundElement` con `text`, y «Cancelado», en `backgroundElement` con `textSecondary`.
- **Campo de texto:** fondo `card`, borde `borderStrong` de 1,5 px, etiqueta arriba en Bold 14 y, abajo, el error en `danger` y la ayuda en `textSecondary`. El error se suma a la ayuda en vez de taparla, así el aviso de privacidad del DNI o del teléfono no se pierde. El error se borra en cuanto corregís el campo y vuelve a aparecer, si sigue mal, al tocar el botón del formulario. En la web no se dibuja el contorno del navegador al enfocar: el foco lo marca el borde.
- **Opción:** una respuesta grande para una pregunta de dos o tres respuestas que cambian lo que sigue («¿Tenés moto?»). Tarjeta `card` con borde `borderStrong` de 1,5 px y puntas de 12; a la izquierda el ícono en un círculo `primarySoft` (con `onPrimarySoft`), en el medio el título en Bold y una frase en `textSecondary` que cuenta qué pasa si la elegís, y a la derecha un círculo para marcar. Elegida, el borde engorda a 2 px y, junto con el círculo, pasa a `primary`, y adentro aparece el punto verde. Para filtrar o elegir entre muchas se siguen usando chips.
- **Casilla** (`Casilla`, en `src/components/ui/casilla.tsx`): para aceptar algo por sí o por no (hoy, la política de privacidad y los términos al crear la cuenta). Un cuadrado de 24 px con borde de 2 px en `borderStrong`, fondo `card` y puntas de 8, con la etiqueta en `default` a la derecha; se toca toda la fila. Marcada, el cuadrado se llena de `primary` con el tilde en `onPrimary`. Con error (si se quiso seguir sin marcarla), el borde pasa a `danger` y el mensaje va debajo en `small`. Debajo de la etiqueta, fuera de lo que se toca para marcar, pueden ir enlaces: en `smallBold` y `primary`, subrayados, para que no se distingan solo por el color.
- **Sugerencias:** chips en una sola fila que se desliza de costado y llega hasta los dos bordes de la pantalla, así el último chip cortado avisa que hay más. Se usan para la marca y el modelo de la moto: la elegida va primera y marcada como un chip elegido.
- **Control segmentado:** fondo `backgroundElement`; la opción elegida va en `card` con texto `text`.
- **Indicador de pasos** (registro): una barra de 4 px por paso, en `borderStrong`, que se llena de `primary` hasta el paso en el que estás, con el nombre de cada paso abajo en `caption`.
- **Avatar:** iniciales blancas en Bold sobre un color de la calle que sale del id de cada persona, así se la reconoce en el muro: verde taller, petróleo, azul colectivo, ladrillo, ciruela, oliva, tierra o pizarra. Todos dan 6,5:1 o más con el blanco.
- **Tarjeta:** `card`, borde `border`, puntas de 12, sin sombra.
- **Estado vacío:** ícono en un círculo `primarySoft`, título en `subtitle`, una frase que invita a hacer algo y, si hay, el botón para hacerlo.
- **Barra de pestañas:** fondo `card` con borde arriba y 64 px de alto (más que la de serie, para que entre la píldora). La pestaña activa lleva el ícono sobre una píldora lima (50 × 30) y la etiqueta en `text`; las otras van en `textSecondary`. El número de solicitudes va en un círculo verde con `onPrimary`.
- **Botón del mapa** (`src/components/boton-mapa.tsx`): la pestaña del medio de la barra es un círculo de 56 px con un aro de 4 px del color de la barra (`card`), 64 px en total, que sobresale 20 px por encima del borde. El aro lo despega de la barra sin sombra, como al botón flotante. Va en verde `primary` con el ícono del mapa en `onPrimary` y, cuando estás en el mapa, en lima `accent` con `onAccent`, como la píldora de las otras pestañas. No lleva etiqueta: el lector de pantalla lo lee «Mapa». Se achica al tocarlo, como los botones.
- **Destino:** círculo lima `accent` de 30 px con un borde de 2 px en `text` y un punto de 8 px en `text` en el centro, para que se vea sobre cualquier zona del mapa. Lo pone el propio mapa, como un marcador de MapLibre, siempre con la paleta clara, porque el mapa es claro. Hay uno solo ([decisión 0018](decisiones/0018-hoja-de-abajo-y-un-solo-destino.md)); el círculo numerado de las paradas intermedias volverá con ellas.
- **Buscador del mapa** (`BuscadorDeDirecciones`, en `src/components/mapa/buscador-de-direcciones.tsx`): ocupa toda la pantalla de la pestaña, en `background`, sin el título «Mapa». Arriba, debajo de la barra de estado, la misma píldora de 48 px, ahora para escribir, con la flecha para volver a la izquierda (32 × 44 px y más área de toque) y la ruedita a la derecha mientras busca. Debajo, «Escribí calle, número y ciudad.» en `small` y `textSecondary`, o el error en `danger`, y una fila *Seleccionar en el mapa*: el ícono del mapa en un círculo `primarySoft` de 36 px, el título en Bold, «Mantené apretado el punto que quieras usar.» debajo y una línea de 1 px en `border` abajo. Es el lugar donde Waze pone los guardados y los recientes, que acá no hay (ver [mapa-y-ubicacion.md](mapa-y-ubicacion.md#pendiente)).
- **Cargando el mapa** (`src/components/mapa/cargando-el-mapa.tsx`): mientras arranca el mapa, tapa lo que se ve de él (no la hoja ni el aviso de ubicación) con la tierra del mapa (`ColoresDelMapa.tierra`), también con el teléfono en oscuro, como el mapa. En el medio de lo que queda a la vista, el círculo lima `accent` de 56 px del botón del mapa con el ícono del mapa en `onAccent`, y 20 px más abajo «Cargando el mapa…» en `small` y `textSecondary` de la paleta clara. Es el logo del mapa haciendo señas: sin ruedita, sin barra de progreso.
- **Hoja del mapa** (`src/components/mapa/hoja-del-mapa.tsx`): pegada a la barra de pestañas, de lado a lado, en `card` con borde de 1 px en `border` (sin el de abajo) y las esquinas de arriba redondeadas en 20 px. Arriba lleva una manija de 36 × 4 px en `borderStrong`, en una franja de 32 px que es lo único que queda a la vista con la hoja escondida. Adentro, a 16 px de los bordes: «¿Adónde vas?», una píldora de 48 px con la lupa a la izquierda y borde de 1,5 px en `borderStrong`, sin micrófono, que parece un campo pero es un botón (se achica al tocarla) y abre el buscador; con un punto elegido, el nombre en Bold, la cruz para cerrar y el botón *Ir hacia*; con la ruta, «Tu ubicación →», el ícono de la moto en un círculo `primarySoft` y el tiempo en el estilo de los precios, con la distancia debajo.
- **Mapa:** propio ([decisión 0016](decisiones/0016-mapa-propio-con-maplibre.md)) y **siempre claro**, aunque el teléfono esté en oscuro: así lo pidió el dueño después de probarlo. Tiene el aspecto de las apps de navegación ([decisión 0017](decisiones/0017-mapa-con-aspecto-de-navegacion.md)), con colores de mapa, no de la interfaz, en `ColoresDelMapa` (`src/constants/theme.ts`): la tierra casi blanca, toda igual; las manzanas y los edificios, gris muy claro; los parques, las plazas y el pasto, verde menta, y los campos y bosques, un menta más claro; el agua, celeste suave. Las calles son gris claro y las avenidas, un gris apenas más oscuro, las dos sin borde; las autopistas, gris oscuro con un borde gris más claro; las vías del tren, una línea gris fina. Desde el zoom 15, las calles de mano única llevan triángulos grises (▶) en el sentido en que se anda. Los nombres llevan halo blanco y van en Noto Sans, porque Archivo no está entre las letras que sirve el proveedor de las calles: calles, pueblos y ciudades en gris oscuro; barrios en gris azulado y más grandes; plazas y parques en verde; y, desde el zoom 15, algunos lugares que sirven para ubicarse (escuelas, facultades, hospitales, municipios, estadios, bibliotecas, museos y atracciones) en gris, solo el nombre y sin ícono. Los comercios no se muestran. Lo de encima va con la paleta clara de la app: la ruta es una línea `primary` de 5 px sobre un borde blanco de 9 px, para que se separe de las calles grises; mientras no hay ruta por las calles, tu ubicación y el destino se unen con una línea `primary` punteada de 4 px. Tu ubicación es un punto `primary` con borde `card`, en el teléfono y en la web. Los créditos de las calles (solo © OpenMapTiles y © OpenStreetMap) van abajo a la derecha, justo encima de la hoja: se ven en cuanto aparecen las calles y se pliegan en el botón ⓘ de MapLibre en cuanto lo movés o, si no, a los tres segundos ([un desvío de la guía de OpenStreetMap](roadmap/creditos-del-mapa.md), pendiente). Nada los tapa: la licencia de OpenStreetMap pide que se puedan leer. La hoja y el aviso de ubicación siguen el esquema del teléfono.
- **Botón flotante** («Vender» en el Market): píldora verde con un borde de 3 px del color del fondo, que lo despega de las tarjetas de abajo sin usar sombra.
- **Encabezados:** fondo `card`, título en Bold, sin línea de sombra. El muro muestra el logotipo en lugar del título.

### Isla dinámica

El viaje o paquete que estás llevando se ve en la isla dinámica del iPhone y en la pantalla bloqueada (una Live Activity, [decisión 0014](decisiones/0014-isla-dinamica-con-expo-widgets.md)). Está en `src/widgets/viaje-en-curso.tsx` y no usa las piezas de arriba: se dibuja con SwiftUI (`@expo/ui`) en una extensión aparte de la app.

- **Colores:** siempre la paleta oscura, escrita adentro del archivo porque la extensión no lee el tema. La isla es negra, y el aviso de la pantalla bloqueada lleva el fondo oscuro de la app (`#141714`, con `activityBackgroundTint`), así el contraste no depende del fondo de pantalla.
- **Lima para lo que está en curso:** el ícono (la moto o la caja) va sobre un círculo lima con `onAccent`. En la isla cerrada, el ícono va en lima sin círculo. Con la pantalla atenuada (siempre encendida), la lima pasa al color del texto.
- **Letra:** la del sistema, porque Archivo no está en la extensión. Título en Bold 16 («Llevás a Sofía»), el destino en 14 con `textSecondary` y el precio en Bold 16. Todo en una línea.
- **Partes:**
  - pantalla bloqueada (lo que ven también los iPhone sin isla): ícono de 44, título, destino y precio a la derecha;
  - isla cerrada: el ícono a un lado de la cámara y «Viaje» o «Envío» al otro;
  - isla compartida con otra app: solo el ícono;
  - isla abierta: ícono de 40, precio, y abajo título y destino.
- **Datos:** solo el primer nombre de quien pidió, el destino y el precio. La pantalla bloqueada la puede ver cualquiera.

## Movimiento

- **Corto y con intención:** entre 150 y 250 ms, frenando al llegar (la curva `cubic-bezier(0.23, 1, 0.32, 1)`). Nada te hace esperar ni se mueve sin motivo. Las animaciones de entrada y salida y la curva están en `src/constants/movimiento.ts`.
- **Botones:** al tocarlos se achican al 97 % en unos 120 ms, y vuelven al soltarlos.
- **«Me gusta»:** el corazón late una vez (crece al 125 % y vuelve, en unos 240 ms) cuando se marca, no cuando se desmarca.
- **Pasos del registro:** el paso nuevo entra desde el costado hacia el que vas (25 px desde la derecha al avanzar, desde la izquierda al volver) y aparece, en 220 ms. El primero no se anima, porque ya se anima la pantalla. La barra del indicador se llena o se vacía en 250 ms.
- **Opciones:** al elegir una, el borde y el círculo pasan a verde en 150 ms y el punto crece desde la mitad de su tamaño (nunca desde cero) mientras aparece, en 180 ms.
- **Casillas:** al marcarla, el cuadrado se llena de verde en 150 ms y el tilde crece desde la mitad de su tamaño mientras aparece, en 180 ms, igual que el punto de las opciones.
- **Lo que aparece por una respuesta** (los datos de la moto al elegir «Sí, tengo moto»): entra subiendo un poco y apareciendo en 220 ms, y se va desvaneciéndose en 150 ms. Si la pantalla se abre con la respuesta ya elegida, está desde el principio, sin animarse.
- **Errores:** el mensaje debajo de un campo o de una pregunta aparece con un fundido de 150 ms. El borde rojo y el foco cambian al instante: el foco se mueve con el teclado.
- **Sugerencias:** cambian sin animarse mientras escribís.
- **Avisos viales:** el [selector y el detalle](../src/components/mapa/reporte-vial.tsx) aparecen con el separador y el velocímetro como una sola pieza. Suben 80 puntos en [300 ms](../src/constants/movimiento.ts), con fundido y frenado suave. Con «Reducir movimiento» aparecen de inmediato.
- **Mapa:** lo que muestra la hoja al elegir un punto entra como lo que aparece por una respuesta (220 ms); el aviso de ubicación y el buscador entran igual y se van en 150 ms. La hoja se esconde y se muestra con un resorte de hoja (300 ms, amortiguación 0,8, sin pasarse del borde) que sigue la velocidad del dedo; un movimiento rápido y corto alcanza. La primera vez que se sabe dónde estás, el mapa va hasta ahí en 250 ms, y también hasta una dirección buscada que quedó fuera de la vista; cuando llega la ruta, se acomoda para mostrarla entera con el movimiento del propio mapa. Si el teléfono pide reducir movimiento, todo eso pasa de golpe. Mientras arranca el mapa, «Cargando el mapa…» espera 300 ms (si el mapa llega antes, ni se ve) y aparece en 220 ms desde el 96 %, frenando. Después, cada 1,6 s, el círculo lima da un latido (se achica al 94 % en 160 ms y vuelve en 290 ms, frenando) y, al volver, larga una onda lima que crece hasta 2,2 veces su tamaño mientras se desvanece: una señal que sale del botón del mapa. El ciclo es lento porque se repite mientras esperás. Se va con un fundido de 150 ms. Con reducir movimiento no late ni larga la onda: solo baja al 55 % de opacidad y vuelve, en 1,6 s, para que se note que sigue trabajando.
- **Vibración:** un toque suave al marcar un «me gusta» y uno de éxito al aceptar un pedido y al terminarlo. En la web no vibra.
- **Reducir movimiento:** si el teléfono lo pide, no hay animaciones; la vibración sigue. Las entradas y salidas lo respetan solas (Reanimated las saltea); las transiciones de estilo (borde y punto de las opciones, cuadrado y tilde de las casillas, barra de los pasos) y las animaciones de «Cargando el mapa…» lo preguntan con `useReducedMotion()`. La única que sigue, más suave, es «Cargando el mapa…»: solo cambia de opacidad.
- No se anima lo que pasa muy seguido (escribir, cambiar de pestaña) ni lo que se hace con el teclado.
- El achique al tocar está en `src/hooks/use-presion.ts` (lo usan el botón y el chip) y las vibraciones en `src/lib/vibracion.ts`.

## Tono de los textos

Voseo de barrio, frases cortas y verbos claros. Se habla como un par, no como una empresa ni como un amigo que exagera.

- Un botón dice exactamente lo que pasa al tocarlo, y el aviso de después usa la misma palabra.
- Los estados vacíos invitan a hacer algo; no se lamentan.
- Los errores dicen qué pasó y cómo seguir, sin pedir perdón y sin culpar a la persona. Por ejemplo: «No pudimos guardar el cambio. Revisá la conexión y probá de nuevo.»
- Sin signos de exclamación de más ni emojis en los textos de la app.
- Las reglas de los formularios (DNI, patente, contraseña) mantienen los mensajes de [validaciones.md](validaciones.md).

| Dónde | En vez de | Decimos |
| --- | --- | --- |
| Botón para publicar en el muro y en el Market | Publicar | Subilo |
| Muro vacío | Todavía no hay publicaciones. ¡Escribí la primera! | **Está tranqui el muro.** Contá por dónde anduviste y arrancá la ronda. |
| Aceptar un pedido de viaje | Aceptar | Te llevo |
| Pedir la ubicación | Permitir acceso a la ubicación | **Usá tu ubicación.** Solo con la app abierta, para mostrarte en el mapa y arrancar la ruta desde donde estás. No la guardamos. |
| Aceptar un pedido de paquete | Aceptar | Lo llevo |
| Bienvenida, qué se puede hacer | Comunidad, Marketplace… (título y texto) | Una frase por sección, con verbo: «Comprá y vendé motos, repuestos y equipo entre pares.» |

## De dónde sale

La investigación del rubro (diciembre de 2026) encontró que:

- Las apps de motos más usadas (REVER, Calimoto, Cardo Ride) están pensadas para el que sale de paseo con una moto grande: fondo oscuro, fotos de montaña y naranja.
- En la Argentina, más de 9 millones de personas usan la moto como transporte principal ([Cronista](https://www.cronista.com/informacion-gral/lanzan-una-comunidad-con-beneficios-para-motociclistas-es-la-mas-grande-del-pais)). No hay una app de comunidad motoquera argentina con una identidad fuerte.
- Los colores del rubro ya tienen dueño: rojo PedidosYa, naranja Rappi, DiDi y Strava, amarillo Mercado Libre, negro Uber.
- El saludo de dos dedos hacia abajo quiere decir «cuidate» entre motociclistas ([Mapfre](https://www.motor.mapfre.es/consejos-practicos/seguridad-vial/codigos-y-gestos-moteros/)).
