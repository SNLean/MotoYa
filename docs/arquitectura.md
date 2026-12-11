# Arquitectura

## Tecnología

- **Expo SDK 58** con React Native 0.88, React 19 y TypeScript estricto: un solo código para Android, iOS y web.
- **Expo Router** para la navegación: cada archivo de `src/app/` es una pantalla.
- **Zustand** para el estado, guardado en el teléfono con **AsyncStorage**, salvo el perfil propio, que va a **expo-secure-store**. La sesión de Supabase se guarda cifrada con **expo-crypto**, que también da el SHA-256 y los números aleatorios del PKCE en el teléfono ([decisión 0012](decisiones/0012-webcrypto-con-expo-crypto-para-pkce.md)).
- **Supabase** (`@supabase/supabase-js`) para las cuentas: registro, ingreso con mail o Google y el perfil. Ver [cuentas-y-login.md](cuentas-y-login.md).
- **expo-symbols** para los íconos (SF Symbols en iOS, Material Symbols en Android y web).
- **Mapa propio** para la pestaña Mapa: **MapLibre** (`maplibre-gl`) dentro de un componente DOM de Expo, el mismo en el teléfono y en la web, con un estilo nuestro sobre las calles abiertas de **OpenFreeMap** (datos de OpenStreetMap). **expo-location** da la ubicación y el buscador de direcciones del sistema, y la ruta en moto la pide una **función de Supabase** (`calcular-ruta`) a **Stadia Maps** o al **Valhalla propio** de MotoYa Maps, según un interruptor (Valhalla, perfil de moto). La misma función calcula el precio sugerido de los pedidos. Ver [mapa-y-ubicacion.md](mapa-y-ubicacion.md), [motoya-maps.md](motoya-maps.md) y las decisiones [0016](decisiones/0016-mapa-propio-con-maplibre.md) y [0019](decisiones/0019-motoya-maps-por-etapas.md).
- **expo-font** para la letra (Archivo, con los archivos en `assets/fonts/`), **Reanimated** para el movimiento y **expo-haptics** para la vibración.
- **expo-widgets** para la isla dinámica del iPhone (una Live Activity dibujada con las piezas de SwiftUI de `@expo/ui`). No funciona en Expo Go: se ve con la app de prueba propia ([decisión 0014](decisiones/0014-isla-dinamica-con-expo-widgets.md)).
- Pruebas con **Jest** (`jest-expo`), estilo con **ESLint** y **Prettier**.
- Experimentos activados en `app.json`: rutas tipadas (`typedRoutes`) y React Compiler.

Las carpetas `ios/` y `android/` no se escriben a mano: Expo las genera. Lo nativo se configura en `app.json`.

## Estructura de carpetas

