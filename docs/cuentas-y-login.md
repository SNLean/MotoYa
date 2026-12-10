# Cuentas e inicio de sesión

Cómo funcionan las cuentas de MotoYa y qué hay que configurar para que anden de verdad.

## Cómo funciona

- **Crear cuenta con mail y contraseña.** El registro tiene 4 pasos: *Tus datos* (nombre completo, DNI, teléfono), *Tu cuenta* (mail y contraseña), *Tu moto* (¿tenés moto? y, si tenés, marca, modelo, año y patente) y *Revisá*.
- **Ingresar con mail y contraseña.** El mail es el usuario.
- **¿Olvidaste tu contraseña?** Desde *Ingresar* se pide un mail con un enlace. Al tocarlo, la app abre *Elegí una contraseña nueva* (mismas reglas que al crear la cuenta: 8 a 72 caracteres, con letras y números) y, al guardarla, entra. Por seguridad, pedir el mail responde siempre lo mismo, exista o no una cuenta con ese mail. El enlace hay que abrirlo en el mismo dispositivo (o navegador) donde se pidió.
- **Continuar con Google.** Sirve para entrar y para crear la cuenta. La primera vez, después de Google se pide *Completá tu perfil*: nombre completo (viene de Google, se puede corregir), DNI, teléfono y moto.
- **Confirmación de mail.** Si Supabase tiene activada la confirmación (viene así por defecto), después de crear la cuenta se muestra *Revisá tu mail*. El enlace del mail abre la app y entra directo.
- **Cerrar sesión** desde *Mi perfil*.

Las cuentas las maneja **Supabase Auth**. El perfil (nombre completo, DNI, teléfono y moto) se guarda en la tabla `perfiles`, que cada persona solo puede leer y editar para su propia cuenta. El mail no se repite en la tabla: sale de la cuenta.

