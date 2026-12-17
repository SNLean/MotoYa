---
area: Comunidad
clase: Guía
---
# Market: fotos de los artículos

Quien vende sube fotos de lo que vende: de la galería del teléfono o sacándolas con la cámara. Las ordena, y la primera es la portada que se ve en la grilla del Market. Para publicar hace falta al menos una foto, y se pueden subir hasta 10. Ver la [decisión 0025](decisiones/0025-fotos-de-articulos-en-el-telefono.md).

## Cómo se usa

En [Marketplace](../src/app/%28app%29/%28tabs%29/market.tsx), la grilla muestra dos [tarjetas](../src/components/articulo-card.tsx) por fila, con portada cuadrada, precio, estado, ubicación y antigüedad. El corazón guarda [favoritos por cuenta en este dispositivo](../src/hooks/use-favoritos-market.ts); la tienda muestra las publicaciones propias.

Los [filtros](../src/lib/filtrar-market.ts) combinan categoría, texto, ubicación declarada y estado, con orden por fecha o precio. Cascos busca «casco» o «cascos» en el título sin cambiar las categorías de venta. Ubicación compara texto, sin GPS ni cálculo de distancia. La [ilustración](../src/components/market-vacio.tsx) distingue el catálogo vacío, las búsquedas sin resultados y la falta de favoritos mediante mensajes específicos.

En *Vender algo*, arriba de todo, está la sección **Fotos**:

- **Galería** abre el selector de fotos del sistema. Se pueden elegir varias de una vez, en el orden en que se tocan, hasta completar las 10.
- **Cámara** abre la cámara para sacar una foto. La primera vez el teléfono pide permiso; si se niega, aparece el aviso y el botón *Abrir ajustes*.
- Cada foto muestra abajo tres botones: mover a la izquierda, sacar y mover a la derecha. La primera lleva la etiqueta lima **Portada**.
- Si se toca *Subilo* sin fotos, aparece «Sumá al menos una foto.» debajo de los botones, y se borra en cuanto se suma una.

En el Market, cada tarjeta muestra la portada. En el detalle del artículo las fotos se pasan deslizando de costado, con un contador «1 / 3». Al tocar una foto se abre **a pantalla completa** sobre fondo negro, en esa misma foto: se pasan deslizando el dedo, en iOS se acercan con dos dedos (hasta 3 veces), y se cierra **deslizando hacia abajo** (la foto sigue al dedo y el fondo se aclara; si se suelta antes de bajarla unos 120 puntos, o sin un movimiento rápido hacia abajo, vuelve a su lugar), con la cruz de arriba o con el botón «atrás» de Android. Con una foto acercada, arrastrar mueve la foto y no cierra. Los artículos de prueba (`crearSemilla`) no tienen fotos y siguen mostrando el ícono de su categoría.

## Mis artículos y vendidos

