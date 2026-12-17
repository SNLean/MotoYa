---
area: Mapa
clase: Roadmap
tipo: roadmap
grupo: Ley y tiendas
estado: Pendiente
orden: 8
---
# Créditos del mapa plegados antes de lo que pide OpenStreetMap

Los créditos del mapa («© OpenMapTiles © OpenStreetMap») se ven en cuanto la pestaña Mapa muestra las calles y se pliegan solos en un botón ⓘ a los **tres segundos**. Mientras el mapa arranca los tapa «Cargando el mapa…», y ese tiempo no se cuenta. El dueño lo pidió así el 2026-12-08, sabiendo que es menos de lo que permite la guía ([decisión 0018](../decisiones/0018-hoja-de-abajo-y-un-solo-destino.md)).

**El desvío.** La [guía de créditos de OpenStreetMap](https://osmfoundation.org/wiki/Licence/Attribution_Guidelines) dice que el crédito tiene que poder leerse, teniendo en cuenta también el tiempo que queda a la vista. Permite plegarlo solo a los cinco segundos, al mover el mapa o al cerrarlo con una cruz. Tres segundos está por debajo. El resto sí cumple: si movés el mapa antes, se pliega en ese momento (lo permite la guía), y el ⓘ los vuelve a mostrar.

**Por qué importa.** La licencia de los datos (ODbL) pide nombrar a OpenStreetMap, y la guía es cómo la Fundación OpenStreetMap la entiende. Para ISO/IEC 27001 es el control 5.32 (derechos de propiedad intelectual): un desvío conocido tiene que estar tratado. Si la Fundación lo reclama, hay que corregirlo.

**Para cerrarlo**, una de estas:

- Volver a cinco segundos: `CREDITOS_A_LA_VISTA_MS` en `src/components/mapa/comun.ts` y su prueba en `src/components/mapa/__tests__/comun.test.ts`.
- Preguntarle a la Fundación OpenStreetMap si tres segundos, con el ⓘ siempre a la vista, les alcanza, y guardar la respuesta.
- Aceptar el riesgo por escrito en el análisis de riesgos del SGSI ([armar el SGSI](armar-el-sgsi.md)), con la firma del dueño.

Parte del [camino hacia la certificación ISO](../roadmap.md#camino-hacia-la-certificación-iso).
