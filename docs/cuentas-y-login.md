# Cuentas e inicio de sesión

Cómo funcionan las cuentas de MotoYa y qué hay que configurar para que anden de verdad.

## Cómo funciona

- **Crear cuenta con mail y contraseña.** El registro tiene 4 pasos: *Tus datos* (nombre completo, DNI, teléfono), *Tu cuenta* (mail y contraseña), *Tu moto* (¿tenés moto? y, si tenés, marca, modelo, año y patente) y *Revisá*.
- **Ingresar con mail y contraseña.** El mail es el usuario.
- **Continuar con Google.** Sirve para entrar y para crear la cuenta. La primera vez, después de Google se pide *Completá tu perfil*: nombre completo (viene de Google, se puede corregir), DNI, teléfono y moto.
- **Confirmación de mail.** Si Supabase tiene activada la confirmación (viene así por defecto), después de crear la cuenta se muestra *Revisá tu mail*. El enlace del mail abre la app y entra directo.
- **Cerrar sesión** desde *Mi perfil*.

Las cuentas las maneja **Supabase Auth**. El perfil (nombre completo, DNI, teléfono y moto) se guarda en la tabla `perfiles`, que cada persona solo puede leer y editar para su propia cuenta. El mail no se repite en la tabla: sale de la cuenta.

Las publicaciones, el market, los viajes y los chats **siguen siendo datos de prueba del teléfono**; pasan a Supabase en los próximos pasos de la etapa 1 (ver [roadmap.md](roadmap.md)).

### Modo de prueba (sin Supabase)

Si faltan las variables de Supabase, la app funciona como antes: el registro crea un perfil solo en el teléfono, sin contraseña y sin Google. La bienvenida lo avisa.

## Piezas del código

| Archivo | Qué hace |
| --- | --- |
| `src/lib/supabase.ts` | Crea el cliente de Supabase con las variables `EXPO_PUBLIC_…`. Sin ellas, `supabase` es `null` (modo de prueba). |
| `src/lib/cuenta.ts` | Crear cuenta, ingresar, Google, cerrar sesión, cargar y guardar el perfil. Traduce los errores de Supabase a mensajes en español. |
| `src/lib/sesion.ts` | Sigue la sesión de Supabase y decide qué se ve: bienvenida, *Completá tu perfil*, un error de conexión o la app. |
| `src/app/(auth)/` | Bienvenida, `registro`, `ingresar` y `confirmar-mail`. |
| `src/app/completar-perfil.tsx` | Datos que faltan después de Google (o si el DNI ya estaba usado). |
| `src/app/auth-callback.tsx` | Adonde vuelve la app desde Google o desde el mail de confirmación. |
| `supabase/schemas/perfiles.sql` | La tabla `perfiles` con sus reglas de acceso. |

## Qué pasa al entrar

Al abrir la app, la pantalla de inicio queda hasta que se cargan los datos guardados en el teléfono y se sabe si hay sesión. Después, `src/lib/sesion.ts` escucha a Supabase y, cada vez que cambia la sesión:

1. **Sin sesión:** borra los datos de la app del teléfono y muestra la bienvenida.
2. **Con sesión:** busca el perfil en `perfiles`.
   - Si no existe pero la cuenta trae los datos del registro, crea el perfil con ellos. Al crear la cuenta con mail y contraseña, esos datos (nombre, DNI, teléfono y moto) se guardan junto con la cuenta en Supabase, porque si hay que confirmar el mail el perfil recién se puede crear en el primer ingreso.
   - Si tampoco hay datos del registro (primera vez con Google), muestra *Completá tu perfil*.
3. **Con perfil:** entra a la app. Si es la misma cuenta que ya estaba en el teléfono, conserva sus datos; si es otra, carga una comunidad de prueba nueva.

Casos especiales:

- **Sin conexión:** si el perfil de esa cuenta ya estaba en el teléfono, se sigue usando. Si no, aparece *No pudimos entrar* con *Reintentar* y *Cerrar sesión*.
- **DNI repetido:** si el DNI ya está en otra cuenta, vuelve a *Completá tu perfil* con el aviso para corregirlo.
- Si llegan dos cambios de sesión seguidos, solo cuenta el último.
- La renovación automática de la sesión no repite este proceso. La sesión la recuerda Supabase; el estado de `sesion.ts` no se guarda en el teléfono.

## Configuración (una sola vez)

### 1. Proyecto de Supabase

1. Crear un proyecto gratis en [supabase.com](https://supabase.com).
2. En **SQL Editor**, pegar el contenido de `supabase/schemas/perfiles.sql` y tocar **Run**.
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
- `http://localhost:8081/**` — la versión web en la computadora.

### 3. Google

1. En [Google Cloud Console](https://console.cloud.google.com) crear un proyecto y, en **Google Auth Platform → Clients**, un cliente OAuth de tipo **Web application**.
2. En **Authorized redirect URIs** poner la dirección que muestra Supabase en **Authentication → Providers → Google** (`https://TU-PROYECTO.supabase.co/auth/v1/callback`).
3. Copiar el **Client ID** y el **Client secret** de Google en ese mismo panel de Supabase y activar Google.

El ingreso con Google se hace en el navegador del teléfono (no hace falta una librería nativa), así que en principio también anda en Expo Go. Todavía no se probó con un proyecto real de Supabase. Para publicar en las tiendas conviene un *development build* (ver la skill `expo-dev-client`).

### 4. Confirmación de mail (opcional)

Por defecto Supabase pide confirmar el mail antes de entrar. Para probar más rápido se puede apagar en **Authentication → Providers → Email → Confirm email**. En producción conviene dejarla prendida.

## Pendiente

- *¿Olvidaste tu contraseña?* (recuperar la contraseña por mail).
- Perfiles públicos en Supabase (nombre y moto, sin DNI, teléfono ni patente) para que otras personas los vean.
- Cambiar el mail o el teléfono desde *Mi perfil*.
