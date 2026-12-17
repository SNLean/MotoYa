---
area: Comunidad
clase: Decisión
tipo: decision
estado: Aceptada
fecha: 2026-12-09
---
# 0025 — Fotos de los artículos: primero en el teléfono, sin EXIF

## Contexto

El dueño pidió que quien vende en el Market pueda subir varias fotos de su artículo, de la galería o con la cámara, ordenarlas, con la primera como portada y al menos una obligatoria. El Market todavía guarda todo en el teléfono (Supabase solo tiene las cuentas y los perfiles), y la subida de fotos al servidor estaba prevista para la [etapa 2](../roadmap/etapa-2-fotos.md).

## Decisión

Las fotos se suman ya, guardadas en el teléfono como el resto del Market, con módulos oficiales de Expo que vienen en Expo Go: `expo-image-picker` (galería y cámara), `expo-image-manipulator` (achicar y recodificar en JPEG, lo que quita los metadatos EXIF, entre ellos la ubicación) y `expo-file-system` (copiarlas a la carpeta de la app y borrarlas al cerrar sesión). El artículo guarda `fotos: string[]` en orden; la primera es la portada. Las guardadas se anotan como `motoya-foto:<archivo>`, porque en iOS la ruta de la carpeta de la app cambia al actualizarla. En la web van como `data:` dentro del estado.

## Consecuencias

- El formulario y la grilla ya funcionan con fotos; al pasar el Market a Supabase solo cambia dónde se guardan (Storage) y `fotos` pasa a tener direcciones del servidor. Hecho con la [decisión 0028](0028-datos-de-la-comunidad-en-supabase.md): con Supabase van al bucket privado `fotos-articulos`; sin Supabase, siguen en el teléfono.
- El estado guardado pasa a la versión 3: `migrarEstado` deja sin fotos (`[]`) los artículos guardados antes, sin borrar nada más.
- Se quita el EXIF antes de guardar, así ninguna foto lleva la ubicación de quien vende (ISO/IEC 27701, minimizar datos personales; control 5.34 de ISO/IEC 27001).
- Las fotos solo existen en ese teléfono hasta la etapa de fotos; en la web ocupan `localStorage`, que tiene poco lugar. Ver [market-y-fotos.md](../market-y-fotos.md#pendiente).
- Suma permisos: la cámara (con su texto en `app.json`) y, en iOS, el texto del acceso a fotos. El micrófono queda bloqueado: no se graban videos.
