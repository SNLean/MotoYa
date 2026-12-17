---
area: Cuentas
clase: Guía
---
# Cuentas e inicio de sesión

> [!IMPORTANT]
> **Integración local, 13/12/2026.** El [control de privacidad](../src/components/control-de-privacidad.tsx) requiere [edad y consentimiento](decisiones/0035-edad-y-aceptacion.md). En el registro por correo se genera un comprobante antes de crear la cuenta; las cuentas existentes y Google completan los campos pendientes tras verificar la sesión. La fecha no se incorpora al perfil público. Los avisos por correo se gestionan con el [procedimiento de publicación](../infra/avisos-legales/README.md). Para desactivación, recuperación y eliminación ver [0034](decisiones/0034-baja-y-recuperacion.md). Antes de abrir esta revisión consultar [Operación](operacion/estado.md).

Cómo funcionan las cuentas de MotoYa y qué hay que configurar para que anden de verdad.

## Cómo funciona

- **Crear cuenta con mail y contraseña.** El registro tiene 4 pasos: *Tus datos* (nombre completo, DNI, teléfono), *Tu cuenta* (mail y contraseña), *Tu moto* (¿tenés moto? y, si tenés, marca, modelo, año y patente) y *Revisá*. En *Revisá*, la casilla obligatoria «Acepto la política de privacidad y los términos y condiciones.» (ver [Consentimiento](#consentimiento-a-la-política-y-los-términos)).
- **Ingresar con mail y contraseña.** El mail es el usuario.
- **¿Olvidaste tu contraseña?** Pedí un código por mail. En cualquier celular o PC con MotoYa, elegí *Ya tengo un código*, ingresá el mail y el código y elegí una contraseña nueva. El pedido responde igual exista o no la cuenta. No reactiva una cuenta desactivada.
- **Continuar con Google.** Sirve para entrar y para crear la cuenta. La primera vez, después de Google se pide *Completá tu perfil*: nombre completo (viene de Google, se puede corregir), DNI, teléfono, moto y la misma casilla de la política y los términos.
- **Confirmación de mail.** Si Supabase tiene activada la confirmación (viene así por defecto), después de crear la cuenta se muestra *Revisá tu mail*. El enlace del mail abre la app y entra directo.
- **Cerrar sesión** desde *Mi perfil*.

Las cuentas las maneja **Supabase Auth**. El perfil (nombre completo, DNI, teléfono y moto) se guarda en la tabla `perfiles`, que cada persona solo puede leer y editar para su propia cuenta. El mail no se repite en la tabla: sale de la cuenta.

Las publicaciones, el market, los viajes y los chats **siguen siendo datos de prueba del teléfono**; pasan a Supabase en los próximos pasos de la etapa 1 (ver [roadmap.md](roadmap.md)).

### Consentimiento a la política y los términos

La Ley 25.326 pide el consentimiento expreso ([decisión 0027](decisiones/0027-consentimiento-con-version-y-fecha.md)):

- La casilla (`AceptarTerminos`, en `src/components/aceptar-terminos.tsx`, armada con la pieza `Casilla`) viene desmarcada, en el último paso del registro y en *Completá tu perfil*. Debajo lleva *Leer la política de privacidad* y *Leer los términos y condiciones*, que abren `https://motosargentina.com/privacidad/` y `/terminos/` en el navegador (`expo-web-browser`; en la web, en otra pestaña), sin perder lo escrito. Sin marcarla, *Crear mi cuenta* o *Guardar y entrar* muestran «Para crear tu cuenta tenés que aceptar la política de privacidad y los términos.» y no crean nada.
- Al crear la cuenta se guardan la versión vigente (`VERSION_TERMINOS`, en `src/lib/terminos.ts`, hoy `1`) y el momento (`aceptarTerminos()`): en `perfiles`, `terminos_version` y `terminos_aceptados_en`; en el teléfono, `MiPerfil.terminos`. Con mail y contraseña viajan en `user_metadata.registro` hasta que se crea el perfil; si faltan o no son válidos (`leerAceptacion`), el registro no vale y se pide *Completá tu perfil*.
- En modo de prueba se guarda lo mismo en el perfil del teléfono.
- La base no deja crear un perfil sin esas dos columnas (política de INSERT) y no deja cambiarlas desde la app (el permiso de UPDATE es solo de las columnas del perfil).
- Los perfiles creados antes tienen `null`. Pedirles que acepten, y pedirlo de nuevo a todos cuando suba la versión, está pendiente.

### Modo de prueba (sin Supabase)

Si faltan las variables de Supabase, la app funciona como antes: el registro crea un perfil solo en el teléfono, sin contraseña y sin Google. La bienvenida lo avisa. Como no hay contraseñas, *Ingresar* no muestra *¿Olvidaste tu contraseña?*.

## Piezas del código

| Archivo | Qué hace |
| --- | --- |
| `src/lib/supabase.ts` | Crea el cliente de Supabase con las variables `EXPO_PUBLIC_…`. Sin ellas, `supabase` es `null` (modo de prueba). En el teléfono guarda la sesión cifrada (`almacenamientoDeSesion`); en la web, en `localStorage`. |
| `src/lib/cripto-web.ts` | Antes de crear el cliente, completa en el teléfono lo que usa el PKCE de WebCrypto (`getRandomValues` y SHA-256) con `expo-crypto`, para que el código de Google y de los mails viaje con `S256` y no con `plain` ([decisión 0012](decisiones/0012-webcrypto-con-expo-crypto-para-pkce.md)). |
| `src/lib/cuenta.ts` | Crear cuenta, ingresar, Google, pedir el mail de recuperación (`pedirRecuperacion`), cambiar la contraseña (`cambiarContrasena`), cerrar sesión, cargar y guardar el perfil. Traduce los errores de Supabase a mensajes en español (`traducir`). |
| `src/lib/sesion.ts` | Sigue la sesión de Supabase y decide qué se ve: bienvenida, *Completá tu perfil*, *Elegí una contraseña nueva*, un error de conexión o la app. |
| `src/lib/almacenamiento.ts` | Guarda el perfil propio en el almacenamiento seguro del teléfono, aparte del resto de los datos de la app, y la sesión de Supabase cifrada con una clave guardada ahí. |
| `src/app/(auth)/` | Bienvenida, `registro`, `ingresar`, `confirmar-mail` y `recuperar-contrasena` (pedir el mail para elegir una contraseña nueva). |
| `src/app/completar-perfil.tsx` | Datos que faltan después de Google (o si el DNI ya estaba usado). |
| `src/app/verificar-codigo.tsx` | *Poné el código del mail*: lo manda al abrirse, lo revisa y deja pedir otro o salir ([decisión 0029](decisiones/0029-codigo-por-mail-con-la-base-como-guardia.md)). |
| `src/lib/codigo-de-ingreso.ts` | Pide el código (`mandarCodigo`, función `mandar-codigo`), lo revisa (`verificarCodigo`), pregunta si la sesión ya lo puso (`sesionVerificada`) y traduce las respuestas. |
| `supabase/functions/mandar-codigo/` | La función de Supabase que manda el código por el SMTP de Hostinger; `mail.ts` arma el mail y lee la sesión del token (lo prueba Jest). Secreto: `SMTP_CONTRASENA`. |
| `src/app/nueva-contrasena.tsx` | *Elegí una contraseña nueva* después de verificar el código. *Cancelar* cierra la sesión de recuperación. |
| `src/app/auth-callback.tsx` | Regreso de Google, confirmaciones y enlaces anteriores. Si falla un enlace de recuperación permite solicitar un código. |
| `src/lib/terminos.ts` | La versión vigente de la política y los términos (`VERSION_TERMINOS`), sus direcciones y la aceptación que se guarda. |
| `src/components/aceptar-terminos.tsx` | La casilla obligatoria con los enlaces a las dos páginas. |
| `supabase/schemas/perfiles.sql` | La tabla `perfiles` con sus reglas de acceso. Es la forma completa de la tabla, para un proyecto nuevo. |
| `supabase/schemas/codigo_de_ingreso.sql` | El código por mail: códigos (solo el hash), sesiones verificadas, las funciones que lo generan y lo revisan, y la política «Solo con el código del mail» en cada tabla y en las fotos. Se corre al final, después de todos los demás. |
| `supabase/schemas/limite_de_rutas.sql` | Cuántas rutas pidió cada persona en cada hora y la función `gastar_pedido_de_ruta`, que usa `calcular-ruta` para cortar en 30 por hora. Sin coordenadas. |
| `supabase/schemas/chats.sql` | Chats directos y de grupo, sus mensajes (en vivo por Realtime) y las funciones que los crean. Se corre después de `perfiles.sql` y `amistades.sql`. |
| `supabase/schemas/pedidos.sql` | Los pedidos de viaje o de envío y sus reglas (quién cancela, acepta y termina). Se corre después de `perfiles.sql`. |
| `supabase/schemas/market.sql` | Los artículos del Market, sus reglas y el bucket de fotos con sus políticas. Se corre después de `perfiles.sql`. |
| `supabase/schemas/publicaciones.sql` | Las publicaciones, sus «me gusta» y sus comentarios, y el disparador que obliga a que un repost apunte a la original. Se corre después de `perfiles.sql`. |
| `supabase/schemas/amistades.sql` | Las solicitudes de amistad, las amistades y la función `aceptar_solicitud`. Se corre después de `perfiles.sql`. |
| `supabase/schemas/perfiles_publicos.sql` | La tabla `perfiles_publicos` (lo que ven otras personas) y el disparador que la copia de `perfiles`. Se corre después de `perfiles.sql`. |
| `supabase/migrations/` | Los cambios a la tabla para un proyecto que ya la tiene. Se aplican a mano en el SQL Editor (ver [Cambios a la tabla](#cambios-a-la-tabla-perfiles)). |

## Qué pasa al entrar

Al abrir la app, la pantalla de inicio queda hasta que se cargan los datos guardados en el teléfono y se sabe si hay sesión. Después, `src/lib/sesion.ts` escucha a Supabase y, cada vez que cambia la sesión:

1. **Sin sesión:** borra los datos de la app del teléfono y muestra la bienvenida.
2. **Con sesión:** busca el perfil en `perfiles`.
   - Si no existe pero la cuenta trae los datos del registro, crea el perfil con ellos. Al crear la cuenta con mail y contraseña, esos datos (nombre, DNI, teléfono y moto) se guardan junto con la cuenta en Supabase, porque si hay que confirmar el mail el perfil recién se puede crear en el primer ingreso. Cuando el perfil ya existe, la app los borra de la cuenta (`borrarDatosDeRegistro`): no hacen más falta y viajarían dentro del token de sesión. Si no puede borrarlos (por ejemplo, sin conexión), lo intenta de nuevo en el próximo ingreso.
   - Si tampoco hay datos del registro (primera vez con Google), muestra *Completá tu perfil*.
3. **Con perfil:** entra a la app. Si es la misma cuenta que ya estaba en el teléfono, conserva sus datos; si es otra, carga una comunidad de prueba nueva.

El diagrama de estos estados y de qué pantalla muestra cada uno está en [arquitectura.md](arquitectura.md#navegación).

Antes del paso 2, toda sesión nueva tiene que poner el código que llega por mail (*Poné el código del mail*, [decisión 0029](decisiones/0029-codigo-por-mail-con-la-base-como-guardia.md)): hasta entonces la base no deja leer ni crear el perfil. Sin conexión, si el perfil ya estaba en el teléfono, se sigue usando.

Si la sesión viene del enlace de *¿Olvidaste tu contraseña?*, el paso 2 se saltea: muestra *Elegí una contraseña nueva* y no entra a la app hasta guardarla. Supabase avisa ese caso con el evento `PASSWORD_RECOVERY` al cambiar el código del enlace por la sesión. En la web eso pasa apenas abre la página, antes de que `sesion.ts` empiece a seguir la sesión, así que el aviso se escucha desde que se carga el archivo. Con la contraseña guardada sigue el paso 2 de siempre (perfil, *Completá tu perfil* o la app).

Casos especiales:

- **Sin conexión:** si el perfil de esa cuenta ya estaba en el teléfono, se sigue usando. Si no, aparece *No pudimos entrar* con *Reintentar* y *Cerrar sesión*.
- **DNI repetido:** si el DNI ya está en otra cuenta, vuelve a *Completá tu perfil* con el aviso para corregirlo.
- **Recuperación a medias:** la app recuerda que la sesión vino del enlace solo mientras está abierta. Si se cierra la app (o se recarga la página) antes de elegir la contraseña nueva, al volver entra con la sesión del enlace; para cambiar la contraseña hay que pedir otro mail.
- Si llegan dos cambios de sesión seguidos, solo cuenta el último.
- La renovación automática de la sesión no repite este proceso. La sesión la recuerda Supabase; el estado de `sesion.ts` no se guarda en el teléfono.
- El perfil que queda en el teléfono va al almacenamiento seguro del sistema, no a AsyncStorage (ver [arquitectura.md](arquitectura.md#estado-de-la-app)). La sesión de Supabase se guarda cifrada en el teléfono. Si la clave se pierde (por ejemplo, al restaurar un backup en otro teléfono), hay que volver a ingresar. En la web va a `localStorage`.

### Limpiar los datos del registro de cuentas viejas

Las cuentas creadas antes de este cambio que no vuelvan a abrir la app conservan el DNI y el teléfono en sus metadatos. Se pueden borrar una sola vez desde el **SQL Editor** de Supabase. La consulta solo toca las cuentas que ya tienen perfil:

```sql
update auth.users
set raw_user_meta_data = raw_user_meta_data - 'registro'
where raw_user_meta_data ? 'registro'
  and id in (select id from public.perfiles);
```

## Configuración (una sola vez)

### 1. Proyecto de Supabase

1. Crear un proyecto gratis en [supabase.com](https://supabase.com). Antes, ver la región en [Región de Supabase y transferencia internacional](roadmap/region-de-supabase.md): no se puede cambiar después.
2. En **SQL Editor**, pegar el contenido de `supabase/schemas/perfiles.sql` y tocar **Run**. El archivo saca los permisos que Supabase da por defecto a `anon` y `authenticated` y deja solo leer, crear y editar con sesión (editar, solo las columnas del perfil: no el id, la fecha de alta ni el consentimiento). En un proyecto que ya tiene la tabla, en cambio, se aplican las migraciones que le falten ([Cambios a la tabla](#cambios-a-la-tabla-perfiles)).
   - Si el proyecto se creó con **RLS automático**, Supabase agrega la función `public.rls_auto_enable()`, que prende RLS en cada tabla nueva, y el **Security Advisor** avisa que cualquiera la puede llamar desde la API. Se cierra con:

     ```sql
     revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
     ```

     RLS automático sigue andando igual.
   - Al terminar, el **Security Advisor** (en **Advisors**) no tiene que mostrar avisos.
3. En **Project Settings → API Keys** copiar la **publishable key** (`sb_publishable_…`), y en **Data API** la **URL** del proyecto.
4. En la raíz del proyecto, copiar `.env.example` como `.env.local` (no se sube a GitHub) y completar los dos valores:

   ```
   EXPO_PUBLIC_SUPABASE_URL=https://TU-PROYECTO.supabase.co
   EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   ```

   En PowerShell: `Copy-Item .env.example .env.local`. Si los valores quedan vacíos, la app sigue en modo de prueba.

   La publishable key se puede tener en la app: lo que protege los datos son las reglas de la tabla. **Nunca** poner la `secret` o `service_role` key en la app.

5. Reiniciar `npm start`.

### 2. Direcciones de regreso

En **Authentication → URL Configuration → Redirect URLs** agregar:

- `motoya://**` — la app instalada (development build o tiendas).
- `exp://**` — para probar con Expo Go.
- `exps://*.on.expo.app/**` — para probar con Expo Go por túnel (ver abajo).
- `http://localhost:8081/**` — la versión web en la computadora.

Las de Expo Go (`exp://**` y `exps://*.on.expo.app/**`) son solo para desarrollar: cualquier proyecto abierto en Expo Go podría recibir el código de ingreso. El proyecto de producción tiene que llevar solo `motoya://**` y la dirección web real.

Después de **Add URL** hay que tocar **Save URLs**, y la lista tiene que mostrar *Total URLs: 4* (5 en el proyecto de prueba, que también lleva la [web de prueba en la VPS](desarrollo.md#app-web-de-prueba-en-la-vps)).

**Expo Go y la red local:** con `npm start`, Expo Go abre la app desde la IP de la computadora (por ejemplo `exp://192.168.0.80:8081`), y Supabase no acepta volver a una dirección con IP (salvo `127.0.0.1`), aunque esté en la lista: es una regla de seguridad de Supabase Auth. Entonces, después de Google o de un enlace del mail, el teléfono termina en la *Site URL* (`http://localhost:3000`) y no vuelve a la app. Para probar Google o los mails en Expo Go hay que levantar Expo con túnel, que usa un nombre en vez de una IP (con SDK 58, `exps://….on.expo.app`; los túneles viejos usaban `exp://….exp.direct`, que entra en `exp://**`):

```
npx expo start --tunnel
```

Con SDK 58 no hace falta instalar nada más: el túnel es de Expo y sale con la misma cuenta de `npx expo login`. Cada vez que se levanta, la dirección cambia: hay que escanear el QR nuevo con la cámara, porque *Recently opened* de Expo Go guarda la dirección vieja y puede abrir una copia vieja de la app. Con un *development build* o la app de las tiendas no hace falta: vuelve por `motoya://`.

### 3. Google

1. En [Google Cloud Console](https://console.cloud.google.com) crear un proyecto y, en **Google Auth Platform**, tocar **Comenzar**: nombre de la app, mail de soporte (lo ve la gente en la pantalla de permisos de Google), público **Usuarios externos**, mail de contacto y aceptar la política de datos de Google.
2. La app queda en **modo de prueba**: solo entran con Google las cuentas cargadas en **Público → Usuarios de prueba** (hasta 100). Antes de lanzar hay que tocar **Publicar app**; con los permisos que pide Supabase (mail y perfil) Google no exige revisión.
3. En **Clients**, crear un cliente OAuth de tipo **Aplicación web**. En **URIs de redireccionamiento autorizados** poner la dirección que muestra Supabase en **Authentication → Sign In / Providers → Google** (`https://TU-PROYECTO.supabase.co/auth/v1/callback`).
4. En ese mismo panel de Supabase, activar Google y pegar el **Client ID** y el **Client secret**. Google muestra el secreto completo una sola vez, al crear el cliente; si se pierde, se agrega otro desde el cliente. El secreto va solo en el panel de Supabase: nunca en `.env`, en la app ni en el repositorio.

El ingreso con Google se hace en el navegador del teléfono (no hace falta una librería nativa), así que también anda en Expo Go, con túnel (paso 2). Se probó en un iPhone con el proyecto actual (ver abajo). Para publicar en las tiendas conviene un *development build* (ver la skill `expo-dev-client`).

### 4. Confirmación de mail (opcional)

Por defecto Supabase pide confirmar el mail antes de entrar. Para probar más rápido se puede apagar en **Authentication → Providers → Email → Confirm email**. En producción conviene dejarla prendida.

### 5. Recuperar la contraseña

En Authentication → Emails → Reset password configurar la [plantilla con `{{ .Token }}`](../supabase/templates/recovery.html). En Frankfurt está aplicada con ocho dígitos. Ver [0038](decisiones/0038-recuperacion-multidispositivo.md).

- SMTP de Hostinger configurado en desarrollo ([estado](operacion/estado.md)).
- Si se pide el mail dos veces seguidas para la misma cuenta, Supabase frena el segundo pedido. La app lo responde igual que un envío, para no revelar que la cuenta existe.
- Pendiente: pedir el código en un dispositivo, verificarlo en otro, guardar la contraseña y comprobar que no se puede reutilizar el código.

### Proyecto actual

- **Proyecto `MotoYa`**, en la organización `MotoYa`, región `us-east-1` (EE.UU.), creado el 2026-12-06 y con plan gratis. Es para desarrollar y probar con datos inventados: antes de cargar datos reales falta decidir la región ([Región de Supabase y transferencia internacional](roadmap/region-de-supabase.md)).
- **Paso 1 hecho** el 2026-12-06 desde Claude, con el conector de Supabase (ver [desarrollo.md](desarrollo.md#agentes-de-ia)), en dos migraciones:
  - `crear_perfiles`: la tabla `perfiles` con sus reglas.
  - `ajustar_permisos`: saca los permisos que el proyecto les había dado a `anon` y `authenticated` sobre `perfiles` (todos, también borrar y vaciar la tabla) y cierra `rls_auto_enable()`.
- **Comprobado:** sin sesión, la API responde «permission denied» al leer `perfiles` y al llamar `rls_auto_enable()`, y el Security Advisor no muestra avisos.
- **Paso 2 hecho** el 2026-12-06: Claude cargó las cuatro direcciones de regreso en el navegador integrado (un primer intento a mano no había quedado guardado). La cuarta, `exps://*.on.expo.app/**`, se sumó después: el túnel de Expo con SDK 58 usa esas direcciones, que `exp://**` no cubre, y Supabase mandaba de vuelta a `localhost`. Comprobado en los registros de Supabase: acepta `motoya://auth-callback` y las direcciones de túnel (`exp://….exp.direct/--/auth-callback` y `exps://….on.expo.app/--/auth-callback`), y rechaza las de IP (`exp://192.168.0.80:8081/--/auth-callback`), por la regla del paso 2.
- **Web de prueba en la VPS, el 2026-12-09** ([decisión 0021](decisiones/0021-app-web-de-prueba-en-la-vps.md)): Claude, en el navegador integrado y con la sesión que abrió el dueño, hizo dos cambios.
  - Sumó la quinta dirección de regreso, la de la web de prueba (`https://<nombre de la VPS>/**`, que no se anota acá porque el repositorio es público).
  - En esa etapa se cerró el registro de cuentas nuevas para limitar las pruebas al dueño.
- **Beta pública:** se habilitó el registro en producción (*Authentication → Sign In / Providers → Allow new users to sign up*). La opción es global para Android, iOS y web. Sigue siendo obligatorio confirmar el correo.
- **Confirmación de mail prendida**, como viene por defecto (paso 4).
- **Paso 3 hecho** el 2026-12-06: proyecto `MotoYa` de Google Cloud (ID `motoya-516915`), en modo de prueba, con un usuario de prueba, y cliente web «MotoYa Supabase». Claude lo armó en el navegador integrado y activó Google en Supabase con el Client ID; el Client secret lo pegó a mano el dueño de la cuenta. Comprobado: Supabase tiene Google activo y manda a Google con ese cliente. El primer ingreso desde el iPhone creó la cuenta en Supabase, pero el teléfono terminó en `localhost` en vez de volver a Expo Go (la regla de las IP del paso 2).
- **Ingreso con Google comprobado** el 2026-12-06, en un iPhone con Expo Go y `npx expo start --tunnel`: volvió a la app, pidió completar el perfil y lo guardó. En Supabase quedaron una cuenta de Google con su fila en `perfiles` y ninguna cuenta con datos de registro pendientes (se miró solo con conteos, sin leer datos personales).
- **PKCE con `S256` comprobado** el 2026-12-06, después de sumar `cripto-web.ts`: el pedido de Google desde el iPhone llega a Supabase con `code_challenge_method=s256` (antes, `plain`).
- La clave vieja `anon` sigue habilitada. La app no la usa (usa la publishable key); deshabilitarla está en [Claves de Supabase y verificación en dos pasos](roadmap/claves-y-mfa.md).

### Cambios a la tabla `perfiles`

`supabase/schemas/perfiles.sql` es siempre la tabla completa. Cuando cambia, el cambio va también en un archivo de `supabase/migrations/`, para los proyectos que ya tienen la tabla. No se aplica solo: se pega en **SQL Editor** y se toca **Run**, primero en el proyecto de prueba («MotoYa») y, comprobado, en «MotoYa Producción», antes de publicar la versión de la app que lo necesita.

También se puede aplicar desde la PC con la CLI de Supabase, con la sesión iniciada (`npx supabase login`) y sin vincular el repositorio: `npx supabase db query --remote=<ref del proyecto> -f supabase/migrations/<archivo>.sql`. La CLI pide confirmar cualquier cambio en un proyecto alojado, y a todos los llama «production» aunque sea el de prueba: antes de confirmar, mirar que el nombre y el ref sean los del proyecto que corresponde (`npx supabase projects list`). Para comprobar sin cambiar nada, `--read-only`.

| Migración | Qué cambia | Prueba | Producción |
| --- | --- | --- | --- |
| `20261211000700_codigo_de_ingreso.sql` | Todo lo de `codigo_de_ingreso.sql` y el corte en `abrir_chat_directo`, `crear_grupo` y `gastar_pedido_de_ruta` ([decisión 0029](decisiones/0029-codigo-por-mail-con-la-base-como-guardia.md)). Desde que se aplica, toda sesión tiene que poner el código: aplicarla junto con la función `mandar-codigo` publicada, su secreto y la app nueva. Después, correr `supabase/pruebas/codigo_de_ingreso.sql` y las demás pruebas. | Aplicada el 2026-12-11, con la CLI, junto con la función `mandar-codigo` publicada (SMTP de Auth y secreto `SMTP_CONTRASENA` cargados por el dueño); las 8 pruebas de `supabase/pruebas/` dieron «todo bien», sin dejar datos. Security Advisor: suma `verificar_codigo_de_ingreso` como `security definer` llamable con sesión (aceptado) | Sin aplicar |
| `20261211000600_limite_de_rutas.sql` | Tabla `pedidos_de_ruta` (sin acceso desde la API) y la función `gastar_pedido_de_ruta`, que suma un pedido a la hora de quien llama y dice si sigue dentro de 30 por hora. Después, correr `supabase/pruebas/limite_de_rutas.sql` y volver a publicar `calcular-ruta`. | Aplicada el 2026-12-11, con la CLI; la prueba dio «todo bien», sin dejar datos. Security Advisor: `gastar_pedido_de_ruta` marcada como `security definer` llamable con sesión (aceptado: solo gasta el cupo propio). Función `calcular-ruta` publicada de nuevo el 2026-12-11, con la CLI | Sin aplicar |
| `20261211000500_chats.sql` | Tablas `chats`, `chat_miembros` y `mensajes`, su RLS, el esquema `privado` con `estoy_en_el_chat`, las funciones `abrir_chat_directo` y `crear_grupo`, y `mensajes` en la publicación `supabase_realtime` ([decisión 0028](decisiones/0028-datos-de-la-comunidad-en-supabase.md)). Después, correr `supabase/pruebas/chats.sql`. | Aplicada el 2026-12-10, con la CLI; la prueba de RLS dio «todo bien», sin dejar datos. Security Advisor: `abrir_chat_directo` y `crear_grupo` marcadas como `security definer` llamables con sesión (aceptado, ver [modelo-de-datos.md](modelo-de-datos.md)) | Sin aplicar |
| `20261211000400_pedidos.sql` | Tabla `pedidos`, su RLS y el disparador `reglas_de_pedido` ([decisión 0028](decisiones/0028-datos-de-la-comunidad-en-supabase.md)). Después, correr `supabase/pruebas/pedidos.sql`. | Aplicada el 2026-12-10, con la CLI; la prueba de RLS dio «todo bien», sin dejar datos. Security Advisor: sin avisos nuevos | Sin aplicar |
| `20261211000300_market.sql` | Tabla `articulos`, su RLS y el disparador `reglas_de_articulo`; el bucket privado `fotos-articulos` de Storage y sus políticas ([decisión 0028](decisiones/0028-datos-de-la-comunidad-en-supabase.md)). Después, correr `supabase/pruebas/market.sql`. | Aplicada el 2026-12-10, con la CLI; la prueba de RLS dio «todo bien», sin dejar datos. Security Advisor: sin avisos nuevos | Sin aplicar |
| `20261211000200_publicaciones.sql` | Tablas `publicaciones`, `me_gusta` y `comentarios`, su RLS y el disparador `repost_a_la_original` ([decisión 0028](decisiones/0028-datos-de-la-comunidad-en-supabase.md)). Después, correr `supabase/pruebas/publicaciones.sql`. | Aplicada el 2026-12-10, con la CLI; la prueba de RLS dio «todo bien», sin dejar datos. Security Advisor: sin avisos nuevos | Sin aplicar |
| `20261211000100_amistades.sql` | Tablas `solicitudes_amistad` y `amistades`, su RLS y la función `aceptar_solicitud` (security invoker) ([decisión 0028](decisiones/0028-datos-de-la-comunidad-en-supabase.md)). Después, correr `supabase/pruebas/amistades.sql`. | Aplicada el 2026-12-10, con la CLI; las pruebas de RLS de amistades y de perfiles públicos dieron «todo bien», sin dejar datos. Security Advisor: sin avisos nuevos | Sin aplicar |
| `20261211000000_perfiles_publicos.sql` | Tabla `perfiles_publicos` (solo lectura con sesión), el disparador que la copia de `perfiles` y la copia de los perfiles que ya existen ([decisión 0028](decisiones/0028-datos-de-la-comunidad-en-supabase.md)). Después, correr `supabase/pruebas/perfiles_publicos.sql`. | Aplicada el 2026-12-10, con la CLI; la prueba de RLS dio «todo bien», sin dejar datos, y el perfil existente se copió. Security Advisor: sin avisos de tablas (solo el de contraseñas filtradas, que ya estaba) | Sin aplicar |
| `20261210000000_consentimiento_terminos.sql` | Columnas `terminos_version` y `terminos_aceptados_en`, la política de INSERT que las exige y el UPDATE solo de las columnas del perfil ([decisión 0027](decisiones/0027-consentimiento-con-version-y-fecha.md)). | Aplicada el 2026-12-10, con la CLI; comprobadas las columnas, la restricción, la política de INSERT y los permisos de UPDATE | Sin aplicar |

## Pendiente

- **Aplicar la migración del consentimiento en «MotoYa Producción»** (ver la tabla de arriba), antes de usar con ese proyecto la versión de la app que la necesita: sin ella, crear un perfil falla con «No pudimos guardar tu perfil». En el de prueba ya está.
- **Pedir la aceptación** a los perfiles que no tienen la versión vigente (los creados antes y, cuando suba la versión, todos), con una función de la base porque desde la app no se pueden editar esas columnas.
- Perfiles públicos en Supabase (nombre y moto, sin DNI, teléfono ni patente) para que otras personas los vean.
- Cambiar el mail o el teléfono desde *Mi perfil*.
- Publicar la app de Google (sacarla del modo de prueba) antes del lanzamiento.
- Configurar el SMTP de Supabase con `no-reply@motosargentina.com` (paso 5: `smtp.hostinger.com`, puerto 465) y el secreto `SMTP_CONTRASENA` de la función `mandar-codigo`. La contraseña de la casilla va solo en Supabase (panel y secreto), nunca en el chat, `.env` ni el repositorio.