- En *Perfil › Mis publicaciones* hay un selector **Muro / Market**. En *Market* están tus artículos, en grilla como en el Market, con la cantidad en el selector. Sin artículos, aparece *Vender algo*.
- En el detalle de un artículo tuyo están **Editar** y **Marcar como vendido**.
- **Editar** abre el mismo formulario de *Vender algo* (`/vender?id=<artículo>`), titulado *Editar artículo*, con los datos y las fotos cargados: se puede cambiar todo, también sumar, sacar y reordenar fotos (sigue haciendo falta al menos una). *Guardar cambios* vuelve al detalle. Las fotos que se sacaron se borran del teléfono recién al guardar; si se sale sin guardar, no cambia nada. Un artículo vendido o ajeno no se puede editar (el formulario muestra «Este artículo ya no se puede editar»).
- **Rebajas:** si al editar se **baja** el precio, el artículo guarda el precio anterior (`precioAnterior`) y se muestra el nuevo en rojo (`rebaja`) con el anterior tachado al lado, en el Market, en tu perfil y en el detalle (`PrecioArticulo`). Si se baja varias veces, el tachado es el precio más alto que tuvo. Si se vuelve a subir hasta ese precio o más, la rebaja desaparece. Reglas puras en `src/lib/rebaja.ts`, con pruebas. Los lectores de pantalla leen «Rebajado: antes $ X, ahora $ Y».
- **Borrar:** en el detalle de un artículo tuyo, vendido o no, arriba a la derecha hay un tacho rojo (`danger`, porque borra). Abre el cartel «¿Borrar este artículo?» («Se borra del Market con sus fotos. No se puede deshacer.») con *Cancelar* y *Borrar*; tocar afuera o el botón atrás de Android cancela. Al confirmar, el artículo sale del Market (`borrarArticulo`, solo el vendedor), sus fotos se borran del teléfono (`borrarFotos`) y se vuelve a la pantalla anterior. El cartel es la pieza `Confirmacion` (`src/components/ui/confirmacion.tsx`), un `Modal` propio porque `Alert.alert` no muestra nada en la web.
- **Marcar como vendido** vibra al tocarlo. Desde ahí el artículo lleva la etiqueta lima **Vendido** en el Market, en tu perfil y en el detalle, y abajo dice a qué hora desaparece, con **No se vendió** para deshacerlo.
- Quien mira un artículo vendido ve «Este artículo ya se vendió.» en lugar de *Contactar al vendedor*.
- **A los 10 minutos** el artículo se borra del todo, con sus fotos del teléfono (`borrarFotos`). Lo hace `useLimpiezaDeVendidos` (`src/hooks/`), montado en `(app)/_layout.tsx`: al abrir la app borra los que vencieron mientras estaba cerrada y, con la app abierta, espera justo hasta el próximo vencimiento (no revisa cada tantos segundos).
- Las reglas puras están en `src/lib/vendidos.ts`, con pruebas.

## Qué pasa con cada foto

1. **Se elige o se saca** con `expo-image-picker` (oficial de Expo, viene en Expo Go). En la galería no hace falta permiso: el selector del sistema solo le da a la app las fotos elegidas.
2. **Se achica y se vuelve a codificar** en JPEG con `expo-image-manipulator`: el lado más largo queda en 1600 px (800 px en la web) y la calidad en 0,8 (0,6 en la web). Así pesa menos y **pierde los metadatos EXIF**, que pueden traer la ubicación donde se sacó la foto. Mientras se arma el artículo, la foto queda en la caché de la app.
3. **Al publicar**, `guardarFotos` la copia a la carpeta `fotos-articulos/` de la app (`expo-file-system`) y el artículo la anota como `motoya-foto:<archivo>.jpg`, no con la ruta `file://` completa: en iOS la carpeta de la app cambia de ruta cuando se actualiza. `uriDeFoto` arma la ruta para mostrarla.
4. **En la web** no hay carpeta propia: la foto se guarda entera como `data:image/jpeg;base64,…` dentro del estado, en `localStorage`. Por eso va más chica.
5. **Al cerrar sesión**, `borrarFotosGuardadas` borra la carpeta `fotos-articulos/`: las fotos son datos de esa cuenta.

**Con Supabase** ([decisión 0028](decisiones/0028-datos-de-la-comunidad-en-supabase.md)), el paso 3 cambia: `guardarFotos` sube cada foto (ya recodificada y sin EXIF: sale del teléfono así) al bucket privado `fotos-articulos`, en la carpeta de quien vende (`<cuenta>/<archivo>.jpg`), y el artículo la anota como `motoya-servidor:<ruta>`. Se ven solo con sesión: `src/lib/datos/market.ts` pide direcciones firmadas que duran 12 horas (al cargar el Market, que se repite al volver a la app, y al subir), y `uriDeFoto` las usa. `borrarFotos` borra también las subidas (solo las propias: la base no deja otras) y al cerrar sesión se olvidan las direcciones firmadas. El artículo va a la tabla `articulos` (`supabase/schemas/market.sql`).

En modo de prueba las fotos, como el resto del Market, **solo están en este teléfono**.

## Archivos

