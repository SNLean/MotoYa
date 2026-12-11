# Muro de MotoYa

**Destino acordado para las imágenes (pendiente de implementación):** las fotos nuevas del muro, citas, historias y Market se almacenarán en la VPS en formato WebP, sin EXIF. Supabase conservará la referencia al archivo, su relación con la publicación y los permisos. La VPS deberá comprobar el acceso antes de entregar contenido privado; en historias se mantienen la audiencia de amigos y el vencimiento a las 24 horas. Los videos no se convierten a WebP. El flujo JPEG actual se describe en [Market y fotos](market-y-fotos.md); las referencias existentes deben seguir funcionando durante el cambio.

## Historias

Sobre el editor de Inicio, **Tu historia → +** permite elegir una foto o un video de la galería o la cámara, revisar el contenido y compartirlo. Cada archivo es una historia independiente. Los videos admitidos son MP4, MOV y WebM (reproducción según el dispositivo); el selector limita la grabación a 30 segundos y el bucket admite hasta 25 MiB por archivo.

Las historias duran **24 horas** y solo las ven el autor y sus amistades confirmadas sin bloqueo bilateral. El anillo verde indica historias pendientes en ese dispositivo. El visor avanza a los cinco segundos para fotos y al terminar un video; tocar los lados retrocede o avanza. El autor puede eliminar una historia. Deslizar el muro para actualizar trae las nuevas.

**Implementación y despliegue:** [visor y creación](../src/components/historias.tsx), [acceso a medios](../src/lib/historias.ts), [migración](../supabase/migrations/20261211001300_historias.sql). En demo se conservan durante la sesión; con Supabase se usa un bucket privado independiente. El vencimiento se comprueba en servidor para cada nueva lectura; una URL ya emitida por la app dura hasta un minuto y nunca más que el tiempo restante. La caducidad de acceso no elimina físicamente el archivo. Antes de producción: habilitar moderación y amistades, aplicar la migración en pruebas, configurar limpieza periódica de objetos vencidos vía Storage y verificar lectura, eliminación, vencimiento y bloqueo con cuentas separadas. Sin la migración la fila no se muestra al usar Supabase. Probar cámara, micrófono y reproducción tanto en iPhone como en Android.

## Guardados privados

La cinta al extremo derecho de la tarjeta guarda o quita el post sin abrir el menú. La flecha junto a Repostear abre **Enviar por privado**: buscá una persona o grupo, seleccionalo y confirmá el envío. En el celular podés arrastrar la hoja desde la manija para ver más destinatarios. El mensaje contiene un enlace, no una copia del contenido.

En **⋯ → Guardar** se guarda la publicación en **Mi perfil → ⚙ Configuración → Guardados**, con las más recientes en guardarse primero. **Quitar de guardados** solo modifica la lista personal. No se copia el contenido: una publicación eliminada o bloqueada deja de aparecer. En modo de prueba la lista queda en el dispositivo; con cuenta en Supabase se recupera del servidor.

**Despliegue pendiente.** La [migración de Guardados](../supabase/migrations/20261211001200_guardados.sql) exige que ya esté activa la política de moderación bilateral. Sin la tabla, el cliente conectado no ofrece la opción. Antes de habilitar en producción, probar con dos cuentas verificadas: guardar dos publicaciones, reintentar, quitar una, abrir el detalle tras reiniciar, comprobar que el autor no puede leer la lista ajena y que bloquear desde cualquiera de las cuentas o borrar el original retira el post. Ver [plan de implementación](plan-funciones-comunidad.md).

La implementación del cliente incluye el envío a chats directos y grupos y la apertura del enlace recibido; si la publicación aún no está cargada, se intenta recuperar antes de abrir el detalle. **Pendiente de probar:** ambos tipos de chat, apertura con publicación cargada/no cargada, publicación borrada o bloqueada y cambio de cuenta mientras carga. Ejecutar también lint, typecheck y pruebas del store antes del despliegue. La pestaña **Parejas** aparece deshabilitada como próximamente y el Mapa ya no ocupa la posición central de navegación. Estos cambios de navegación no completan las futuras etapas de comunidad o viajes: ver el [plan](plan-funciones-comunidad.md) y la [descripción del producto](producto.md).

## Publicar y descubrir

- Escribí hasta 1.000 caracteres. Podés publicar solo texto o acompañarlo con hasta diez fotos de la cámara o galería. Las fotos conservan el orden elegido y se guardan en el bucket privado que también usa el [Market](market-y-fotos.md).
- En el editor del muro y de citas, **Fotos** abre directamente la galería y **Cámara** abre la cámara. Cancelar conserva el borrador. El contador aparece al sumar una foto; con dos o más se marca la portada y se puede cambiar el orden. **Subilo** se habilita cuando hay texto.
- Escribí un hashtag en el texto, por ejemplo `#BuenDía`. Al tocarlo, el muro muestra las publicaciones cargadas con esa etiqueta completa, sin distinguir mayúsculas. «Ver todo el muro» quita el filtro.
- Desde arriba de la lista, deslizá hacia abajo y soltá para actualizar publicaciones, autores y bloqueos. El borrador y el filtro se conservan. Si falla la consulta, la lista anterior sigue visible.

