# Muro de MotoYa

## Publicar y descubrir

- Escribí hasta 1.000 caracteres. Podés publicar solo texto o acompañarlo con hasta diez fotos de la cámara o galería. Las fotos conservan el orden elegido y se guardan en el bucket privado que también usa el [Market](market-y-fotos.md).
- Escribí un hashtag en el texto, por ejemplo `#BuenDía`. Al tocarlo, el muro muestra las publicaciones cargadas con esa etiqueta completa, sin distinguir mayúsculas. «Ver todo el muro» quita el filtro.
- Desde arriba de la lista, deslizá hacia abajo y soltá para actualizar publicaciones, autores y bloqueos. El borrador y el filtro se conservan. Si falla la consulta, la lista anterior sigue visible.

## Fotos y «Me gusta»

Un toque abre la foto a pantalla completa. Dos toques rápidos sobre la foto o el texto dan **Me gusta**; repetirlos no lo quita. Para quitarlo, tocá el botón del corazón. En un repost, la reacción cuenta para la publicación original.

Al activarse, el corazón se rellena de rojo y crece un 18 % antes de volver a su tamaño en 240 ms. Con «Reducir movimiento» solo cambia de color. La tipografía del muro sigue la [guía de identidad visual](identidad-visual.md); el [PR de tipografía](https://github.com/SNLean/MotoYa/pull/64) ya está integrado.

## Opciones de una publicación

El botón **⋯** abre un panel inferior. El fondo se oscurece en su lugar mientras entra el panel. Tocar fuera o elegir **Cancelar** lo cierra.

| De quién es | Acción | Al confirmar |
| --- | --- | --- |
| Propia | Eliminar | Borra la publicación y sus reposts, comentarios y reacciones. |
| Ajena | Bloquear | Ambas cuentas dejan de ver sus publicaciones y no pueden intercambiar mensajes directos. |
| Ajena | Reportar | Registra el reporte sin mostrarle al autor quién lo hizo. Una misma cuenta no genera dos reportes de la misma publicación. |

**Estado del servidor:** se verificó en producción la aplicación de las migraciones de [fotos](../supabase/migrations/20261211000800_fotos_del_muro.sql) y [eliminación propia](../supabase/migrations/20261211000830_eliminar_publicacion_propia.sql). Las migraciones de [bloqueos](../supabase/migrations/20261211000900_moderacion_del_muro.sql) y [reportes](../supabase/migrations/20261211001000_reportes_publicaciones.sql) están en el repositorio; su despliegue y la prueba con dos cuentas siguen pendientes. Registrar un reporte no implica que exista una pantalla de revisión para moderadores.

## Cómo probarlo en el teléfono

1. Abrí la app con [Expo Go](desarrollo.md#probar-en-el-teléfono). Publicá dos fotos con `#BuenDía`. Desde otra cuenta, actualizá el muro y tocá la etiqueta.
2. Tocá una foto una vez para ampliarla. Volvé al muro, tocala dos veces y comprobá que el corazón se marque y el contador suba solo una vez.
3. En una publicación propia de prueba, abrí **⋯ → Eliminar**. Cancelá primero y verificá que siga ahí; luego confirmá y actualizá desde la otra cuenta.
4. En un entorno con las migraciones de moderación aplicadas, reportá una publicación ajena. Después bloqueá esa cuenta y verificá desde ambas sesiones que no se vean sus publicaciones ni se puedan mandar mensajes directos.

## Código y referencias

- [Pantalla del muro](../src/app/%28app%29/%28tabs%29/index.tsx), [tarjeta de publicación](../src/components/post-card.tsx), [panel de opciones](../src/components/opciones-de-publicacion.tsx) y [acceso a publicaciones](../src/lib/datos/publicaciones.ts).
- Documentación oficial: [actualizar una lista en React Native](https://reactnative.dev/docs/refreshcontrol), [movimiento reducido en Reanimated](https://docs.swmansion.com/react-native-reanimated/docs/device/useReducedMotion/), [permisos por fila en Supabase](https://supabase.com/docs/guides/database/postgres/row-level-security) y [acceso a fotos privadas](https://supabase.com/docs/guides/storage/security/access-control).