```
src/
  app/                    Pantallas (rutas de Expo Router)
    (auth)/               Bienvenida, registro, ingresar, "revisá tu mail" y recuperar la contraseña (sin sesión)
    completar-perfil      Datos que faltan después de entrar con Google
    nueva-contrasena      Elegir la contraseña nueva después del enlace de recuperación
    verificar-codigo      Poner el código que llega por mail, en cada sesión nueva
    auth-callback         Regreso desde Google o desde un enlace del mail (confirmación o recuperación)
    (app)/(tabs)/         Pestañas: Inicio, Market, Parejas (deshabilitada), Mapa (centrado), Viajes, Chats, Perfil
    (app)/usuario/[id]    Perfil de otra persona
    (app)/publicacion/[id] Publicación con comentarios
    (app)/articulo/[id]   Artículo del market
    (app)/chat/[id]       Conversación (directa o grupo; los enlaces compartidos abren la publicación)
    (app)/configuracion   Configuración y actividad, incluida la Lista de bloqueados y el acceso a Guardados
    (app)/guardados       Publicaciones guardadas, privadas por cuenta
    (app)/enviar-publicacion  Hoja para compartir una publicación por mensaje privado
    (app)/vender, nuevo-grupo, editar-moto   Formularios en ventana modal
  components/             Componentes de pantalla (tarjetas, formularios)
    ui/                   Piezas base: botón, campo de texto, opción, chip, avatar, íconos
    logotipo.tsx          El logotipo «motoya», escrito con la letra de la marca
    boton-mapa.tsx        El círculo de la pestaña Mapa, en el medio de la barra
    mapa/                 Mapa (teléfono y web), la hoja de abajo, «¿Adónde vas?» y el panel del destino
    sugerir-precio.tsx    «Calcular precio sugerido» del formulario de pedidos
  constants/theme.ts      Colores (claro y oscuro), cortes de letra (Fuentes) y espaciados
  constants/movimiento.ts Curva y animaciones de entrada y salida
  hooks/                  Tema, esquema de color, el achique al tocar (use-presion), la ubicación (use-ubicacion) y la isla del viaje en curso (use-viaje-en-la-isla)
  data/semilla.ts         Datos de prueba de la comunidad
  data/motos.ts           Marcas y modelos que se sugieren al cargar una moto
  lib/                    Validaciones, formatos, sugerencias, cliente de Supabase, cuenta, sesión, almacenamiento, vibración, viaje en curso, precio sugerido, fotos de los artículos, y destino, direcciones, ruta, estilo y toque largo del mapa
  store/app-store.ts      Estado de la app y todas las acciones
  types/models.ts         Modelo de datos (pensado para las tablas de Supabase)
  widgets/viaje-en-curso.tsx  La isla dinámica del iPhone (Live Activity), que se compila aparte
assets/
  fonts/                  Los cinco cortes de Archivo y su licencia (OFL.txt)
  images/, expo.icon/     Íconos y pantalla de carga, generados con `npm run iconos`
  marca/                  El ícono en SVG, para usar fuera de la app
scripts/                  Revisión de la documentación, generador de íconos y comparación de rutas (Stadia y el Valhalla propio)
supabase/
  schemas/                Tablas de Supabase (perfiles.sql, perfiles_publicos.sql), siempre completas
  migrations/             Cambios a las tablas para proyectos que ya las tienen; se aplican a mano (docs/cuentas-y-login.md)
  pruebas/                Pruebas de RLS para correr a mano en el SQL Editor del proyecto de prueba; terminan en rollback
  functions/calcular-ruta/ Función que pide la ruta en moto a Stadia Maps o al Valhalla propio y calcula el precio sugerido (Deno)
infra/valhalla/           Servidor de rutas propio: Valhalla detrás de Caddy, con Docker Compose (docs/motoya-maps.md)
```

## Navegación

La raíz (`src/app/_layout.tsx`) mantiene la pantalla de inicio hasta que se cargan los datos guardados en el teléfono. Con Supabase también espera a saber si hay sesión. Después muestra lo que corresponde al estado de la sesión (`useSesion` en `src/lib/sesion.ts`). Cada aviso de Supabase pasa por `procesar()`, que elige el estado nuevo. La única excepción es la renovación del token, que no cambia nada. Los tres rombos del diagrama son las preguntas que hace `procesar()`, en orden. Primero mira si hay sesión y si vino del enlace de recuperación. Después, si la sesión ya puso el código del mail ([decisión 0029](decisiones/0029-codigo-por-mail-con-la-base-como-guardia.md)). Por último busca el perfil.

```mermaid
stateDiagram-v2
    state "cargando" as cargando
    state "sin-sesion" as sinSesion
    state "completar-perfil" as completarPerfil
    state "nueva-contrasena" as nuevaContrasena
    state "verificar-codigo" as verificarCodigo
    state "error" as errorSesion
    state "lista" as lista
    state haySesion <<choice>>
    state hayCodigo <<choice>>
    state hayPerfil <<choice>>

    [*] --> cargando: abre la app
    cargando --> haySesion: primer aviso de Supabase
    sinSesion --> haySesion: ingresa
    errorSesion --> cargando: Reintentar

    haySesion --> sinSesion: no hay sesión
    haySesion --> nuevaContrasena: vino del enlace de recuperación
    haySesion --> hayCodigo: hay sesión
    nuevaContrasena --> hayCodigo: guarda la contraseña
    hayCodigo --> verificarCodigo: la sesión no puso el código
    hayCodigo --> hayPerfil: ya lo puso
    verificarCodigo --> hayPerfil: pone el código
    verificarCodigo --> sinSesion: Salir

    hayPerfil --> lista: hay perfil, se creó o ya estaba en el teléfono
    hayPerfil --> completarPerfil: sin perfil o DNI repetido
    hayPerfil --> errorSesion: no se pudo cargar

    completarPerfil --> lista: guarda el perfil
    lista --> sinSesion: Cerrar sesión
    completarPerfil --> sinSesion: Usar otra cuenta
    nuevaContrasena --> sinSesion: Cancelar
    errorSesion --> sinSesion: Cerrar sesión
```

