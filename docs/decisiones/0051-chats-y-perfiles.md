---
area: Comunidad
clase: Decisión
tipo: decision
estado: Aceptada
fecha: 2026-12-16
---
# 0051 — Archivos privados de chat y perfiles de la comunidad

## Contexto

El [chat](../../src/app/%28app%29/chat/%5Bid%5D.tsx) necesita adjuntos duraderos y un acceso al perfil. Los archivos del chat, la foto del perfil y las Historias tienen públicos y vencimientos distintos.

## Decisión

- [Adjuntos](../../supabase/migrations/20261216000200_adjuntos_chat.sql): guardar tipo y ruta junto al mensaje, con autor, conversación y objeto comprobados. Bucket privado `adjuntos-chat` de hasta 20 MiB por archivo. [Enlaces firmados](../../src/lib/datos/adjuntos-chat.ts) por 60 segundos. Al fallar el envío se intenta eliminar el archivo sin mensaje. La purga de cuenta incluye los archivos.
- [Avatar](../../supabase/migrations/20261216000300_fotos_perfil.sql): original y miniatura JPEG por versión en `fotos-perfil`. El cambio compara la versión previa. [Cantidad de amigos](../../supabase/migrations/20261216000100_cantidad_amigos.sql) sin publicar vínculos individuales. El [perfil](../../src/app/%28app%29/usuario/%5Bid%5D.tsx) pagina las publicaciones con las mismas acciones del Muro.
- [Reportes](../../supabase/migrations/20261216000400_reportes_chat.sql): un motivo por miembro y chat, sin copiar conversaciones. El bloqueo usa la acción bilateral existente.
- [Preferencias](../../src/hooks/use-preferencias-chat.ts) por cuenta y dispositivo. Borrar oculta el historial hasta el último mensaje, no elimina el chat de los demás. Silenciar excluye ese chat del contador de la pestaña. No hay notificaciones push de chat.

## Alternativas y consecuencias

Se descartaron las URL públicas y los adjuntos embebidos en el texto. Firmar limita la exposición, pero una URL emitida puede funcionar hasta su vencimiento. Las preferencias locales evitan compartir apodos y marcas de lectura; se pierden al limpiar los datos y no se sincronizan. La bandeja y la galería trabajan sobre los mensajes cargados (hasta 200 por chat al iniciar).

Referencias SDK 58: [audio](https://docs.expo.dev/versions/v58.0.0/sdk/audio/), [archivos](https://docs.expo.dev/versions/v58.0.0/sdk/document-picker/), [cámara y galería](https://docs.expo.dev/versions/v58.0.0/sdk/imagepicker/). Ver [recorrido beta](../pruebas-beta.md) y [registro](../registro-de-cambios.md).