## Fotos y «Me gusta»

Un toque abre la foto a pantalla completa. Dos toques rápidos sobre la foto o el texto dan **Me gusta**; repetirlos no lo quita. Para quitarlo, tocá el botón del corazón. En un repost, la reacción cuenta para la publicación original.

Al activarse, el corazón se rellena de rojo y crece un 18 % antes de volver a su tamaño en 240 ms. Con «Reducir movimiento» solo cambia de color. La tipografía del muro sigue la [guía de identidad visual](identidad-visual.md); el [PR de tipografía](https://github.com/SNLean/MotoYa/pull/64) ya está integrado.

## Opciones de una publicación

El texto propio lleva la letra más grande de la tarjeta. La original citada se reconoce por la línea verde en el margen y su autor. Las acciones quedan al pie; el contador aparece a partir de la primera interacción.

En el muro, **Me gusta**, **Comentar** y **Compartir** ocupan tres zonas táctiles de al menos 48 × 48, con 8 puntos sin acción entre ellas. En una cita, el texto propio queda arriba; la tarjeta inferior se identifica con **Publicación citada** y el nombre del autor original, tanto al escribir como al leer.

**Compartir** abre un panel inferior. **Repostear** comparte la original sin agregar texto. **Citar** abre **Crear publicación**, con el [mismo editor del muro](../src/components/composer.tsx): escribís, podés sumar hashtags y fotos, y ves la original en una tarjeta debajo. **Subilo** publica la cita; volver sin enviarla no publica nada. En la cita, los «Me gusta» y comentarios corresponden a tu publicación. Las migraciones de [citas](../supabase/migrations/20261211001100_citas_del_muro.sql) y [fotos en citas](../supabase/migrations/20261211001130_fotos_en_citas.sql) se aplicaron en producción y se verificaron las restricciones de texto y fotos.

El botón **⋯** abre un panel inferior. El fondo se oscurece en su lugar mientras entra el panel. Tocar fuera o elegir **Cancelar** lo cierra.

| De quién es | Acción | Al confirmar |
| --- | --- | --- |
| Propia | Eliminar | Abre el mismo cartel centrado que en el Market. **Cancelar** conserva la publicación; **Borrar** elimina también sus reposts, comentarios y reacciones. |
| Ajena | Bloquear | Ambas cuentas dejan de ver sus publicaciones y no pueden intercambiar mensajes directos. |
| Ajena | Reportar | Registra el reporte sin mostrarle al autor quién lo hizo. Una misma cuenta no genera dos reportes de la misma publicación. |

**Estado del servidor:** se verificó en producción la aplicación de las migraciones de [fotos](../supabase/migrations/20261211000800_fotos_del_muro.sql) y [eliminación propia](../supabase/migrations/20261211000830_eliminar_publicacion_propia.sql). Las migraciones de [bloqueos](../supabase/migrations/20261211000900_moderacion_del_muro.sql) y [reportes](../supabase/migrations/20261211001000_reportes_publicaciones.sql) están en el repositorio; su despliegue y la prueba con dos cuentas siguen pendientes. Registrar un reporte no implica que exista una pantalla de revisión para moderadores.

## Cómo probarlo en el teléfono

En **Mi perfil → ⚙ → LISTA DE BLOQUEADOS** podés consultar a quién bloqueaste. La lista es privada y de solo lectura: no muestra quién te bloqueó. **Cerrar sesión** queda al pie del mismo menú. La consulta usa la migración de bloqueos indicada arriba.

1. Abrí la app con [Expo Go](desarrollo.md#probar-en-el-teléfono). Publicá dos fotos con `#BuenDía`. Desde otra cuenta, actualizá el muro y tocá la etiqueta.
2. Tocá una foto una vez para ampliarla. Volvé al muro, tocala dos veces y comprobá que el corazón se marque y el contador suba solo una vez.
3. En una publicación propia de prueba, abrí **⋯ → Eliminar**. Cancelá primero y verificá que siga ahí; luego confirmá y actualizá desde la otra cuenta.
4. En un entorno con las migraciones de moderación aplicadas, reportá una publicación ajena. Después bloqueá esa cuenta y verificá desde ambas sesiones que no se vean sus publicaciones ni se puedan mandar mensajes directos.

## Código y referencias

- [Pantalla del muro](../src/app/%28app%29/%28tabs%29/index.tsx), [tarjeta de publicación](../src/components/post-card.tsx), [panel de opciones](../src/components/opciones-de-publicacion.tsx) y [acceso a publicaciones](../src/lib/datos/publicaciones.ts).
- Documentación oficial: [actualizar una lista en React Native](https://reactnative.dev/docs/refreshcontrol), [movimiento reducido en Reanimated](https://docs.swmansion.com/react-native-reanimated/docs/device/useReducedMotion/), [permisos por fila en Supabase](https://supabase.com/docs/guides/database/postgres/row-level-security) y [acceso a fotos privadas](https://supabase.com/docs/guides/storage/security/access-control).
