---
area: Mapa
clase: Decisión
tipo: decision
estado: Aceptada
fecha: 2026-12-08
---
# 0017 — El mapa con el aspecto de las apps de navegación

## Contexto

El mapa de la pestaña Mapa es propio ([decisión 0016](0016-mapa-propio-con-maplibre.md)): las calles son datos de OpenStreetMap y todo su aspecto sale de nuestro estilo, `src/lib/estilo-del-mapa.ts`, con los colores de `ColoresDelMapa`. La primera versión tenía la tierra beige, las calles blancas con borde, las avenidas amarillas y las autopistas naranjas.

El dueño quiere que se vea como el mapa de Waze y mandó una captura de Caballito. Se midieron sus colores en la imagen. Cambiar el aspecto no cambia proveedores, licencias ni créditos.

Hay un límite: los colores y los anchos de un mapa de base son comunes a muchos mapas, pero los dibujos de Waze (sus muñequitos, sus íconos de alertas, sus botones y su logo) son su marca. Esos no se copian.

## Decisión

El mapa de base pasa a un aspecto de app de navegación, casi blanco y con calles grises, con los colores medidos en la captura:

- **Tierra:** casi blanca (`#FAFDF9`), toda del mismo color: los barrios ya no se pintan aparte.
- **Manzanas y edificios:** gris muy claro (`#EBEDEE`).
- **Calles:** gris claro (`#D0D4D5`), sin borde.
- **Avenidas:** un gris apenas más oscuro (`#C1C8CA`), también sin borde.
- **Autopistas:** gris oscuro (`#8A929A`) con un borde gris más claro (`#ADB5BD`).
- **Parques y plazas:** verde menta (`#BEF3CA`), también el pasto, que es como vienen las plazas de la ciudad; los campos y bosques, un menta más claro.
- **Nombres:**
  - calles, pueblos y ciudades en gris oscuro (`#4C4E50`);
  - barrios en gris azulado (`#687981`) y más grandes;
  - plazas y parques en verde (`#0F6F41`), desde el zoom 15;
  - lugares (escuelas, facultades, hospitales, municipios, estadios, bibliotecas, museos y atracciones) en gris (`#828484`), solo el nombre y sin ícono, desde el zoom 15.
- **Flechas de mano única** sobre las calles, en gris (`#A9B0B4`), desde el zoom 15. Son triángulos llenos (▶ y ◀) de la misma fuente de los nombres, así que no hace falta dibujar íconos; una flecha fina no se llegaba a ver.

Se queda como estaba, a propósito:

- **Lo de encima, con la identidad de MotoYa:** la ruta verde (ahora sobre un borde blanco propio, porque las calles ya no son blancas), las paradas en verde y lima, tu ubicación y las tarjetas.
- **La letra de los nombres:** sigue Noto Sans, la que sirve OpenFreeMap. Waze usa una redondeada que habría que alojar nosotros.
- **El mapa siempre claro**, como pidió el dueño en la decisión 0016.

Esta decisión cambia solo la parte de los colores de la [decisión 0016](0016-mapa-propio-con-maplibre.md), que sigue aceptada en todo lo demás.

## Consecuencias

- El mapa se parece al que el dueño usa todos los días, sin copiar los dibujos de Waze.
- Aparecen nombres de lugares, que antes no estaban. Son solo de algunas clases, para no llenar el mapa de comercios.
- Las flechas muestran el sentido de las calles de mano única, algo útil en moto.
- El agua no se ve en la captura: su celeste suave lo eligió quien construyó, igual que el menta de los campos, el gris de los trenes y de los límites, y los anchos de las calles.
- La parte del mapa en [identidad-visual.md](../identidad-visual.md) describe el aspecto nuevo.