| Archivo | Qué hace |
| --- | --- |
| `src/lib/fotos.ts` | Reglas puras: `MIN_FOTOS` (1), `MAX_FOTOS` (10), portada, sumar sin repetir, sacar, mover, `validarFotos` y la referencia `motoya-foto:`. Probadas en `src/lib/__tests__/fotos.test.ts`. |
| `src/lib/fotos-del-telefono.ts` | Galería, cámara (con su permiso), achicar y recodificar, guardar (en la carpeta de la app o, con Supabase, en Storage), mostrar y borrar. Sus errores son `ErrorFotos`. |
| `src/lib/datos/market.ts` | Con Supabase: los artículos de la tabla `articulos`, subir y borrar fotos del bucket `fotos-articulos` y sus direcciones firmadas. Probado en `src/lib/datos/__tests__/market.test.ts`. |
| `src/components/selector-de-fotos.tsx` | La sección *Fotos* del formulario. |
| `src/components/galeria-de-fotos.tsx` | Las fotos del detalle del artículo, deslizando de costado. Al tocar una abre el visor. |
| `src/components/visor-de-fotos.tsx` | `VisorDeFotos`: las fotos a pantalla completa, en un `Modal`, deslizando de costado; en iOS cada foto es un `ScrollView` con `maximumZoomScale` para acercarla con dos dedos. Deslizar hacia abajo para cerrar es un `usePanGesture` de `react-native-gesture-handler` con Reanimated, como la hoja del mapa; como el `Modal` se dibuja fuera del resto de la app, lleva su propio `GestureHandlerRootView`. |
| `src/components/articulo-card.tsx` | `FotoArticulo` muestra la foto con `expo-image` o, sin foto, el ícono de la categoría. |
| `src/store/app-store.ts` | `publicarArticulo` no publica sin al menos una foto ni con más de 10. `editarArticulo`, `borrarArticulo`, `marcarVendido`, `desmarcarVendido` y `quitarVendidos`. |
| `src/lib/rebaja.ts` | Qué precio anterior queda al cambiar el precio y si hay rebaja para mostrar. |
| `src/components/ui/confirmacion.tsx` | `Confirmacion`: cartel para confirmar una acción que borra, con *Cancelar* y el botón rojo. |
| `src/components/precio-articulo.tsx` | `PrecioArticulo`: el precio, o rebajado (nuevo en rojo y anterior tachado). |
| `src/lib/vendidos.ts` | Los 10 minutos a la vista de un vendido (`VENDIDO_A_LA_VISTA_MS`), cuándo vence y el próximo vencimiento. |
| `src/hooks/use-limpieza-de-vendidos.ts` | Saca los vendidos vencidos y borra las fotos de los propios; con Supabase, borra también los propios de la base. |

## Pendiente

- **Vendidos con el teléfono cerrado:** con Supabase, pasados los 10 minutos la base ya no se los muestra a nadie más que a quien vende, pero la fila y sus fotos se borran recién cuando su app vuelve a abrirse. Falta que lo borre el servidor (una tarea programada que borre la fila y las fotos de Storage).
- **Fotos de una cuenta borrada:** al borrarse una cuenta se borran sus artículos (en cascada), pero no sus fotos de Storage; va con [borrar la cuenta](roadmap/borrar-la-cuenta.md).
- **Fotos subidas de un artículo que no se llegó a guardar:** si la subida o el guardado fallan a mitad de camino, alguna foto puede quedar en la carpeta de Storage de quien vende.
- **Fotos de un artículo que no se llegó a publicar:** si la copia falla a mitad de camino, alguna puede quedar en `fotos-articulos/` hasta cerrar sesión.
- **Web:** `localStorage` tiene un límite de unos 5 MB para todo el estado. Con muchas fotos reales se puede llenar; la web es solo de prueba y se resuelve al subirlas al servidor.
- **Acercar con dos dedos en Android y en la web:** por ahora solo en iOS (lo da el `ScrollView` del sistema). En Android haría falta un gesto propio con `react-native-gesture-handler`.
- **La patente en la foto:** la patente es un dato privado del perfil ([modelo de datos](modelo-de-datos.md)), pero en la foto de una moto puede verse. Falta sugerir que se tape antes de publicar.
- **Formato y destino:** validar la transición a WebP privado en la VPS, conservando lectura de artículos anteriores. Ver [etapa de fotos](roadmap/etapa-2-fotos.md).
