---
tipo: roadmap
grupo: Etapas
estado: Pendiente
orden: 2
spec: Borrador
---
# Etapa 2 — Fotos

Foto de perfil, de publicaciones y de artículos del market.

## Qué hace

Cada persona puede poner una foto de perfil y sumar fotos a sus publicaciones y a sus artículos del market. Las fotos se sacan con la cámara o se eligen de la galería.

## Casos

- **De dónde salen:** de la galería o de la cámara. Los permisos se piden recién cuando se usan, con un texto que explica para qué.
- **Foto de perfil:** reemplaza las iniciales del avatar, y se puede cambiar o quitar.
- **Publicaciones y artículos:** se les pueden sumar varias fotos. En los artículos, la primera es la portada en la lista del market.
- **Antes de subirlas,** el teléfono las achica (por ejemplo, a 1600 px del lado más largo), las comprime y les saca los metadatos (EXIF), que pueden traer la ubicación GPS de donde se sacó la foto.
- **Dónde se guardan:** en Supabase Storage. Cada persona sube y borra solo en su propia carpeta.
- **Borrados en cadena:** al borrar una publicación, un artículo o la cuenta, se borran sus fotos. No quedan fotos sueltas.
- **Cómo se muestran:** con `expo-image`, que ya está instalado y guarda una copia para no bajarlas cada vez.
- **Sin conexión o con un error al subir,** la app lo avisa y no pierde la publicación.
- **Modo de prueba:** las fotos quedan en el teléfono.

## Fuera de alcance

- Videos.
- Filtros y edición de las fotos, más allá de recortar.

## Datos que toca

- **Storage:** carpetas (*buckets*) para avatares, publicaciones y artículos, con sus políticas.
- **Modelos** (`src/types/models.ts` y [modelo-de-datos.md](../modelo-de-datos.md)):
  - la foto en `PerfilPublico` y en `MiPerfil`;
  - una lista de fotos en `Publicacion` y en `Articulo`.

  Cambia lo que guarda el store, así que hay que subir su `version` y migrar.
- **Dependencias nuevas,** con `npx expo install`: `expo-image-picker` y `expo-image-manipulator`.
- **`app.json`:** sus complementos, con los textos de los permisos en español.
- **Datos personales:** las fotos pueden mostrar caras y la patente de la moto, que la app trata como privada.

## Controles ISO y ley

- **Privacidad:** control 5.34 (privacidad y protección de datos personales) e ISO/IEC 27701. Para minimizar los datos, sin EXIF y con un tamaño reducido. Ley 25.326, art. 4 (datos adecuados y no excesivos).
- **Acceso:** las políticas de Storage son la RLS de las fotos. Control 8.3 (restricción del acceso a la información).
- **Borrado:** control 8.10 (eliminación de la información), sin fotos sueltas.
- **Tiendas:** los permisos de cámara y galería se piden solo al usarlos, y se declaran en sus formularios de privacidad.

## Cómo se prueba

- **Jest:** las funciones puras, como la ruta de cada foto en Storage, el límite de fotos y las validaciones.
- **Pruebas de la base:** las políticas de Storage. Una persona no borra ni reemplaza las fotos de otra.
- **A mano, en Android, iOS y web:**
  - elegir una foto y sacar otra;
  - subirlas;
  - perder la conexión a mitad de la subida;
  - borrar.
- **EXIF:** comprobar que la foto subida ya no tiene la ubicación.

## Preguntas abiertas

- **¿Cuántas fotos se permiten?** Propuesta: hasta 4 por publicación y hasta 6 por artículo.
- **¿Las fotos se ven con una dirección fija o con una dirección firmada que vence?** Una dirección fija es más simple, pero cualquiera que la tenga ve la foto sin sesión.
- **¿Qué se hace con la patente en las fotos de motos?** Se puede avisar que se tape antes de subir, o intentar taparla sola, que es mucho más trabajo.
- **¿Las fotos se pueden denunciar?** Va con la decisión sobre denuncias de la [etapa 1](etapa-1-supabase.md).

Parte de las [etapas del roadmap](../roadmap.md#etapas).
