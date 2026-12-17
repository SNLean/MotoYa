---
area: Mapa
clase: Roadmap
tipo: roadmap
grupo: Seguridad técnica
estado: Pendiente
orden: 11
---
# Servidor de rutas de prueba compartido

El Valhalla de prueba ([cómo está armado](../motoya-maps.md#servidor-de-prueba)) está en una VPS del dueño en Brasil que ya tiene otros proyectos en producción. Sirve para medir con recorridos fijos mientras no está el servidor en la Unión Europea, pero no cumple lo que la [nota de proveedores](proveedores-del-mapa.md) pide para el servidor de rutas propio:

- **Comparte la máquina con otros proyectos** (controles 8.22 y 8.31): un problema en cualquiera de ellos alcanza al Valhalla, y al revés. Los topes de memoria y de procesador evitan que Valhalla frene a los otros, pero no los separan. El 2026-12-09, después de una auditoría, el dueño pidió frenar cuatro de los otros proyectos (uno de ellos, solo su portal y sus automatizaciones). Quedaron frenados, no borrados: servicios y contenedores parados y sin arranque automático, sus tareas programadas comentadas con `#PAUSADO-2026-12-09` y, salvo el que comparte su configuración de nginx con piezas que siguen, sus sitios fuera de `sites-enabled`. La copia para volver atrás está en `/root/respaldo-pausa-2026-12-09`. Siguen andando cuatro proyectos de terceros, así que la máquina sigue compartida. Los nombres de esos proyectos no se anotan acá porque el repositorio es público.
- **También corre la versión web de prueba** (8.31 y 8.32, [decisión 0021](../decisiones/0021-app-web-de-prueba-en-la-vps.md)): se arma sola desde `main` cada 10 minutos. Lo hace en un contenedor sin privilegios, pero con red, así que quien puede mezclar en `main` puede hacer correr código en esta máquina compartida. Si un armado falla, queda en el registro del sistema y nadie recibe un aviso (8.16).
- **También sirve la landing pública** (8.22 y 8.31, [decisión 0023](../decisiones/0023-landing-publicada-en-la-vps.md)): desde el 2026-12-09, `https://motosargentina.com` sale de esta máquina, por elección del dueño. Es la primera página pública que corre acá: si la máquina se cae o alguien con `root` la cambia, se ve en internet. Se actualiza sola desde `main` cada 10 minutos, sin registro de accesos. Cuando se apague este servidor, la landing tiene que mudarse antes.
- **Clave del agente sin contraseña** (controles 5.17 y 8.5): la clave `claude-motoya-vps` de la PC no tiene contraseña, así que la protege solo el usuario de Windows. Además, la clave anterior del agente (`claude-motoya-valhalla`) sigue en el servidor y su parte privada no está en la PC: hay que borrarla ([acceso](../motoya-maps.md#servidor-de-prueba)).
- **Se entra como `root`** (controles 8.2 y 8.5). La documentación pide un usuario propio y sin ingreso como `root`. Cambiarlo afectaría a los otros proyectos, así que no se tocó. El dueño entra con la misma clave que usa para todos los proyectos, que no tiene contraseña. Desde el 2026-12-08, Claude, el agente que lo instaló, entra con una clave propia, que se le puede sacar sola y que se ve aparte en el registro de accesos ([acceso](../motoya-maps.md#servidor-de-prueba)). Pero sigue siendo `root`, y mientras la clave del dueño no tenga contraseña, también podría usar esa desde la PC.
- **Se actualiza solo desde `main`** (controles 8.31 y 8.32, [decisión 0020](../decisiones/0020-servidor-de-prueba-se-actualiza-solo.md)): quien puede mezclar en `main` puede hacer correr cualquier cosa como `root` en la VPS. Se aceptó porque `main` pide PR y CI. Si una actualización falla, queda en el registro del sistema, pero nadie recibe un aviso (8.16).
- **Está en Brasil**, que no es un destino adecuado para la Ley 25.326 (control 5.34). Por eso nunca recibe datos de personas: solo los recorridos fijos de `npm run rutas:comparar`, y su dirección y su token nunca van en los secretos de Supabase.

**Se cierra cuando** esté el servidor en la Unión Europea: ahí se muda la landing, y se apaga y se borra este, con el comando de [apagarlo](../motoya-maps.md#servidor-de-prueba). Mientras tanto, se usa solo desde la PC, por un túnel SSH.

Parte del [camino hacia la certificación ISO](../roadmap.md#camino-hacia-la-certificación-iso).
