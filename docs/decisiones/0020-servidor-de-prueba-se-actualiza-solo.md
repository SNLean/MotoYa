---
area: Operación
clase: Decisión
tipo: decision
estado: Aceptada
fecha: 2026-12-08
---
# 0020 — El servidor de rutas de prueba se actualiza solo desde `main`

## Contexto

El dueño pidió que, cuando entra una versión nueva a `main`, el [servidor de rutas de prueba](../motoya-maps.md#servidor-de-prueba) se actualice solo. Hay que tener en cuenta:

- en esa VPS no está la app: solo Valhalla y Caddy, armados con `compose.yaml`, `compose.prueba.yaml` y el `Caddyfile` de `infra/valhalla/`, que cambian poco;
- la VPS comparte la máquina con otros proyectos en producción, y se entra como `root`;
- el repositorio es público, así que se puede bajar sin ninguna clave.

## Decisión

La VPS busca los cambios sola. Cada hora, un temporizador de systemd corre `infra/valhalla/actualizar.sh`, que baja `main` y, si cambió alguno de esos tres archivos:

1. revisa que sean válidos;
2. los aplica;
3. prueba una ruta;
4. si algo falla, vuelve a los de antes.

GitHub no entra a la VPS. Cómo funciona y cómo se instala está en [Se actualiza solo](../motoya-maps.md#se-actualiza-solo).

Alternativas descartadas:

- **Que GitHub Actions entre por SSH después de cada mezcla.** Es inmediato, pero obliga a guardar en GitHub una clave con acceso a una máquina que comparten otros proyectos. Con el repositorio público, la VPS puede bajar los cambios sin esa clave.
- **Actualizarlo a mano.** Es lo más simple, pero el dueño pidió que fuera solo.
- **Que el script y el temporizador también se actualicen solos.** Sumaría un paso que se cambia a sí mismo. Como cambian poco, se vuelven a instalar a mano.

## Consecuencias

- Los cambios de `infra/valhalla/` llegan al servidor de prueba como mucho una hora después de mezclarlos, sin que nadie entre a la VPS.
- **Quien puede mezclar en `main` puede hacer correr cualquier cosa como `root` en la VPS**, también sobre los otros proyectos, porque un `compose.yaml` puede montar cualquier carpeta. El dueño lo aceptó para el servidor de prueba, porque `main` pide PR y CI y las mezclas las decide él. Queda en el [pendiente del roadmap](../roadmap/servidor-de-rutas-de-prueba.md) (controles 8.31 y 8.32).
- Si algo falla, el servidor sigue con los archivos de antes. El error queda en el registro del sistema, pero nadie recibe un aviso (control 8.16).
- `.gitattributes` fija el fin de línea LF en `infra/valhalla/`, para que el script y las unidades de systemd anden aunque se copien desde una PC con Windows.
- Vale solo para el servidor de prueba. Cómo se actualiza el de la Unión Europea se decide cuando exista.