| Estado | Qué se ve |
| --- | --- |
| `cargando` | La pantalla de inicio. |
| `sin-sesion` | `(auth)`: bienvenida, registro, ingresar, "revisá tu mail" y recuperar la contraseña. |
| `completar-perfil` | *Completá tu perfil*. |
| `nueva-contrasena` | *Elegí una contraseña nueva*. |
| `verificar-codigo` | *Poné el código del mail*: al abrirse manda un código; *Mandar otro código* y *Salir*. |
| `error` | *No pudimos entrar* (`ErrorDeSesion`, fuera de la navegación), con *Reintentar* y *Cerrar sesión*. |
| `lista` | `(app)`: pestañas, pantallas de detalle y formularios modales. |

Los botones de salida (*Cerrar sesión*, *Usar otra cuenta*, *Cancelar*) cierran la sesión de Supabase. El aviso que llega después pasa por `procesar()` y termina en `sin-sesion`. Qué pasa en cada caso (perfil creado con los datos del registro, sin conexión, DNI repetido) está en [cuentas-y-login.md](cuentas-y-login.md#qué-pasa-al-entrar).

En modo de prueba no hay estados de sesión: con un perfil en el teléfono (`yo !== null`) se ve `(app)` y, si no, `(auth)`.

- La raíz usa `Stack.Protected` y le da a cada grupo una condición sacada de esos estados. Ingresar o cerrar sesión cambia la condición y la app salta sola al grupo que corresponde.
- Cada `Stack.Protected` lleva `redirectTo` hacia `completar-perfil`, `nueva-contrasena` o `verificar-codigo` cuando toca alguna de esas pantallas. Sin eso, Expo Router manda a la primera pantalla libre ordenada por largo del nombre, que es `auth-callback`; esa vuelve a mandar a `/` y la navegación se repite sin fin. Para entrar a la app o volver a la bienvenida no hace falta: el grupo que queda libre va primero.
- `(app)` es una pila que contiene las pestañas y, encima, las pantallas de detalle (`usuario`, `publicacion`, `articulo`, `chat`) y los formularios modales (`vender`, `nuevo-grupo`, `editar-moto`).

## Estado de la app

Un único store de Zustand en `src/store/app-store.ts`:

- Guarda el perfil propio (`yo`) y todos los datos de la comunidad: usuarios, publicaciones, artículos, chats, amigos, solicitudes y pedidos.
- Contiene **todas** las acciones que modifican datos (publicar, comentar, aceptar un pedido, etc.). Las pantallas no modifican datos por su cuenta.
- Se guarda en el teléfono con AsyncStorage bajo la clave `motoya`, versión `4`. `migrarEstado` (en el mismo archivo, con pruebas) lleva lo guardado a la forma actual, paso por paso: la v2 trajo nombre completo, teléfono y mail (los perfiles de la v1 se descartan); la v3, las `fotos` de los artículos (los guardados antes quedan sin fotos), y la v4, la aceptación de la política y los términos en el perfil propio (`terminos`; los perfiles guardados antes quedan en `null`, sin inventar una aceptación). Si cambia la forma de los datos guardados, hay que subir la versión y sumar el paso a `migrarEstado`.
- El perfil propio (`yo`, con DNI, teléfono, mail y patente) **no** va a AsyncStorage. `src/lib/almacenamiento.ts` lo separa al guardar y lo vuelve a juntar al cargar:
  - En el teléfono va a `expo-secure-store` (clave `motoya.perfil`).
  - En la web va a `sessionStorage`.
  - En AsyncStorage queda `yo: null` y el id del perfil (`perfilId`); si al cargar no coinciden, no hay sesión.
  - Ver [decisiones/0008-perfil-en-almacenamiento-seguro.md](decisiones/0008-perfil-en-almacenamiento-seguro.md).
- La sesión de Supabase tampoco vive en este store. En el teléfono, `src/lib/supabase.ts` la guarda con `almacenamientoDeSesion` (del mismo archivo):
  - Se cifra con AES-256-GCM y va a AsyncStorage con el prefijo `cifrado-v1:`.
  - La clave está en `expo-secure-store` (`motoya.clave-sesion`).
  - En la web va sin cifrar a `localStorage`.
- Al registrarse o ingresar (`registrar` en modo de prueba, `iniciarSesion` con Supabase) se carga una comunidad de prueba (`src/data/semilla.ts`) con fechas relativas al momento del registro.
- Sin sesión, las acciones no hacen nada (o dan error las que tienen que devolver un id).
- Con Supabase, los perfiles públicos de la comunidad, las amistades, las publicaciones, el Market, los pedidos y los chats vienen de la base: `useCargaDeLaComunidad` (montado en `(app)/_layout.tsx`) llama a `cargarComunidad()` (`src/lib/datos/comunidad.ts`) al entrar y cada vez que la app vuelve al frente, y las acciones `recibirUsuarios`, `recibirAmistades`, `recibirPublicaciones`, `recibirArticulos`, `recibirPedidos` y `recibirChats` los ponen en el store. Mientras la app está abierta, el mismo hook escucha por Realtime los mensajes nuevos de los chats propios (`escucharMensajes`) y `recibirMensaje` los suma sin repetir; si llega uno de un chat que no estaba, se recargan los chats. Si la carga falla, queda lo que había. Una cuenta nueva arranca, con Supabase, sin nada de la semilla (`semillaDeLaCuenta`), y nada de la comunidad se guarda en el teléfono. Las acciones de esos temas (`enviarSolicitud`, `aceptarSolicitud`, `eliminarSolicitud`, `eliminarAmigo`, `publicar`, `alternarMeGusta`, `comentar`, `compartir`, `publicarArticulo`, `editarArticulo`, `marcarVendido`, `desmarcarVendido`, `borrarArticulo`, `crearPedido`, `cancelarPedido`, `aceptarPedido`, `terminarPedido`, `abrirChatDirecto`, `enviarMensaje` y `crearGrupo`) son `async`: con Supabase escriben primero en la base y, si falla, el store no cambia y rechazan con un `ErrorDatos` (`src/lib/datos/error.ts`). Las pantallas las llaman con `conAviso` (`src/lib/avisos.ts`) o con `avisarError` cuando esperan el resultado (el campo de publicar no se vacía hasta que se guardó; `MessageBar` devuelve el texto a la barra si el envío falla), que muestra el error en `AvisoDeError` (`src/components/aviso-de-error.tsx`, arriba de la pantalla, montado en `(app)/_layout.tsx`; se va solo a los 5 s o al tocarlo). Sin Supabase hacen lo mismo que antes. Con Supabase, `estadoParaGuardar` (en `partialize`) deja en el teléfono solo la cuenta propia. Las llamadas a Supabase de cada tema van en `src/lib/datos/` ([decisión 0028](decisiones/0028-datos-de-la-comunidad-en-supabase.md)).
- Exporta hooks derivados: `usePerfil(id)`, `useRelacion(personaId)` y `useHidratado()`.
- La sesión de Supabase **no** vive en este store: la guarda Supabase y la sigue `src/lib/sesion.ts`, que al entrar copia el perfil en `yo`.

Con Supabase, este store pasa a ser una caché de lo que está en la base: se carga al entrar y sus acciones escriben primero en Supabase, tema por tema ([decisión 0028](decisiones/0028-datos-de-la-comunidad-en-supabase.md)). Antes era la única fuente de los datos ([decisión 0002](decisiones/0002-estado-local-con-zustand.md)); en modo de prueba lo sigue siendo.

## Interfaz

- Cómo se ve y cómo habla la app (ícono, logotipo, colores, letra, piezas, movimiento y tono) está en [identidad-visual.md](identidad-visual.md), y por qué se eligió así en la [decisión 0011](decisiones/0011-identidad-visual-el-saludo.md).
- Estilos con `StyleSheet` y colores del hook `useTheme()`, que lee la paleta clara u oscura de `src/constants/theme.ts` según el teléfono. El color principal es el verde taller (`#0F6B45` en claro, `#47C58C` en oscuro) y el de acento, el lima chaleco (`accent`).
- La letra es Archivo, en cinco cortes que nombra la constante `Fuentes` del mismo archivo. El diseño raíz los carga antes de sacar la pantalla de carga; si fallan, sigue con la letra del sistema. Los textos van con `ThemedText` y el logotipo con `Logotipo` (`src/components/logotipo.tsx`).
- Las piezas base viven en `src/components/ui/`. El botón, el chip y la opción se achican al tocarlos (`src/hooks/use-presion.ts`); el «me gusta» y aceptar un pedido vibran (`src/lib/vibracion.ts`).
- Las animaciones usan Reanimated: transiciones de estilo (`transitionProperty`, armadas con `css.create`) para lo que cambia de estado, como el borde de una opción o la barra de los pasos, y animaciones de entrada y salida (`entering`, `exiting`) para lo que aparece o se va, como cada paso del registro o los datos de la moto. Las de entrada y salida y la curva están en `src/constants/movimiento.ts`.
- «¿Tenés moto?» es una sola pieza (`src/components/pregunta-moto.tsx`) que usan el registro, `completar-perfil` y `editar-moto`; los campos de la moto, con las sugerencias de marca y modelo, están en `src/components/moto-form.tsx`.
- Los íconos se usan por nombre a través de `src/components/ui/icon.tsx`. Para un ícono nuevo se agrega el par iOS/Android a ese mapa.
- Las fotos de los artículos se eligen en `SelectorDeFotos` (`src/components/selector-de-fotos.tsx`) y se ven en `GaleriaDeFotos` (`src/components/galeria-de-fotos.tsx`), que al tocar una abre `VisorDeFotos` a pantalla completa (`src/components/visor-de-fotos.tsx`), y en `FotoArticulo`; las reglas puras están en `src/lib/fotos.ts` y la galería, la cámara y los archivos en `src/lib/fotos-del-telefono.ts`. Ver [market-y-fotos.md](market-y-fotos.md). Los vendidos se borran a los 10 minutos con `useLimpiezaDeVendidos` (`src/hooks/use-limpieza-de-vendidos.ts`), que monta `(app)/_layout.tsx`.
- La barra de pestañas usa su botón de serie, salvo la pestaña Mapa: su `tabBarButton` es `BotonMapa` (`src/components/boton-mapa.tsx`), el círculo que sobresale en el medio.
- Los gestos que sigue el dedo (por ahora, arrastrar la hoja del mapa) usan react-native-gesture-handler con Reanimated, en el hilo de la interfaz. Para eso la raíz (`src/app/_layout.tsx`) envuelve toda la app en `GestureHandlerRootView`.
- Un componente DOM de Expo (`'use dom'` arriba del archivo) corre código web: en la web se muestra tal cual y en el teléfono, dentro de una vista web, también en Expo Go. Así está hecho el mapa (`src/components/mapa/mapa-de-paradas.tsx`). Sus propiedades viajan serializadas y las funciones que recibe tienen que ser asíncronas.
- La isla dinámica sigue al pedido que estás llevando. El diseño raíz llama a `useViajeEnLaIsla` (`src/hooks/`), que busca ese pedido con `viajeEnCurso` y arma lo que se muestra con `datosDeLaIsla` (las dos, funciones puras en `src/lib/viaje-en-curso.ts`). Después `mostrarEnLaIsla` prende, actualiza o apaga la Live Activity de `src/widgets/viaje-en-curso.tsx`. Ese archivo se carga con `import()` y solo en iOS cuando está el módulo nativo (`islaDisponible`): en Expo Go, Android o la web, `expo-widgets` no se carga nunca, porque haría caer la app. Nunca se importa `expo-widgets` directo en otra parte.
