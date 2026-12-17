---
area: Mapa
clase: Decisión
tipo: decision
estado: Aceptada
fecha: 2026-12-15
---
# 0042 — Compartir el recorrido como parte de la publicación

## Contexto

Quien arma o recorre una ruta quiere mostrarla en el Muro y el perfil, enviarla por chat y permitir que otros sigan el mismo camino. Recalcular solo entre extremos podría cambiarlo.

## Decisión

La [publicación](../../supabase/migrations/20261215000100_rutas_compartidas.sql) conserva hasta 3000 puntos, entre dos y ocho paradas, distancia y duración. Hereda visibilidad, bloqueo, eliminación, Guardados y enlaces de chat del Muro. Evitamos mantener una segunda lista con permisos propios.

La [grabación](../../src/hooks/use-grabar-recorrido.ts) es voluntaria, en memoria, con [ubicación en primer plano](https://docs.expo.dev/versions/v58.0.0/sdk/location/). La [preparación](../../src/lib/ruta-compartida.ts) descarta telemetría y conserva los extremos. Publicar requiere una acción explícita tras revisar el recorrido.

## Consecuencias

**16/12/2026.** El [editor del Muro](../../src/components/composer.tsx) usa el mismo buscador y cálculo que el mapa. La [restricción](../../supabase/migrations/20261216000500_ruta_o_fotos.sql) impide mezclar fotos y ruta, también al citar una ruta. En vez de guardar una imagen adicional o mantener un mapa interactivo por tarjeta, se usa una [captura aérea](../../src/components/mapa/captura-ruta.tsx) de MapLibre por vez en un [componente DOM de Expo](https://docs.expo.dev/guides/dom-components/), con créditos y respaldo SVG. No se pide el GPS del lector.

La versión inicial mostraba la línea compartida sin calcular un acceso. La [decisión 0052](0052-acceso-al-trazado.md) permite calcular ese acceso a pedido del lector. Guardar no crea una copia independiente. El trazado revela ubicaciones precisas y aumenta el tamaño del Muro. Antes de habilitar en producción, revisar política, consentimiento, retiros y rendimiento con publicaciones largas.
