---
area: Ingeniería
clase: Decisión
tipo: decision
estado: Aceptada
fecha: 2026-12-10
---
# 0028 — Datos de la comunidad en Supabase, con el store como caché

## Contexto

Hoy solo la cuenta y el perfil privado (`perfiles`) están en Supabase. Todo lo demás (perfiles de otras personas, amigos, publicaciones, Market, pedidos y chats) es la semilla de `src/data/semilla.ts`, guardada en el teléfono por el store de Zustand ([decisión 0002](0002-estado-local-con-zustand.md)): lo que publica una persona solo lo ve ella.

Lo que ya hay y conviene aprovechar:

- Todas las escrituras pasan por las acciones de `src/store/app-store.ts`, y las pantallas leen del store con selectores. Las reglas del dominio (repost al original, quién acepta, cancela o termina un pedido, solo el vendedor marca vendido) están en esas acciones.
- `src/lib/sesion.ts` ya decide cuándo hay sesión y llama a `iniciarSesion(perfil)`; `src/lib/cuenta.ts` ya habla con la tabla `perfiles` con funciones chicas y su traducción de filas a modelos (`filaAPerfil`), y `guardarMoto` ya sigue el orden «primero el servidor, después el store».
- Sin variables de entorno `supabase` es `null` y la app corre en modo de prueba; las pruebas de Jest corren así.
- No hay Docker en la máquina de desarrollo ni conector MCP de Supabase: las migraciones se aplican a mano en el SQL Editor.

Restricciones: ISO 27001/27701 ([decisión 0010](0010-cumplir-iso-27001-y-27701.md)), el invariante de `PerfilPublico` ([decisión 0004](0004-datos-privados-fuera-del-perfil-publico.md)), y que el modo de prueba siga igual.

## Decisión

**El store de Zustand pasa a ser una caché de lo que está en Supabase: se carga al entrar y las acciones escriben primero en Supabase. Sin librerías nuevas.**

1. **Las pantallas no cambian de fuente.** Siguen leyendo del store con los mismos selectores y llamando a las mismas acciones.
2. **Las acciones escriben primero en el servidor.** Con Supabase, cada acción llama al servidor y recién con su respuesta actualiza el store, como hoy `guardarMoto`. Si falla, el store queda como estaba y la acción rechaza con un error en español para la pantalla. Por eso las acciones que tocan datos pasan a ser `async`, y las que devuelven un id (`abrirChatDirecto`, `crearGrupo`, `publicarArticulo`, `crearPedido`) devuelven `Promise<Id>`; las pantallas que las usan esperan y muestran el error. Se descartó escribir primero en el store y deshacer si el servidor falla: necesita ids generados en el teléfono, deshacer a mano en cada acción y avisar el error por otro camino, y la demora de una escritura es corta.
3. **La base es la autoridad.** Las reglas del dominio se validan en la base (RLS, `check`, y disparadores o funciones para los cambios de estado, por ejemplo los de un pedido), aunque la acción también las chequee antes. En modo de prueba las acciones siguen aplicando las reglas solas, como hoy.
4. **Las llamadas a Supabase van en un archivo por tema** en `src/lib/datos/` (`perfiles-publicos.ts`, `amistades.ts`, `publicaciones.ts`, `market.ts`, `pedidos.ts`, `chats.ts`), con la traducción de filas a modelos en funciones puras exportadas y probadas con Jest, como `cuenta.ts`. Las acciones del store los llaman solo si `supabase` no es `null`; si es `null`, hacen lo de hoy.
5. **Carga.** Después de `iniciarSesion`, `sesion.ts` llama a `cargarComunidad()`, que trae cada tema ya pasado y lo pone en el store. Se vuelve a cargar cuando la app vuelve al frente (`AppState`). Los chats se actualizan en vivo con Realtime (paso 7); el resto no, para no abrir canales que no hacen falta.
6. **Lo de otras personas no se guarda en el teléfono.** Con Supabase, el store persiste solo `yo` (como hoy, en el almacenamiento seguro); los datos de la comunidad (perfiles de otras personas, mensajes de chats) quedan en memoria y se vuelven a pedir al abrir la app (minimización, ISO 27701). Sin conexión se entra igual, pero sin feed hasta que vuelva. En modo de prueba se persiste todo, como hoy. Se sube la versión del store para borrar, con Supabase, la semilla que ya estuviera guardada.
7. **Ids.** Los asigna la base (`uuid` con `gen_random_uuid()`); la acción usa el que vuelve del `insert ... select`. `nuevoId` queda para el modo de prueba.
8. **Transición por pasos.** Cada paso (perfiles públicos, amistades, publicaciones, Market, pedidos, chats) pasa un tema entero, en su PR. Con Supabase, mientras un tema no pasó sigue saliendo de la semilla; cuando pasa, ese tema deja de salir de la semilla. Con el último paso, con Supabase `crearSemilla` no se usa más; queda solo para el modo de prueba.
9. **Cada tabla** tiene su archivo completo en `supabase/schemas/` y una migración nueva en `supabase/migrations/`, con RLS activada, `revoke all` a `anon` y `authenticated` y solo los permisos que hacen falta, como `perfiles`. Lo público de un perfil va aparte de `perfiles` (que tiene DNI, teléfono y patente y no se abre a otras personas): el detalle se decide en el paso 2.
10. **Pruebas de RLS.** Sin Docker no se puede correr una base local, así que cada tabla trae un script en `supabase/pruebas/` que se corre en el SQL Editor del proyecto de prueba: crea dos personas dentro de una transacción, actúa como cada una (`set local role authenticated` con su `request.jwt.claims`), falla con un error si una ve o cambia lo de la otra, y termina con `rollback`, así que no deja nada. Además se revisa el Security Advisor en cada paso. Las migraciones van primero a «MotoYa» (prueba) y a «MotoYa Producción» solo con el OK del dueño.

## Consecuencias

- Las pantallas casi no cambian: solo esperan las acciones que pasan a ser `async` y muestran sus errores.
- El modo de prueba y las pruebas de Jest siguen igual, porque sin variables de entorno las acciones hacen lo de hoy.
- Cada escritura espera al servidor: sin conexión no se puede publicar, comentar ni pedir (se avisa con un error). Una cola para mandar después queda fuera.
- Las reglas viven dos veces (en la acción, para el modo de prueba, y en la base). La que manda es la de la base; las pruebas de RLS lo verifican.
- Sin Supabase no hay datos reales de otras personas en el teléfono, y con Supabase no quedan guardados: abrir la app sin conexión muestra la app vacía hasta que vuelve.
- Mientras dure la transición, con Supabase conviven temas reales y temas de la semilla.
- Reemplaza en parte a la [decisión 0002](0002-estado-local-con-zustand.md): el store sigue, pero ya no es la fuente de los datos cuando hay Supabase.
