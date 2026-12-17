---
area: Proyecto
clase: Decisión
tipo: decision
estado: Aceptada
fecha: 2026-12-13
---
# 0033 — Un vault con rutas estables y vistas por área

## Contexto

El código, los servicios y las migraciones nombran guías de `docs/` por ruta. Una sola bitácora de 78 entradas mezclaba resultados históricos con instrucciones vigentes. En GitHub se navega por enlaces y en Obsidian también por propiedades.

## Alternativas

- Mover todas las guías a carpetas numeradas ordenaría el explorador, pero rompería referencias externas o exigiría mantener copias.
- Conservar solo el índice plano mantendría las rutas, pero no permitiría ver juntas las decisiones, las guías y las tareas de un área.

## Decisión

Conservar las rutas de las guías existentes. Clasificar cada nota con `area` y `clase` y publicar [un catálogo de Bases](../catalogo.base) junto al [índice Markdown](../README.md). Separar el [mapa del código](../codigo/indice.md), la [operación](../operacion/estado.md) y el [archivo diario](../registro-de-cambios.md#historial-por-fecha). Cada hecho tiene una nota responsable; las demás enlazan a ella.

## Consecuencias

Las notas nuevas requieren dos propiedades. Los campos específicos de decisiones y roadmap siguen sujetos al [verificador](../../scripts/verificar-docs.ts). El registro conserva la ruta que usa [AGENTS.md](../../AGENTS.md); al archivar un día hay que revisar referencias relativas y anclas. No se necesitan extensiones comunitarias. Ver [Bases](https://help.obsidian.md/bases) y [propiedades](https://help.obsidian.md/properties).
