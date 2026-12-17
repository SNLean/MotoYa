---
area: Mapa
clase: Decisión
tipo: decision
estado: Aceptada
fecha: 2026-12-16
---
# 0052 — Ajustar el camino y sumarse sin recalcular la ruta publicada

## Contexto

Una caravana puede elegir un camino más largo. Quien se incorpora a mitad de camino necesita llegar a ese trazado, no al destino por un atajo. Se amplía la [decisión 0042](0042-rutas-compartidas.md) para permitir calcular únicamente el acceso.

## Decisión

Antes de publicar, [MapLibre](../../src/components/mapa/captura-ruta.tsx) deforma la línea localmente durante el arrastre. Se descartó crear paradas: las guías blancas solo viven en el borrador. Al soltar, el [editor](../../src/components/mapa/crear-recorrido.tsx) pide el camino por calles, mantiene los extremos y permite deshacer. En el Muro continúa la captura fija.

Al iniciar, [Mapa](../../src/app/%28app%29/%28tabs%29/mapa.tsx) ofrece salir desde el inicio o sumarse desde el GPS. Para sumarse, [proyectamos](../../src/lib/indicaciones.ts) la posición sobre los segmentos en el teléfono. Si está a menos de 40 m, se omite el acceso. En otro caso, se envían al proveedor solo la ubicación y el punto de unión. [Concatenamos](../../src/lib/ruta-compartida.ts) el acceso con el resto del trazado original en orden, sin guardar ni publicar el acceso.

## Consecuencias

El punto geométricamente más cercano no siempre es accesible. Si el acceso falla, queda lejos o el punto más cercano es la llegada, no se sustituye el recorrido por otro. La duración restante se estima según la fracción del trazado. Los giros del proveedor corresponden al acceso; el tramo compartido se sigue visualmente. Cada ajuste consume un cálculo al soltar y admite hasta nueve guías según el [límite del servidor](../../supabase/functions/calcular-ruta/ruta.ts). Ver [pruebas](../../src/lib/__tests__/ruta-compartida.test.ts).
