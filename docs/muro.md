---
area: Comunidad
clase: Guía
---
# Muro de MotoYa

Para marcar el origen o destino sin escribir, tocá **Seleccionar en el mapa** debajo de Trabajo, mantené apretado el lugar y confirmá con **Usar este punto**.

**Revisá tu ruta** muestra el mapa, la distancia y la duración al completar origen y destino. Al adjuntar se usa el mismo recorrido, sin recalcular.

Separá dos dedos para acercar el mapa y juntalos para alejarlo. Arrastrá la línea hacia otra calle. Al soltar, el camino se ajusta a las calles y aparece un punto blanco que podés volver a mover. Los extremos quedan fijos. **Deshacer ajuste** recupera el trazado anterior. El [mapa publicado](mapa-y-ubicacion.md) conserva el recorrido completo sin mostrar las guías como paradas.

En **Inicio → Ruta**, elegí primero el destino en «¿Adónde vas?» y después el origen en «¿De dónde salís?». Podés buscar una dirección, usar Hogar o Trabajo o marcar un punto en el mapa. Si usás un lugar privado, se comparte el punto exacto sin la etiqueta personal. Tocá **Agregar ruta a la publicación**, revisá el trayecto y escribí el texto antes de tocar **Subilo**. Sin texto propio se usa el origen y destino. Podés editar o quitar el recorrido sin perder lo escrito. Para publicar fotos, quitá primero la ruta; para usar Ruta, quitá todas las fotos. Una cita de ruta admite texto, sin fotos.

La [vista aérea](../src/components/mapa/captura-ruta.tsx) encuadra todos los puntos sobre las calles de OpenFreeMap, con origen verde y destino rojo. Si el mapa no carga, se conserva el dibujo del recorrido. El marcador permite volver a la publicación desde **Configuración y actividad → Tus rutas**.

Desde Chats, tocar el nombre y luego **Perfil** abre el [perfil público](../src/app/%28app%29/usuario/%5Bid%5D.tsx). El listado vertical usa [PostCard](../src/components/post-card.tsx): Me gusta, comentarios, citas, reposts, envío privado, guardados y moderación. Las publicaciones históricas consultadas solo para el perfil no se agregan a Inicio. Ver [decisión 0051](decisiones/0051-chats-y-perfiles.md).

El almacenamiento privado de Historias se implementa por separado del muro, las citas y el Market. Para estos últimos sigue vigente el [flujo JPEG](market-y-fotos.md); su pase a WebP en la VPS es una tarea pendiente.

## Notificaciones y amistades en vivo

La [campana de Inicio](../src/components/notificaciones.tsx) avisa al autor cuando otra persona comenta, marca «Me gusta», [repostea o cita](../supabase/migrations/20261211001700_notificar_compartidos.sql). Si se elimina el repost o la cita, [se conserva el aviso](../supabase/migrations/20261211001800_conservar_avisos_compartidos.sql) sin copiar el contenido. Al tocarlo se marca como leído y se muestra «Esta publicación ya no está disponible». La [bandeja](../src/app/%28app%29/notificaciones.tsx) prioriza los avisos sin leer y muestra hasta 100. Los avisos quedan en Supabase; no son notificaciones del sistema con la app cerrada.