Las publicaciones, el market, los viajes y los chats **siguen siendo datos de prueba del teléfono**; pasan a Supabase en los próximos pasos de la etapa 1 (ver [roadmap.md](roadmap.md)).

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
| `src/app/nueva-contrasena.tsx` | *Elegí una contraseña nueva*, después del enlace de recuperación. *Cancelar* cierra la sesión del enlace y deja la contraseña de antes. |
| `src/app/auth-callback.tsx` | Adonde vuelve la app desde Google o desde un enlace del mail (confirmación o recuperación). El de recuperación trae `tipo=recuperar`: si no sirve (venció, ya se usó o se abrió en otro dispositivo) muestra *No pudimos abrir el enlace* con *Pedir otro enlace*. |
| `supabase/migrations/` | Las migraciones de la base: la tabla `perfiles` con sus reglas de acceso y sus permisos ([cómo se usan](desarrollo.md#base-de-datos-migraciones-de-supabase)). |

## Qué pasa al entrar

Al abrir la app, la pantalla de inicio queda hasta que se cargan los datos guardados en el teléfono y se sabe si hay sesión. Después, `src/lib/sesion.ts` escucha a Supabase y, cada vez que cambia la sesión:

1. **Sin sesión:** borra los datos de la app del teléfono y muestra la bienvenida.
2. **Con sesión:** busca el perfil en `perfiles`.
   - Si no existe pero la cuenta trae los datos del registro, crea el perfil con ellos. Al crear la cuenta con mail y contraseña, esos datos (nombre, DNI, teléfono y moto) se guardan junto con la cuenta en Supabase, porque si hay que confirmar el mail el perfil recién se puede crear en el primer ingreso. Cuando el perfil ya existe, la app los borra de la cuenta (`borrarDatosDeRegistro`): no hacen más falta y viajarían dentro del token de sesión. Si no puede borrarlos (por ejemplo, sin conexión), lo intenta de nuevo en el próximo ingreso.
   - Si tampoco hay datos del registro (primera vez con Google), muestra *Completá tu perfil*.
3. **Con perfil:** entra a la app. Si es la misma cuenta que ya estaba en el teléfono, conserva sus datos; si es otra, carga una comunidad de prueba nueva.

El diagrama de estos estados y de qué pantalla muestra cada uno está en [arquitectura.md](arquitectura.md#navegación).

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
2. Aplicar las migraciones de `supabase/migrations/` con la CLI, como explica [Base de datos: migraciones de Supabase](desarrollo.md#base-de-datos-migraciones-de-supabase). Crean la tabla `perfiles`, sacan los permisos que Supabase da por defecto a `anon` y `authenticated` y dejan solo leer, crear y editar con sesión.
   - La segunda migración también cierra la función `public.rls_auto_enable()`, que Supabase agrega si el proyecto se creó con **RLS automático**: prende RLS en cada tabla nueva, y el **Security Advisor** avisa que cualquiera la puede llamar desde la API. RLS automático sigue andando igual. Un proyecto creado sin RLS automático no tiene esa función, y esa migración falla.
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

No hace falta configurar nada más: el enlace vuelve a `auth-callback?tipo=recuperar`, que ya entra en las direcciones de regreso del paso 2 (`/**` incluye lo que va después del `?`), y la plantilla de mail *Reset Password* que trae Supabase sirve tal cual. Para tener en cuenta:

- El servidor de mails que trae Supabase manda muy pocos mails por hora: alcanza para probar, pero para publicar la app hay que configurar un servidor de mails propio (SMTP) en Supabase. La casilla ya existe: `no-reply@motosargentina.com`, en Hostinger ([decisión 0013](decisiones/0013-dominio-motosargentina-com.md)). Falta cargarla en Supabase.
- Si se pide el mail dos veces seguidas para la misma cuenta, Supabase frena el segundo pedido. La app lo responde igual que un envío, para no revelar que la cuenta existe.
- Se probó en la versión web contra un servidor que imita a Supabase. Todavía no se probó con un proyecto real (mail de verdad) ni en el teléfono.

### Proyecto actual

- **Proyecto `MotoYa Producción`**, en la misma organización, región `eu-central-1` (Unión Europea), creado el 2026-12-08. Es para los usuarios reales, y ningún servidor ni web de prueba apunta a él ([decisión 0021](decisiones/0021-app-web-de-prueba-en-la-vps.md)). Estado al 2026-12-10, mirado con consultas de solo lectura:
  - Tiene `perfiles` con el mismo esquema, las mismas reglas y los mismos permisos que el de prueba. Se había creado el 2026-12-08 con una migración propia (`20261208222908`) que el repositorio no tenía. El 2026-12-10 se reparó el historial: esa versión quedó como revertida y las dos de `supabase/migrations/` como aplicadas, así que los dos proyectos y el repositorio tienen el mismo historial ([migraciones](desarrollo.md#base-de-datos-migraciones-de-supabase)).
  - No tiene `rls_auto_enable()`: se creó sin RLS automático. Cada tabla nueva tiene que prender RLS en su migración.
  - No tiene cuentas ni perfiles.
  - Todavía no se revisó su configuración de Auth. Antes de abrirlo tiene que quedar: direcciones de regreso (solo `motoya://**` y la web real), Google, confirmación de mail, SMTP propio y CAPTCHA, cerrar el registro mientras no esté lo legal, y lo de [Plan Pro, entornos separados y backups](roadmap/plan-pro-entornos-y-backups.md) y [Claves de Supabase y verificación en dos pasos](roadmap/claves-y-mfa.md).
- **Proyecto `MotoYa`**, en la organización `MotoYa`, región `us-east-1` (EE.UU.), creado el 2026-12-06 y con plan gratis. Es para desarrollar y probar con datos inventados: antes de cargar datos reales falta decidir la región ([Región de Supabase y transferencia internacional](roadmap/region-de-supabase.md)).
- **Paso 1 hecho** el 2026-12-06 desde Claude, con el conector de Supabase (ver [desarrollo.md](desarrollo.md#agentes-de-ia)), en dos migraciones:
  - `crear_perfiles`: la tabla `perfiles` con sus reglas.
  - `ajustar_permisos`: saca los permisos que el proyecto les había dado a `anon` y `authenticated` sobre `perfiles` (todos, también borrar y vaciar la tabla) y cierra `rls_auto_enable()`.
- **Comprobado:** sin sesión, la API responde «permission denied» al leer `perfiles` y al llamar `rls_auto_enable()`, y el Security Advisor no muestra avisos.
- **Paso 2 hecho** el 2026-12-06: Claude cargó las cuatro direcciones de regreso en el navegador integrado (un primer intento a mano no había quedado guardado). La cuarta, `exps://*.on.expo.app/**`, se sumó después: el túnel de Expo con SDK 58 usa esas direcciones, que `exp://**` no cubre, y Supabase mandaba de vuelta a `localhost`. Comprobado en los registros de Supabase: acepta `motoya://auth-callback` y las direcciones de túnel (`exp://….exp.direct/--/auth-callback` y `exps://….on.expo.app/--/auth-callback`), y rechaza las de IP (`exp://192.168.0.80:8081/--/auth-callback`), por la regla del paso 2.
- **Web de prueba en la VPS, el 2026-12-09** ([decisión 0021](decisiones/0021-app-web-de-prueba-en-la-vps.md)): Claude, en el navegador integrado y con la sesión que abrió el dueño, hizo dos cambios.
  - Sumó la quinta dirección de regreso, la de la web de prueba (`https://<nombre de la VPS>/**`, que no se anota acá porque el repositorio es público).
  - **Cerró el registro de cuentas nuevas** (*Authentication → Sign In / Providers → Allow new users to sign up*, apagado), para que en este proyecto solo cargue datos el dueño. Antes comprobó que el proyecto tenía una sola cuenta, confirmada y con su perfil. Para crear otra cuenta de prueba hay que prenderlo un momento y volver a apagarlo.
- **Confirmación de mail prendida**, como viene por defecto (paso 4).
- **Paso 3 hecho** el 2026-12-06: proyecto `MotoYa` de Google Cloud (ID `motoya-516915`), en modo de prueba, con un usuario de prueba, y cliente web «MotoYa Supabase». Claude lo armó en el navegador integrado y activó Google en Supabase con el Client ID; el Client secret lo pegó a mano el dueño de la cuenta. Comprobado: Supabase tiene Google activo y manda a Google con ese cliente. El primer ingreso desde el iPhone creó la cuenta en Supabase, pero el teléfono terminó en `localhost` en vez de volver a Expo Go (la regla de las IP del paso 2).
- **Ingreso con Google comprobado** el 2026-12-06, en un iPhone con Expo Go y `npx expo start --tunnel`: volvió a la app, pidió completar el perfil y lo guardó. En Supabase quedaron una cuenta de Google con su fila en `perfiles` y ninguna cuenta con datos de registro pendientes (se miró solo con conteos, sin leer datos personales).
- **PKCE con `S256` comprobado** el 2026-12-06, después de sumar `cripto-web.ts`: el pedido de Google desde el iPhone llega a Supabase con `code_challenge_method=s256` (antes, `plain`).
- La clave vieja `anon` sigue habilitada. La app no la usa (usa la publishable key); deshabilitarla está en [Claves de Supabase y verificación en dos pasos](roadmap/claves-y-mfa.md).

## Pendiente

- Perfiles públicos en Supabase (nombre y moto, sin DNI, teléfono ni patente) para que otras personas los vean.
- Cambiar el mail o el teléfono desde *Mi perfil*.
- Publicar la app de Google (sacarla del modo de prueba) antes del lanzamiento.
- Configurar el SMTP de Supabase con `no-reply@motosargentina.com` (paso 5). La contraseña de la casilla va solo en el panel de Supabase.
