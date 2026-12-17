---
area: Ingeniería
clase: Guía
---
# Arquitectura

## Tecnología

- **Expo SDK 58** con React Native 0.88, React 19 y TypeScript estricto: un solo código para Android, iOS y web.
- **Expo Router** para la navegación: cada archivo de `src/app/` es una pantalla.
- **Zustand** para el estado, guardado en el teléfono con **AsyncStorage**, salvo el perfil propio, que va a **expo-secure-store**. La sesión de Supabase se guarda cifrada con **expo-crypto**, que también da el SHA-256 y los números aleatorios del PKCE en el teléfono ([decisión 0012](decisiones/0012-webcrypto-con-expo-crypto-para-pkce.md)).
- **Supabase** (`@supabase/supabase-js`) para Auth, PostgreSQL con permisos por fila, Realtime y el bucket privado de fotos JPEG del muro, citas y Market. Ver [cuentas y login](cuentas-y-login.md) y [modelo de datos](modelo-de-datos.md).
- **VPS** para los [medios privados de Historias](../infra/historias/README.md): el servicio valida la sesión y los permisos con Supabase, convierte con FFmpeg y sirve los archivos detrás de [nginx](../infra/landing/nginx.conf). Supabase conserva los metadatos, la actividad y las exclusiones.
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
    (app)/(tabs)/         Beta: Inicio, Market, Mapa (centro), Chats, Perfil
    (app)/usuario/[id]    Perfil de otra persona
    (app)/publicacion/[id] Publicación con comentarios
    (app)/articulo/[id]   Artículo del market
    (app)/chat/[id]       Conversación (directa o grupo; los enlaces compartidos abren la publicación)
    (app)/configuracion   Configuración y actividad, incluida la Lista de bloqueados y el acceso a Guardados
    (app)/informacion-personal   Datos privados de la cuenta activa y edición del perfil público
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
- Con `EXPO_PUBLIC_BETA=true`, la [barra](../src/app/%28app%29/%28tabs%29/_layout.tsx) muestra Inicio, Market, Mapa, Chats y Perfil; Mapa queda en el centro y Viajes y Parejas están protegidas por el mismo indicador. Fuera de la beta, Viajes se muestra y Parejas aparece como pestaña deshabilitada.

## Estado de la app

El [store de Zustand](../src/store/app-store.ts) reúne el perfil y el estado compartido de la comunidad:

- Mantiene el perfil propio (`yo`) y la caché compartida de usuarios, publicaciones, artículos, chats, amigos, solicitudes, pedidos, bloqueos y Guardados.
- Contiene las acciones sobre esos datos (publicar, comentar, aceptar un pedido, etc.). Historias, la bandeja de avisos del muro, Hogar/Trabajo y los avisos viales tienen sus propios estados de pantalla o hooks y consultan el servidor por separado.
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
- Sin Supabase, el registro local carga la [semilla de prueba](../src/data/semilla.ts) con fechas relativas al momento del registro. Una cuenta conectada arranca sin semilla.
- Sin sesión, las acciones no hacen nada (o dan error las que tienen que devolver un id).
- Con Supabase, [useCargaDeLaComunidad](../src/hooks/use-carga-de-la-comunidad.ts) carga los datos al entrar y al volver al primer plano. Escucha mensajes nuevos y bloqueos por Realtime. [La sincronización de amistades](../src/lib/datos/comunidad.ts) vuelve a consultar amistades y solicitudes ante una señal privada, al reconectar y al volver al frente. Si la carga falla, se conserva lo que ya había.
- Las acciones de edición de la comunidad conectada escriben en Supabase mediante [los módulos de acceso a datos](../src/lib/datos/) y actualizan el store tras el éxito. Las pantallas muestran los errores con [avisos](../src/lib/avisos.ts). `estadoParaGuardar` persiste la cuenta propia y descarta la caché de comunidad conectada; en modo local se guardan los datos de prueba, incluidos Guardados.
- Exporta hooks derivados: `usePerfil(id)`, `useRelacion(personaId)` y `useHidratado()`.
- La sesión de Supabase **no** vive en este store: la guarda Supabase y la sigue `src/lib/sesion.ts`, que al entrar copia el perfil en `yo`.

## Servicios de comunidad y mapa

- La [campana](../src/components/notificaciones.tsx) y la [bandeja](../src/app/%28app%29/notificaciones.tsx) consultan los avisos persistidos por [disparadores en PostgreSQL](../supabase/schemas/notificaciones_muro.sql). Realtime actualiza la experiencia dentro de la app; no se envían notificaciones push.
- [Historias](../src/lib/historias.ts) usa las RPC de [su esquema](../supabase/schemas/historias.sql) para visibilidad, actividad, archivo y exclusiones. El cliente conectado envía el medio a la VPS y lo solicita con la sesión de Supabase. `EXPO_PUBLIC_HISTORIAS_URL` indica el origen público del servicio; la clave de servicio queda en la VPS. El [servicio](../infra/historias/servidor.mjs) genera WebP para fotos y miniaturas y MP4 para videos.
- [Hogar y Trabajo](../src/lib/datos/lugares-privados.ts) se guardan por cuenta en [Supabase](../supabase/schemas/lugares_privados.sql); el buscador los carga de forma asíncrona. La ubicación actual, el recorrido y los destinos ocasionales quedan en memoria.
- [Avisos viales](../src/hooks/use-alertas-viales.ts) se consultan mientras Mapa tiene el foco: Realtime, el regreso al primer plano y una recarga periódica mantienen los datos actualizados. [La base](../supabase/schemas/alertas_viales.sql) controla la visibilidad, el vencimiento y el límite de publicación.

Las migraciones `00900` a `02000` y el servicio de Historias están en producción. La evidencia disponible y los recorridos pendientes en candidatas instaladas están en [Muro](muro.md) y [Plan de comunidad](plan-funciones-comunidad.md).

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
- La pestaña Mapa usa [BotonMapa](../src/components/boton-mapa.tsx), el botón verde que queda en el medio de la barra en la beta.
- Los gestos que sigue el dedo (por ahora, arrastrar la hoja del mapa) usan react-native-gesture-handler con Reanimated, en el hilo de la interfaz. Para eso la raíz (`src/app/_layout.tsx`) envuelve toda la app en `GestureHandlerRootView`.
- Un componente DOM de Expo (`'use dom'` arriba del archivo) corre código web: en la web se muestra tal cual y en el teléfono, dentro de una vista web, también en Expo Go. Así está hecho el mapa (`src/components/mapa/mapa-de-paradas.tsx`). Sus propiedades viajan serializadas y las funciones que recibe tienen que ser asíncronas.
- La isla dinámica sigue al pedido que estás llevando. El diseño raíz llama a `useViajeEnLaIsla` (`src/hooks/`), que busca ese pedido con `viajeEnCurso` y arma lo que se muestra con `datosDeLaIsla` (las dos, funciones puras en `src/lib/viaje-en-curso.ts`). Después `mostrarEnLaIsla` prende, actualiza o apaga la Live Activity de `src/widgets/viaje-en-curso.tsx`. Ese archivo se carga con `import()` y solo en iOS cuando está el módulo nativo (`islaDisponible`): en Expo Go, Android o la web, `expo-widgets` no se carga nunca, porque haría caer la app. Nunca se importa `expo-widgets` directo en otra parte.