En **Chats → Amigos**, [la sincronización](../src/lib/datos/comunidad.ts) vuelve a consultar solicitudes y amistades con los permisos de la cuenta ante cada cambio, al reconectar y al volver al primer plano. [La señal privada](../supabase/schemas/amistades_en_vivo.sql) no publica el par de usuarios. Ver [prueba SQL](../supabase/pruebas/amistades_en_vivo.sql) y [permisos de Realtime](https://supabase.com/docs/guides/realtime/postgres-changes).

**Producción y pruebas realizadas:** [notificaciones (01500)](../supabase/migrations/20261211001500_notificaciones_muro.sql), [amistades (01600)](../supabase/migrations/20261211001600_amistades_en_vivo.sql) y las ampliaciones `01700` y `01800` están aplicadas. El [registro de cambios](registro-de-cambios.md) documenta la ejecución en PostgreSQL aislado de las pruebas de [notificaciones](../supabase/pruebas/notificaciones_muro.sql) y [amistades](../supabase/pruebas/amistades_en_vivo.sql).

**Pendiente en dos teléfonos:** enviar una solicitud, verificar el contador en Chats, aceptar y comprobar que ambos vean la amistad sin recargar. Comentar, dar «Me gusta», repostear y citar desde la segunda cuenta; en la primera abrir los avisos y comprobar a qué publicación llevan. Borrar el repost o la cita y comprobar que el aviso siga visible sin destino. Repetir tras perder y recuperar conexión.

## Historias

Sobre el editor de Inicio, **Tu historia → +** permite elegir una foto o un video de la galería o la cámara, revisar el contenido y compartirlo. Cada archivo es una historia independiente. El [cliente](../src/lib/historias.ts) admite MP4, MOV y WebM de hasta 60 segundos inclusive y 150 MiB antes de la conversión. La VPS produce fotos y miniaturas WebP y videos MP4 de hasta 720p.

Durante **24 horas** las historias son visibles para el autor y sus amistades confirmadas sin bloqueo ni exclusión. El anillo verde indica historias pendientes. Deslizá el muro para actualizar. Al vencerse desaparecen de la fila, pero el autor conserva el contenido y la actividad en **Configuración → Archivo de historias**. Eliminar es distinto de archivar.

**Producción:** las migraciones de [Historias](../supabase/migrations/20261211001300_historias.sql) y [permisos y actividad](../supabase/migrations/20261211001400_historias_beta.sql) están aplicadas. El [servicio privado](../infra/historias/README.md) funciona en la VPS detrás de `/historias`. La app usa `EXPO_PUBLIC_HISTORIAS_URL=https://motosargentina.com` sin `/historias`; conectada a Supabase, oculta la fila si falta el origen. En modo de prueba, los medios quedan en memoria durante la sesión.

Al ver tu historia, deslizá hacia arriba o tocá **Actividad** para consultar quién la vio y quién reaccionó. El visor se pausa. La tuerca abre la misma lista de exclusiones que Configuración. En historias de amigos podés responder por privado o tocar el corazón. El chat conserva el texto; no conserva una copia de la historia.

**Evidencia registrada:** conexión de la VPS a Supabase, rechazo sin autorización y cuatro [pruebas HTTP con FFmpeg](../infra/historias/pruebas.mjs) en Linux. Esas pruebas usan Supabase simulado. El [guion SQL de acceso](../supabase/pruebas/historias.sql) cubre el lado de la base. Falta probar en iPhone y Android la publicación, reproducción, visibilidad para amistades, exclusiones, respuesta por chat, vencimiento, archivo y borrado; quedan pendientes capacidad y respaldo de medios. Ver el [registro de pruebas](pruebas-beta.md) y el código de [creación](../src/components/historias.tsx), [visor](../src/components/visor-historias.tsx), [preferencias](../src/app/%28app%29/ocultar-historias.tsx) y [archivo](../src/app/%28app%29/archivo-historias.tsx).

## Guardados privados

La cinta al extremo derecho de la tarjeta guarda o quita el post sin abrir el menú. La flecha junto a Repostear abre **Enviar por privado**: buscá una persona o grupo, seleccionalo y confirmá el envío. En el celular podés arrastrar la hoja desde la manija para ver más destinatarios. El mensaje contiene un enlace, no una copia del contenido.

En **⋯ → Guardar** se guarda la publicación en **Mi perfil → ⚙ Configuración → Guardados**, con las más recientes en guardarse primero. **Quitar de guardados** solo modifica la lista personal. No se copia el contenido: una publicación eliminada o bloqueada deja de aparecer. En modo de prueba la lista queda en el dispositivo; con cuenta en Supabase se recupera del servidor.

La [migración de Guardados](../supabase/migrations/20261211001200_guardados.sql) se aplicó en producción después de la moderación bilateral. Falta probar con dos cuentas verificadas: guardar dos publicaciones, reintentar, quitar una, abrir el detalle tras reiniciar, comprobar que el autor no puede leer la lista ajena y que bloquear desde cualquiera de las cuentas o borrar el original retira el post. Ver [plan de implementación](plan-funciones-comunidad.md).

El cliente envía a chats directos y grupos y, al abrir el enlace, intenta recuperar la publicación si aún no está cargada. **Pendiente en teléfonos:** ambos tipos de chat, apertura con y sin la publicación cargada, publicación borrada o bloqueada y cambio de cuenta mientras carga. En la beta, Mapa ocupa el centro de la barra; Viajes y Parejas están ocultos.

## Publicar y descubrir

- El editor de publicaciones permite texto de hasta 1.000 caracteres y hasta diez fotos de cámara o galería. Las fotos conservan el orden elegido y se guardan en el bucket privado que también usa el [Market](market-y-fotos.md).
- En el editor del muro y de citas, **Fotos** abre directamente la galería y **Cámara** abre la cámara. Cancelar conserva el borrador. El contador aparece al sumar una foto; con dos o más se marca la portada y se puede cambiar el orden. **Subilo** se habilita cuando hay texto.
- Escribí un hashtag en el texto, por ejemplo `#BuenDía`. Al tocarlo, el muro muestra las publicaciones cargadas con esa etiqueta completa, sin distinguir mayúsculas. «Ver todo el muro» quita el filtro.
- Desde arriba de la lista, deslizá hacia abajo y soltá para actualizar publicaciones, autores y bloqueos. El borrador y el filtro se conservan. Si falla la consulta, la lista anterior sigue visible.

## Requisitos confirmados para la beta

Estos son requisitos de beta, no una descripción de capacidades desplegadas:

- Los videos podrán durar hasta 60 segundos inclusive. Al subirlos al VPS se comprimirán a 720p.
- Las fotos serán WebP.
- Solo el autor podrá consultar quién vio o reaccionó a su historia.
- Las respuestas a historias serán privadas y podrán incluir una miniatura.
- Al vencer una historia, se conservará para el autor en un archivo privado; no se borrará por el vencimiento. El historial de quién la vio también se conservará después de las 24 horas.
- **Ocultar mis historias a…** estará disponible desde la tuerca de Actividad de una historia propia y desde Configuración del perfil. Ambas entradas abrirán la misma lista privada de amigos con buscador y selección múltiple. Al guardar, las personas elegidas perderán acceso a las historias activas y futuras del autor, sin aviso, sin quitar la amistad ni bloquear el chat. Desmarcar a alguien le devolverá el acceso a las historias todavía vigentes si sigue siendo amigo y no hay bloqueo. No se modificará el historial de vistas previas.
- Las respuestas se envían al chat directo. La miniatura requiere los mismos permisos de lectura que el archivo; el mensaje no incorpora una copia. Al vencer la historia, solo su autor mantiene acceso al contenido.
- Texto, menciones, música y stickers quedan para una etapa futura; no forman parte de estos requisitos de beta.

## Implementación actual

La pantalla, tarjeta y acceso a datos actualmente referenciados para el muro son [la pantalla del muro](../src/app/%28app%29/%28tabs%29/index.tsx), [la tarjeta de publicación](../src/components/post-card.tsx) y [el acceso a publicaciones](../src/lib/datos/publicaciones.ts). Las opciones de la publicación están en [opciones-de-publicacion.tsx](../src/components/opciones-de-publicacion.tsx). Estas referencias describen código del repositorio; no implican que exista un despliegue o VPS configurado.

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

**Estado del servidor:** se aplicaron en producción las migraciones de [fotos](../supabase/migrations/20261211000800_fotos_del_muro.sql), [eliminación propia](../supabase/migrations/20261211000830_eliminar_publicacion_propia.sql), [bloqueos](../supabase/migrations/20261211000900_moderacion_del_muro.sql) y [reportes](../supabase/migrations/20261211001000_reportes_publicaciones.sql). Falta la prueba con dos cuentas. Registrar un reporte no implica que exista una pantalla de revisión para moderadores.

## Validación pendiente en teléfonos

En **Mi perfil → ⚙ → LISTA DE BLOQUEADOS** podés consultar a quién bloqueaste. La lista es privada y de solo lectura: no muestra quién te bloqueó. **Cerrar sesión** queda al pie del mismo menú. La consulta usa la migración de bloqueos indicada arriba.

1. Abrí la app con [Expo Go](desarrollo.md#probar-en-el-teléfono). Publicá dos fotos con `#BuenDía`. Desde otra cuenta, actualizá el muro y tocá la etiqueta.
2. Tocá una foto una vez para ampliarla. Volvé al muro, tocala dos veces y comprobá que el corazón se marque y el contador suba solo una vez.
3. En una publicación propia de prueba, abrí **⋯ → Eliminar**. Cancelá primero y verificá que siga ahí; luego confirmá y actualizá desde la otra cuenta.
4. En un entorno con las migraciones de moderación aplicadas, reportá una publicación ajena. Después bloqueá esa cuenta y verificá desde ambas sesiones que no se vean sus publicaciones ni se puedan mandar mensajes directos.

## Código y referencias

- [Pantalla del muro](../src/app/%28app%29/%28tabs%29/index.tsx), [tarjeta de publicación](../src/components/post-card.tsx), [panel de opciones](../src/components/opciones-de-publicacion.tsx) y [acceso a publicaciones](../src/lib/datos/publicaciones.ts).
- Documentación oficial: [actualizar una lista en React Native](https://reactnative.dev/docs/refreshcontrol), [movimiento reducido en Reanimated](https://docs.swmansion.com/react-native-reanimated/docs/device/useReducedMotion/), [permisos por fila en Supabase](https://supabase.com/docs/guides/database/postgres/row-level-security) y [acceso a fotos privadas](https://supabase.com/docs/guides/storage/security/access-control).
