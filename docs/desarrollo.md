# Desarrollo

Cómo está armado el entorno de trabajo: versiones, dependencias, variables, revisión automática, pruebas, archivos de configuración y herramientas. Para probar la app rápido alcanza con el [README de la raíz](../README.md).

## Versiones de Node y npm

- Para correr la app alcanza con **Node.js 20** o superior.
- Para cambiar dependencias (cualquier cosa que regenere `package-lock.json`) hay que usar **Node 24 con npm 11**, la misma versión que usa la revisión automática. npm 10 interpreta distinto los `overrides` de `package.json` y deja un `package-lock.json` diferente.
- `npm ci` instala exactamente lo que dice `package-lock.json`, sin modificarlo. `npm install` puede actualizarlo.

## Dependencias

- Para agregar una librería se usa siempre `npx expo install <paquete>`: elige la versión compatible con Expo SDK 58. Nunca `npm install <paquete>` a secas.
- `npx expo-doctor` revisa problemas de dependencias y de configuración; `npx expo install --fix` corrige versiones incompatibles.
- Una librería con código nativo no funciona en Expo Go: necesita un *development build* (`npx expo run:android`, `npx expo run:ios` o `eas build --profile development`).
- `expo-secure-store` (Keychain en iOS, Keystore en Android) guarda el perfil propio y la clave de la sesión. `expo-crypto` cifra la sesión de Supabase (AES-GCM), da el SHA-256 y los números aleatorios del PKCE (`src/lib/cripto-web.ts`, [decisión 0012](decisiones/0012-webcrypto-con-expo-crypto-para-pkce.md)) y no necesita complemento en `app.json`. Las dos vienen incluidas en Expo Go. Ver [decisión 0008](decisiones/0008-perfil-en-almacenamiento-seguro.md).
- `expo-haptics` hace vibrar el teléfono al marcar un «me gusta» y al aceptar o terminar un pedido. Es un módulo oficial de Expo, viene en Expo Go y no pide permisos.
- `expo-widgets` dibuja la isla dinámica del iPhone (una Live Activity) con las piezas de SwiftUI de `@expo/ui`, y su complemento en `app.json` arma la extensión de iOS. Es oficial de Expo, pero **no viene en Expo Go**, donde importarlo hace caer la app: por eso se carga solo desde `mostrarEnLaIsla` (`src/lib/viaje-en-curso.ts`), cuando el módulo está. Se ve con la [app de prueba propia](#app-de-prueba-propia-development-build). Ver [decisión 0014](decisiones/0014-isla-dinamica-con-expo-widgets.md).
- Para la pestaña Mapa ([decisión 0016](decisiones/0016-mapa-propio-con-maplibre.md), configuración en [mapa-y-ubicacion.md](mapa-y-ubicacion.md)):
  - `maplibre-gl` ^5.24.1 (licencia BSD) dibuja el mapa propio, el mismo en la web y en el teléfono, dentro de un componente DOM de Expo (`'use dom'`): en el teléfono corre en una vista web, también en Expo Go, sin nada nativo. Se queda en la versión 5: la 6 carga una parte (su *worker*) desde un archivo aparte que el empaquetador de Expo no sirve.
  - `expo-location` da la ubicación y el buscador de direcciones del sistema. Viene en Expo Go. Su complemento en `app.json` deja solo el permiso «mientras usás la app».
- Para las fotos de los artículos del Market ([decisión 0025](decisiones/0025-fotos-de-articulos-en-el-telefono.md), detalle en [market-y-fotos.md](market-y-fotos.md)), tres módulos oficiales de Expo que vienen en Expo Go:
  - `expo-image-picker` ~58.0.10 abre la galería y la cámara. Su complemento en `app.json` lleva los textos de los permisos de fotos y de cámara, y bloquea el del micrófono (no se graban videos);
  - `expo-image-manipulator` ~58.0.16 achica cada foto y la vuelve a codificar en JPEG, lo que le saca los metadatos EXIF (entre ellos, la ubicación);
  - `expo-file-system` ~58.0.17 copia las fotos a la carpeta de la app y las borra al cerrar sesión. Ya llegaba como parte de `expo`; ahora va declarado porque la app lo importa.
- `babel-preset-expo` ~58.0.0 (solo de desarrollo) es el preset que usa `babel.config.js`. Llega igual como parte de `expo`, pero va declarado porque el archivo lo nombra: así no depende de cómo `npm` acomode las carpetas. `npx expo install` lo anotó en `dependencies`; se pasó a mano a `devDependencies`, porque solo sirve para armar la app.
- `@resvg/resvg-js` (solo de desarrollo, licencia MPL-2.0) dibuja los PNG del ícono a partir del SVG; no viaja en la app. Ver [Íconos y fuentes](#íconos-y-fuentes) y la [decisión 0011](decisiones/0011-identidad-visual-el-saludo.md).
- Los `overrides` de `package.json` fuerzan versiones corregidas de `glob` y `minimatch` ([decisión 0005](decisiones/0005-overrides-de-dependencias-por-seguridad.md)) y `test-exclude` 7, para que la cobertura de Jest no use `glob` 7 ([decisión 0009](decisiones/0009-test-exclude-7-sin-glob-7.md)). No se quitan sin revisar esas decisiones. No se usa `npm audit fix --force`, porque cambia versiones mayores de Expo y React Native.

## Íconos y fuentes

Cómo se usan está en [identidad-visual.md](identidad-visual.md); acá, de dónde salen.

- **Ícono:** `npm run iconos` corre `scripts/generar-iconos.ts`, que define la Y y escribe:
  - los PNG de `assets/images/` (`icon.png`, `android-icon-foreground.png`, `android-icon-monochrome.png`, `splash-icon.png` y `favicon.png`);
  - el ícono de iOS (`assets/expo.icon/icon.json` y la capa `Assets/saludo.svg`);
  - el dibujo en SVG de `assets/marca/`.

  Para cambiar el ícono se cambia el script y se vuelve a correr; nunca se edita un PNG a mano. Las pruebas de `scripts/__tests__/generar-iconos.test.ts` revisan lo que no se tiene que romper: el ícono general lleno hasta el borde, el monocromo blanco y sin sombra, y el frente de Android dentro de la zona segura.
- **Fuentes:** `assets/fonts/` tiene los cinco cortes de Archivo que usa la app y su licencia (`OFL.txt`, SIL Open Font License 1.1). Salen de la descarga oficial de Google Fonts (familia Archivo, versión `v25` de `fonts.gstatic.com`), que trae cada corte como un archivo fijo. Para controlar que no cambien, estas son sus huellas SHA-256:

  | Archivo | SHA-256 |
  | --- | --- |
  | `Archivo-Regular.ttf` | `36ce8e83756505d014a7353ae332abc19740448fba9a67007b54923ed2899bfd` |
  | `Archivo-SemiBold.ttf` | `6e897cf60256b823bd1c69d62aab9c2950a5ad08ca4f4effd47cc911ce7b54c4` |
  | `Archivo-Bold.ttf` | `fb0d3a7cf205466ed1147911f81dc80788b8e42b8b3b7602f25937a9224654f6` |
  | `ArchivoCondensed-ExtraBold.ttf` | `575a2168870593473008210220eb12d12ba2f81507b2ace8c553ba257d45ce26` |
  | `ArchivoSemiExpanded-Black.ttf` | `1ca76384a64fe7bf97b512aecabb0db83b3d09b0798cc243a781706102c317d1` |

  No se usa `@expo-google-fonts/archivo` porque solo trae el ancho normal, y la marca y los títulos usan otros anchos.

## Variables de entorno

- Van en `.env.local`, en la raíz (no se sube a GitHub): `EXPO_PUBLIC_SUPABASE_URL` y `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Cómo conseguirlas: [cuentas-y-login.md](cuentas-y-login.md).
- La pestaña Mapa no lleva ninguna clave en la app. La de la ruta (Stadia Maps) no es una variable de la app: es el secreto `STADIA_MAPS_API_KEY` de las funciones de Supabase ([mapa-y-ubicacion.md](mapa-y-ubicacion.md#2-funci%C3%B3n-de-supabase)). Lo mismo el interruptor del servidor de rutas propio: los secretos `PROVEEDOR_DE_RUTAS`, `VALHALLA_URL` y `VALHALLA_TOKEN` ([MotoYa Maps](motoya-maps.md#el-interruptor)).
- El servidor de rutas propio tiene su propia plantilla, `infra/valhalla/.env.example` (`DOMINIO` y `VALHALLA_TOKEN`), que se copia como `.env` en el servidor, nunca en el repositorio ([pasos](motoya-maps.md#servidor-de-rutas-propio)). En el servidor de prueba se le suma `COMPOSE_FILE`, que viene comentada en la plantilla ([servidor de prueba](motoya-maps.md#servidor-de-prueba)).
- La [versión web de prueba en la VPS](#app-web-de-prueba-en-la-vps) usa las mismas dos variables, del proyecto de prueba, en un `.env` que está solo en el servidor (`/opt/motoya-web/.env`).
- `.env.example` es la plantilla, y sí se sube: se copia como `.env.local` (en PowerShell, `Copy-Item .env.example .env.local`) y se completan los valores. Trae las variables vacías y nunca lleva valores reales.
- Sin esas variables, o con los valores vacíos, la app funciona en **modo de prueba**: todo queda en el teléfono.
- Si se agrega una variable nueva, se suma a `.env.example` (vacía y con un comentario), a esta sección y a `CLAUDE.md`.
- Una carpeta de trabajo de git (las de `.claude/worktrees/`) no trae el archivo de variables, porque no se sube. Para probar esa rama en el teléfono hay que copiarlo a esa carpeta y arrancar Expo desde ahí, con el Expo de la carpeta principal frenado: si sigue corriendo el de la carpeta principal, el teléfono muestra lo que tenga esa carpeta (por lo general `main`), no la rama.

## Probar en el teléfono

- `npm start` sirve la app por la red de la casa: la computadora y el teléfono tienen que estar en la misma wifi, y a veces el firewall de Windows no deja pasar.
- `npm run telefono` (`expo start --go --tunnel`) la sirve por un túnel de Expo, así que anda desde cualquier red, también con datos móviles. Es más lento que la red de la casa.
  - `--go` abre siempre Expo Go, también el día que se instale `expo-dev-client` (ver [App de prueba propia](#app-de-prueba-propia-development-build)).
  - `--tunnel` usa el túnel propio de Expo: no hace falta instalar ngrok. Pide haber entrado con una cuenta de Expo (`npx expo login`, una sola vez). Según la [documentación de Expo](https://docs.expo.dev/more/expo-cli/#tunneling), en el iPhone Expo Go tiene que tener abierta la misma cuenta.
  - No lleva `--clear`: así Expo reusa lo que ya armó. Vaciar la caché hace todo más lento. El 2026-12-08, con `--clear`, el servidor tardó 18 s en arrancar, 10 s en armar la app y 4,5 s en armar el mapa la primera vez que se entró a la pestaña. Solo hace falta después de cambiar `babel.config.js` o el `.env.local`, y se suma así: `npm run telefono -- --clear`.
- En modo desarrollo, la primera vez que entrás al Mapa tarda unos segundos: la pestaña es una página web aparte (un componente DOM) que Expo arma (210 archivos, con MapLibre) y el teléfono baja por el túnel (3,4 MB, unos 750 KB comprimido, 1,3 s desde la PC). Después queda armada mientras la app siga abierta. En una compilación de la tienda esa página va dentro de la app, ya armada y más chica.
- La dirección del túnel es pública, aunque difícil de adivinar: quien la tenga puede bajar la versión de desarrollo de la app, con su código y la clave publicable de Supabase (que igual es pública). Frená Expo (Ctrl+C) cuando termines de probar.

## App de prueba propia (development build)

Expo Go alcanza para casi todo, pero no trae la isla dinámica (`expo-widgets`) ni las notificaciones push. Para eso hay que compilar una app de prueba propia con EAS, en la nube de Expo: no hace falta una Mac. Los perfiles están en `eas.json` y el identificador de la app es `com.motosargentina.app` ([decisión 0014](decisiones/0014-isla-dinamica-con-expo-widgets.md)).

Hace falta:

- una cuenta paga de Apple Developer (USD 99 por año), la misma que pide la App Store;
- una cuenta de Expo;
- un iPhone con iOS 16.1 o posterior y el Modo desarrollador activado (Ajustes → Privacidad y seguridad).

**La cuenta de Apple Developer desde Argentina** (2026-12-10, cuando el dueño se inscribió):

- La app Apple Developer del iPhone rechaza el DNI argentino en la verificación automática («Invalid Submission: the ID you submitted isn't accepted for your region or doesn't match the document type you selected»), aunque la región de la cuenta sea Argentina y el nombre coincida con el documento.
- La inscripción por la web ([developer.apple.com/account](https://developer.apple.com/account), *Enroll*) sí deja pagar (US$ 99, en dólares). Después Apple pide verificar la identidad a mano: manda un mail desde `developer@email.apple.com` con un enlace para subir el pasaporte o el DNI a `developer.apple.com/contact/file-upload/`. La activación tarda hasta 2 días hábiles.
- Antes de pagar, el nombre del Apple ID tiene que ser igual al del documento, con todos los nombres y apellidos (se cambia en [account.apple.com](https://account.apple.com), *Información personal*). Si la tarjeta es de otra persona, Apple igual pide el documento del desarrollador.
- El documento se sube solo en esa página de Apple, con fotos sin reflejos, una por cara. Nunca va al repositorio ni a ningún otro lado.

La primera vez:

1. `npx expo install expo-dev-client`. Se suma recién ahora porque, instalado, `npx expo start` deja de abrir Expo Go por defecto.
2. `npx eas-cli@latest login` con la cuenta de Expo y `npx eas-cli@latest init`, que crea el proyecto en Expo y suma su id a `app.json`.
3. `npx eas-cli@latest device:create` para registrar el iPhone: da un enlace que se abre en el teléfono.
4. `npx eas-cli@latest build --profile development --platform ios`. Pide entrar con el Apple ID (la contraseña y el código los escribe el dueño de la cuenta) y arma los certificados solo.
5. Al terminar, se instala desde el QR de la página de la compilación.

Después, para trabajar: `npx expo start --dev-client --tunnel`, y se abre con la app de prueba, no con Expo Go. Los cambios de código llegan al instante, igual que en Expo Go. Solo hay que volver a compilar cuando se suma algo nativo: un paquete con código nativo o un cambio en `app.json`. Para seguir con Expo Go: `npm run telefono` (ver [Probar en el teléfono](#probar-en-el-tel%C3%A9fono)).

Para ver la isla: con una moto cargada, aceptá un pedido en Viajes → Llevar y salí de la app. «Llegamos» o «Lo entregué» la apagan, y también cerrar sesión.

## Probar en el emulador de Android (Windows)

Para probar Android sin teléfono, en la misma PC.

**Preparar la PC (una sola vez):**

1. Instalar [Android Studio](https://developer.android.com/studio). En *SDK Manager*, bajar un SDK reciente y las *Android SDK Platform-Tools*.
2. En *Device Manager*, crear un emulador (por ejemplo un Pixel, con una imagen que traiga Google Play) y arrancarlo.
3. Definir las variables de entorno de Windows y abrir una terminal nueva:
   - `ANDROID_HOME` = `%LOCALAPPDATA%\Android\Sdk`;
   - sumar `%ANDROID_HOME%\platform-tools` al `PATH`;
   - para compilar (camino B), `JAVA_HOME` apuntando a un JDK 17. Sirve el que trae Android Studio: `C:\Program Files\Android\Android Studio\jbr`.

**Camino A, con Expo Go (sin compilar):** con el emulador abierto, `npm run android`. Expo instala Expo Go en el emulador y abre la app. Alcanza para todo lo que ya anda en Expo Go, el mapa incluido (es un componente DOM). No cambia nada del repositorio.

**Camino B, compilando una app de prueba propia en la PC:** hace falta cuando se suma una librería con código nativo que Expo Go no trae.

1. `npx expo install expo-dev-client`, si todavía no está (ver [App de prueba propia](#app-de-prueba-propia-development-build): instalado, `npx expo start` deja de abrir Expo Go por defecto, y para seguir con Expo Go se usa `--go`). Es un cambio de dependencias: va con su entrada en el registro de cambios.
2. `npx expo run:android` compila con Gradle e instala la app en el emulador. Genera la carpeta `android/`, que no se sube (está en `.gitignore`) y nunca se edita a mano: lo nativo se configura en `app.json`.
3. Después, para trabajar: `npx expo start --dev-client`. Solo se vuelve a compilar al sumar algo nativo o cambiar `app.json`.

`expo-widgets` (la isla dinámica) es solo de iOS y no afecta a Android.

### Armar un APK para probar

Un APK *release* lleva el JavaScript adentro: se instala en cualquier Android (o en el emulador) y anda sin la PC. Se armó así por primera vez el 2026-12-09, en Windows 10, sin Android Studio. Está firmado con la clave de depuración que genera Expo (`CN=Android Debug`): sirve para probar, **nunca** para la Play Store.

**Herramientas (una sola vez):**

1. Java: `winget install --id Microsoft.OpenJDK.17 -e`, y `JAVA_HOME` = `C:\Program Files\Microsoft\jdk-17.0.21.103-hotspot` (la carpeta cambia con la versión).
2. SDK de Android sin Android Studio: las *command-line tools* de Google (`commandlinetools-win-…_latest.zip` de `dl.google.com/android/repository/`) descomprimidas en `%LOCALAPPDATA%\Android\Sdk\cmdline-tools\latest`, y `ANDROID_HOME` = `%LOCALAPPDATA%\Android\Sdk`.
3. Con `sdkmanager` (desde Git Bash, porque `cmd` corta los argumentos en el `;`): aceptar las licencias (`yes | sdkmanager.bat --licenses`) e instalar `platform-tools`, `platforms;android-37.0`, `build-tools;37.0.0`, `ndk;27.1.12297006` y `cmake;3.22.1` (las versiones que pide React Native, en `node_modules/react-native/gradle/libs.versions.toml`), más **CMake 4.1.2** (`sdkmanager.bat --install "cmake/4.1.2"`; las *command-line tools* 24 listan los paquetes con `/`).

**Las rutas largas:** el `ninja` 1.10.2 que trae CMake 3.22.1 no puede con las rutas de los objetos de C++ (`ninja: error: mkdir(...): No such file or directory`), aunque Windows tenga `LongPathsEnabled`, y pasa incluso en `C:\mya`. El `ninja` 1.12.1 de CMake 4.1.2 sí puede. Por eso `android/local.properties` lleva `cmake.dir=C:\\Users\\<usuario>\\AppData\\Local\\Android\\Sdk\\cmake\\4.1.2`. Ese archivo está dentro de `android/`, así que hay que volver a agregar la línea después de cada `prebuild`. Además conviene compilar desde una ruta corta: una carpeta de trabajo aparte, sin rama (`git worktree add --detach C:\mya HEAD`, con `npm ci` y el `.env.local` copiado). Una unidad hecha con `subst` no sirve: Node resuelve la ruta real y Gradle usa la de la unidad (`this and base files have different roots`).

**Compilar:**

1. `npx expo prebuild -p android --no-install`. Genera `android/`, pero además reescribe los scripts `android` e `ios` de `package.json`: se deshace con `git checkout -- package.json`.
2. Sumar la línea `cmake.dir` en `android/local.properties`.
3. En `android/`, con `NODE_ENV=production`: `.\gradlew.bat assembleRelease "-PreactNativeArchitectures=arm64-v8a,x86_64"` (en PowerShell va entre comillas por la coma; teléfonos de 64 bits y emulador). La primera vez tardó 8 min 23 s.
4. El APK queda en `android/app/build/outputs/apk/release/app-release.apk` (59 MB). Se instala con `adb install` o copiándolo al teléfono (permitiendo instalar apps de origen desconocido).

**Datos:** el APK toma las variables del `.env.local` de la carpeta desde donde se compila y deja la URL y la clave publicable dentro de la app. Solo se compila con las del proyecto de **prueba** («MotoYa»), nunca con las de «MotoYa Producción». Sin `.env.local`, queda en modo de prueba.

**Caché de Metro:** el primer APK se armó antes de `metro.config.js`, cuando la caché de Metro (`%TEMP%\metro-cache`) era una sola para todas las carpetas. El componente DOM del mapa apuntaba a la ruta de otra copia (`Unable to resolve "./../../…/mapa-de-paradas.tsx" from "node_modules\expo\dom\entry.js"`), y se arregló borrando esa carpeta. Con `metro.config.js`, cada copia guarda su caché en `node_modules/.cache/metro` y ya no debería pasar.

## App web de prueba en la VPS

Desde el 2026-12-09, la versión web se publica sola en la VPS del [servidor de rutas de prueba](motoya-maps.md#servidor-de-prueba), con contraseña, para que el dueño la use como si estuviera publicada ([decisión 0021](decisiones/0021-app-web-de-prueba-en-la-vps.md)). Apunta al proyecto de Supabase **de prueba** («MotoYa», EE.UU.), nunca a «MotoYa Producción».

- **Dirección:** el nombre que Hostinger le da a la VPS (termina en `.hstgr.cloud` y está en el panel de Hostinger), con HTTPS de Let's Encrypt. No se anota acá porque el repositorio es público.
- **Contraseña:** usuario y contraseña del navegador (`auth_basic` de nginx). Mientras el archivo esté vacío, nadie entra.
- **Se actualiza sola:** cada 10 minutos, el temporizador `motoya-web-actualizar.timer` corre `infra/web-prueba/actualizar.sh`, que se fija si `main` tiene un commit nuevo y, si lo tiene:
  1. baja ese commit de GitHub;
  2. lo arma con `npm ci` y `npx expo export -p web` en un contenedor `node:24-slim`, como usuario sin privilegios, sin capacidades, con un tope de 3 GB de memoria, 2 núcleos y 25 minutos;
  3. si quedó una página válida, la publica cambiando el enlace `/var/www/motoya-prueba/actual`, de una sola vez, y guarda las 3 últimas versiones en `versiones/`;
  4. si algo falla, sigue la versión de antes y no reintenta ese commit hasta que `main` cambie.
- **Qué va en el servidor:**
  - `/opt/motoya-web/`: el script, el `.env` (solo `root`: `EXPO_PUBLIC_SUPABASE_URL` y `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` del proyecto de prueba), la caché de npm (`cache-npm/`) y las marcas `.publicado` y `.fallido`;
  - `/etc/systemd/system/motoya-web-actualizar.service` y `.timer`;
  - `/etc/nginx/sites-available/motoya-prueba.conf` (de `infra/web-prueba/nginx.conf`, con `__DOMINIO__` reemplazado) y su enlace en `sites-enabled/`;
  - `/etc/nginx/motoya-prueba.htpasswd`, la contraseña, y `/var/www/motoya-prueba/`, lo publicado.

**Instalación** (como `root`, con los archivos de `infra/web-prueba/` copiados en `/opt/motoya-web/`):

1. Crear el `.env` con las dos variables del proyecto de prueba (`chmod 600`).
2. Activar solo el primer bloque de `nginx.conf` (el del puerto 80), recargar nginx y sacar el certificado: `certbot certonly --webroot -w /var/www/letsencrypt -d <dominio>`. Certbot lo renueva solo, por el mismo camino.
3. Copiar `nginx.conf` completo, con el dominio, a `sites-available/motoya-prueba.conf`; crear el archivo de contraseñas vacío (`install -m 640 -o root -g www-data /dev/null /etc/nginx/motoya-prueba.htpasswd`); `nginx -t` y recargar.
4. Copiar las unidades a `/etc/systemd/system/`, `systemctl daemon-reload`, correr una vez `systemctl start motoya-web-actualizar.service` y prender el temporizador: `systemctl enable --now motoya-web-actualizar.timer`.

El script y las unidades no se actualizan solos: si cambian en `main`, se vuelven a copiar a mano.

**Poner o cambiar la contraseña** (en la VPS; pide la contraseña dos veces sin mostrarla):

```sh
printf 'motoya:%s\n' "$(openssl passwd -6)" > /etc/nginx/motoya-prueba.htpasswd
```

**Mirar cómo anda:** `systemctl list-timers motoya-web-actualizar.timer` (la próxima pasada) y `journalctl -u motoya-web-actualizar.service` (lo que hizo cada pasada). **Volver a una versión anterior:** `ln -sfn versiones/<commit> /var/www/motoya-prueba/actual`.

**Supabase:** para entrar con Google o confirmar el mail desde esta dirección, tiene que estar entre las permitidas del proyecto de prueba (*Authentication → URL Configuration → Redirect URLs*, `https://<dominio>/**`). Y como la usa solo el dueño, el proyecto de prueba tiene que tener cerrado el registro de cuentas nuevas (*Authentication → Sign In / Providers*) una vez creada la suya. Las dos cosas quedaron hechas el 2026-12-09 ([proyecto actual](cuentas-y-login.md#proyecto-actual)).

**Apagarla:** `systemctl disable --now motoya-web-actualizar.timer`, borrar el enlace de `sites-enabled/` y recargar nginx; después, si no se va a usar más, borrar `/opt/motoya-web`, `/var/www/motoya-prueba`, el archivo de contraseñas, las unidades y el certificado (`certbot delete --cert-name <dominio>`).

## Base de datos: migraciones de Supabase

La estructura de la base vive en `supabase/migrations/`, un archivo SQL por cambio, con la versión (fecha y hora) adelante del nombre. Es la única fuente: los dos proyectos de Supabase, «MotoYa» (prueba) y «MotoYa Producción», se arman aplicando esas mismas migraciones en orden, y cada cambio pasa por un pull request (gestión de cambios, control 8.32). Hasta el 2026-12-10 la tabla estaba en `supabase/schemas/perfiles.sql` y se pegaba a mano en el SQL Editor; ese archivo se borró.

| Archivo | Para qué |
| --- | --- |
| `supabase/migrations/20261206144502_crear_perfiles.sql` | Crea `perfiles`, prende RLS y deja a cada persona leer, crear y editar solo su fila. |
| `supabase/migrations/20261206144626_ajustar_permisos.sql` | Saca los permisos que el proyecto da por defecto a `anon` y `authenticated` (todos, también borrar y vaciar) y cierra `rls_auto_enable()` a la API. |
| `supabase/config.jsonc` | Configuración de la CLI, creada con `npx supabase init` (`project_id: motoya`). Solo sirve para una base local. |
| `supabase/.gitignore` | Deja fuera del repositorio `.temp/` (el proyecto vinculado y otros datos de la CLI) y los archivos `.env` de Supabase. |
| `supabase/README.md` | El texto que deja `supabase init`. |

Las dos migraciones son las que se aplicaron el 2026-12-06 en el proyecto de prueba con el conector de Supabase. Se bajaron tal cual con `npx supabase migration fetch --remote`, así que su contenido y su versión coinciden con el historial del proyecto (`npx supabase migration list --remote` muestra las dos del lado local y del remoto).

**La CLI** se usa con `npx supabase` (3.6.0 el 2026-12-10). No es una dependencia del proyecto. Para entrar a los proyectos hace falta `npx supabase login`, que abre el navegador y guarda en la PC un token con acceso a **toda** la cuenta de Supabase, los dos proyectos incluidos; se cierra con `npx supabase logout` (pendiente en [Claves de Supabase y verificación en dos pasos](roadmap/claves-y-mfa.md)). `npx supabase link --project-ref <ref>` elige el proyecto y lo anota en `supabase/.temp/`, en cada copia del proyecto por separado.

**Sin base local:** la PC no tiene Docker, que la CLI necesita para levantar una base local y para generar migraciones comparando esquemas. Por eso las migraciones se escriben a mano y la primera prueba es el proyecto de prueba:

1. `npx supabase migration new <nombre>` crea el archivo con la versión. Se escribe el SQL ahí, con RLS y permisos explícitos en cada tabla nueva ([Seguridad por fila](roadmap/seguridad-por-fila-rls.md)).
2. `npx supabase migration list --remote` muestra a qué proyecto está vinculada la CLI y qué migraciones le faltan. Antes de aplicar, confirmar que es «MotoYa».
3. `npx supabase db push` aplica en ese proyecto las migraciones que le faltan.
4. Revisar el Security Advisor y probar las reglas con la app.
5. Recién después, vincular «MotoYa Producción» y repetir los pasos 2 y 3.

Reglas:

- **Nunca editar una migración ya aplicada:** su versión queda en el historial del proyecto y no se vuelve a correr. Un arreglo es una migración nueva.
- **Nunca `npx supabase config push`:** subiría la configuración local de `config.jsonc` (Auth, direcciones de regreso, mails) encima de la de los proyectos.

## Revisión automática (CI)

`.github/workflows/ci.yml` corre en GitHub Actions en cada pull request y en cada cambio en `main`, con Node 24:

1. `npm ci --no-audit --no-fund`
2. `npm run lint`
3. `npm run typecheck`
4. `npx jest --ci`
5. `npm run docs:check`: revisa la documentación (ver *Documentación*, más abajo).

Todos los pasos son del mismo job, **Lint, tipos y pruebas**, que la protección de `main` exige para fusionar. Si se le cambia el nombre, la protección queda esperando un check que ya no existe. Si llega un cambio nuevo a la misma rama, la revisión anterior se cancela.

## Ramas y pull requests

- **Cuando se mergea un PR, su rama se borra.**
  - En GitHub se borra sola: el repositorio tiene activada la opción *Automatically delete head branches* (en GitHub, *Settings → General → Pull Requests*).
  - La copia local se borra a mano con `git fetch --prune` y `git branch -d <rama>`.
  - Si la rama está abierta en otra carpeta de trabajo de git (un *worktree*, como las de `.claude/worktrees/`), no se puede borrar hasta cerrar esa carpeta.
- Una rama borrada por error se recupera desde la página de su PR, con *Restore branch*.

## Pruebas

- `npm test` corre todas. Un archivo: `npx jest src/lib/__tests__/validacion.test.ts`. Por nombre: `npx jest -t "cerrar sesión"`.
- Viven en carpetas `__tests__/` al lado del código (`src/lib`, `src/store`, `src/components/mapa`, `scripts` y `supabase/functions/calcular-ruta`). Importan `describe`, `it` y `expect` desde `@jest/globals`, porque TypeScript 6 ya no carga solo los tipos de `@types/`.
- `jest.setup.js` reemplaza AsyncStorage y `expo-secure-store` por versiones de prueba en memoria, y `expo-crypto` por una que cifra con AES-GCM de verdad, calcula SHA y genera números aleatorios usando el `crypto` de Node.
- Las del store usan `useAppStore.getState()` y antes de cada prueba lo vuelven a cero con la acción `cerrarSesion()` del store.
- No hay una versión de prueba de Supabase: solo se prueban funciones que no lo llaman (por ejemplo `datosDeRegistro` y `nombreDeLaCuenta` de `src/lib/cuenta.ts`). Por eso conviene dejar esa lógica en funciones aparte.
- Lo mismo con las funciones de Supabase: su `index.ts` corre en Deno (`npm:`, `Deno.serve`) y no se prueba; lo que hacen sin red va en archivos aparte (`supabase/functions/calcular-ruta/ruta.ts` y `cotizacion.ts`), que Jest y TypeScript sí revisan. Entre ellos se importan con la extensión `.ts`, como pide Deno.
- **Comparar rutas:** `npm run rutas:comparar` (`scripts/comparar-rutas.ts`) pide recorridos fijos de CABA y el GBA a Stadia y al Valhalla propio, con el código de la función, y da los tiempos de respuesta y cuánto se parecen las rutas. Usa la red y las claves de la sesión de la terminal, así que no corre en el CI; sus cuentas sí tienen pruebas. Cómo se usa: [MotoYa Maps](motoya-maps.md#comparación-con-stadia).
- **Armar la landing:** `npm run sitio:armar` (`scripts/armar-sitio.ts`) arma las páginas de `sitio/` y su `sitemap.xml` desde `sitio-fuente/`. La prueba `scripts/__tests__/armar-sitio.test.ts` falla si lo subido no está al día con la fuente, y revisa títulos, `canonical`, `sitemap.xml`, datos estructurados, código incrustado y enlaces. Ver [cómo se arman](landing.md#cómo-se-arman-las-páginas).
- **Ver la landing:** `npm run sitio` (`scripts/servir-sitio.ts`) sirve la landing estática de `sitio/` en `http://127.0.0.1:8090`, solo en la propia PC. La prueba `scripts/__tests__/servir-sitio.test.ts` comprueba que ningún pedido saque un archivo de afuera de `sitio/`. Ver [landing.md](landing.md#verla-mientras-se-trabaja).

## Archivos de configuración

| Archivo | Para qué |
| --- | --- |
| `app.json` | Nombre, ícono (verde `#0F6B45` de fondo en Android y en la pantalla de inicio), pantalla de inicio, esquema `motoya://`, tema automático, rutas tipadas (`typedRoutes`) y React Compiler. Lo nativo se configura acá: `ios/` y `android/` se generan solos. El complemento de `expo-secure-store` deja ese almacenamiento fuera de las copias de seguridad de Android. Lleva `faceIDPermission: false` porque la app no usa Face ID y así no pide ese permiso en iOS. El identificador es `com.motosargentina.app` en iOS (`bundleIdentifier`) y en Android (`package`), y el complemento de `expo-widgets` suma la extensión de la isla dinámica. El complemento de `expo-location` lleva el texto del permiso de ubicación y saca los de «siempre» y movimiento. El de `expo-image-picker` lleva los textos de los permisos de fotos y de cámara (para las fotos del Market) y bloquea el del micrófono. |
| `eas.json` | Perfiles de compilación de EAS: `development` (la app de prueba propia, para los teléfonos registrados), `preview` (como la de la tienda, para probar) y `production` (para las tiendas). El número de compilación lo lleva EAS (`appVersionSource: remote`). Ver [App de prueba propia](#app-de-prueba-propia-development-build). |
| `tsconfig.json` | TypeScript estricto y los alias `@/*` → `src/*` y `@/assets/*` → `assets/*`. Deja afuera los `index.ts` de `supabase/functions/`, que corren en Deno. `allowImportingTsExtensions` deja importar un `.ts` con su extensión: lo piden Deno, entre los archivos de una función, y Node, para que `scripts/comparar-rutas.ts` use el código de `calcular-ruta` ([decisión 0019](decisiones/0019-motoya-maps-por-etapas.md)). Sirve porque TypeScript no escribe archivos (`noEmit`). Los tipos globales de Expo (por ejemplo, los `import` de un `.css`) entran por `src/types/tipos-de-expo.d.ts`: `expo start` también los suma en `expo-env.d.ts`, pero ese archivo no va al repositorio y en CI no existe. |
| `eslint.config.js` | Reglas de `eslint-config-expo` (`npm run lint`). Ignora `dist/`, los `index.ts` de `supabase/functions/` (Deno) y `sitio/`, la landing estática, cuyo JavaScript es el kit de la skill de diseño, sin cambios. |
| `babel.config.js` | El preset de Expo (`babel-preset-expo`) para todo, menos para el archivo ya compilado de MapLibre (`node_modules/maplibre-gl/dist/`), que Metro usa tal cual. En los componentes DOM, el preset pasa el código a JavaScript viejo y suma funciones auxiliares arriba de cada archivo, y MapLibre arma sus hilos copiando sus propias funciones como texto, sin esas auxiliares. Ver [Errores conocidos](mapa-y-ubicacion.md#errores-conocidos). El patrón va como función y no como RegExp, porque al arrancar Expo carga esta configuración sin nombre de archivo para armar su caché, y Babel no acepta una RegExp sin archivo (Metro no arrancaba). Su prueba: `src/components/mapa/__tests__/babel.test.ts`. Después de cambiarlo hay que arrancar Expo con `-c`, que borra lo que Metro ya convirtió. |
| `metro.config.js` | La configuración de Metro que arma Expo (`getDefaultConfig`), con un solo cambio: la caché de lo que Metro ya convirtió va en `node_modules/.cache/metro` de cada copia del proyecto, no en la carpeta temporal de Windows (`%TEMP%\metro-cache`), que era una sola para la carpeta principal y todos los worktrees de `.claude/worktrees/`. Usa la misma clase de almacén que elige Expo, y en los builds de EAS (con `EXPO_METRO_CACHE_RESTORE_DIR` y `EXPO_METRO_CACHE_OUTPUT_DIR`) deja la caché de build de Expo como está. Ver [Errores conocidos](mapa-y-ubicacion.md#errores-conocidos) (el mapa que no arrancaba). `node_modules/` no va al repositorio, así que la caché tampoco. |
| `.prettierrc.json` | Comillas simples, 100 columnas, comas finales y `bracketSameLine`. `npm run format` formatea `src/` y `scripts/`. |
| `jest.setup.js` | Preparación de las pruebas (AsyncStorage, `expo-secure-store` y `expo-crypto` de prueba, con AES-GCM, SHA y `getRandomValues`). |
| `.env.example` | Plantilla de las variables de entorno, con los valores vacíos (ver *Variables de entorno*). |
| `.gitignore` | Deja afuera, entre otros, `node_modules/`, `.expo/`, `.env` y `.env*.local` (en cualquier carpeta, también el `.env` de `infra/valhalla/`), `ios/`, `android/`, `.obsidian/`, `infra/valhalla/datos/` (las calles que arma Valhalla) y, de la landing, `sitio/.taste-skill/` y `sitio/shots/` (lo que dejan los chequeos de la skill de diseño). |
| `.gitattributes` | Fija el fin de línea LF en `infra/valhalla/`, `infra/web-prueba/` e `infra/landing/`, que van a servidores Linux, aunque Git en Windows use `core.autocrlf`. Si no, bash y systemd no leen el script ni las unidades ([decisión 0020](decisiones/0020-servidor-de-prueba-se-actualiza-solo.md)). |
| `infra/valhalla/` | El servidor de rutas propio: `compose.yaml` (Valhalla 3.9.3 y Caddy 2.11.9, con las versiones fijas y los registros que se borran solos), `Caddyfile` (HTTPS y el token), `.env.example` y `compose.prueba.yaml` (la versión de prueba: Caddy solo dentro del servidor y topes de memoria y procesador para Valhalla). Para el servidor de prueba, también `actualizar.sh` y su temporizador de systemd (`motoya-valhalla-actualizar.service` y `.timer`), que lo actualizan solo desde `main` ([se actualiza solo](motoya-maps.md#se-actualiza-solo)). No es parte de la app ni del CI. Ver [MotoYa Maps](motoya-maps.md#servidor-de-rutas-propio) y el [servidor de prueba](motoya-maps.md#servidor-de-prueba). |
| `infra/web-prueba/` | La versión web de prueba en la VPS: `actualizar.sh` (la arma desde `main` en un contenedor y la publica), su temporizador de systemd (`motoya-web-actualizar.service` y `.timer`) y `nginx.conf` (el sitio, con contraseña y `noindex`). No es parte de la app ni del CI. Ver [App web de prueba en la VPS](#app-web-de-prueba-en-la-vps). |
| `infra/landing/` | La landing publicada en `motosargentina.com`: `actualizar.sh` (baja `sitio/` de `main` y la publica), su temporizador de systemd (`motoya-landing-actualizar.service` y `.timer`) y `nginx.conf` (HTTPS, sin registro de accesos y con cabeceras de seguridad). No es parte de la app ni del CI. Ver [landing.md](landing.md#publicada-en-motosargentinacom). |
| `sitio-fuente/` | La fuente de las páginas de la landing: la plantilla común, los datos de cada página y su contenido. `npm run sitio:armar` las arma en `sitio/` ([decisión 0024](decisiones/0024-landing-armada-con-un-generador.md)). |
| `sitio/` | La landing promocional, un sitio estático aparte de la app: `index.html`, lo que usa del kit de la skill `design-taste-frontend`, las fuentes Archivo, las insignias oficiales de las tiendas y el ícono. No se compila ni la revisan ESLint ni TypeScript. Ver [landing.md](landing.md) y la [decisión 0022](decisiones/0022-landing-estatica-en-sitio.md). |

## Editor (VS Code)

- `.vscode/extensions.json` recomienda la extensión de Expo (`expo.vscode-expo-tools`).
- `.vscode/settings.json`: al guardar (con Ctrl+S, no con el guardado automático) corrige lo que se pueda, ordena los imports y ordena los miembros.

## Agentes de IA

| Archivo | Para qué |
| --- | --- |
| `CLAUDE.md` | Guía para Claude Code: comandos, arquitectura y reglas del proyecto, incluida la regla principal de cumplir las normas ISO ([decisión 0010](decisiones/0010-cumplir-iso-27001-y-27701.md)). También explica cómo se llevan las decisiones y el roadmap como notas con propiedades para Obsidian, y resume las reglas de [identidad-visual.md](identidad-visual.md) que hay que seguir en cada pantalla nueva, incluido cómo se anima con Reanimated y las piezas compartidas de los formularios. También avisa que `expo-widgets` se carga solo desde `mostrarEnLaIsla`. Resume cómo está armada la pestaña Mapa: el mapa propio, qué no se guarda, la función de Supabase y qué cuidar en el componente DOM del teléfono (cuándo preguntar si es el teléfono, las propiedades que llegan nuevas en cada render, los créditos). Avisa que un servidor de rutas de prueba nunca va en los secretos de Supabase, y que lo que se mezcla en `infra/valhalla/` llega solo al servidor de prueba. También nombra la configuración `web-modo-de-prueba` de `.claude/launch.json`, y la landing de `sitio/` con `npm run sitio`. |
| `AGENTS.md` | Reglas de Expo para cualquier agente: leer la documentación de la versión de Expo antes de tocar sus APIs, agregar dependencias con `npx expo install` y no editar `ios/` ni `android/`. |
| `.claude/settings.json` | Activa el complemento `expo` de Claude Code. |
| `.claude/launch.json` | Le dice a Claude (app de escritorio) cómo levantar la versión web para verla en su navegador integrado: `web` (`npm run web`, puerto 8081, con Supabase si está el `.env.local`) y `web-modo-de-prueba` (puerto 8083, con `EXPO_NO_DOTENV=1`: no lee ningún `.env`, así que arranca en modo de prueba y deja probar pantallas sin una cuenta real), y `landing` (`npm run sitio`, puerto 8090: la landing estática de `sitio/`). |

Si cambia algo que estos archivos describen (un comando, una regla, la arquitectura), se actualizan en el mismo cambio que la documentación.

Fuera del repositorio, la cuenta de Claude tiene el **conector de Supabase** (servidor MCP oficial, `mcp.supabase.com`). Con él Claude ve la organización y el proyecto `MotoYa`, aplica migraciones, lee la URL y la publishable key y revisa el Security Advisor (ver [cuentas-y-login.md](cuentas-y-login.md#proyecto-actual)). Tiene permisos de administración sobre todo el proyecto: antes de cargar datos reales hay que limitarlo o desconectarlo, como dice [Claves de Supabase y verificación en dos pasos](roadmap/claves-y-mfa.md).

## Documentación

La documentación vive en `docs/` y se mantiene con cada cambio: ver [Cómo mantener esta carpeta](README.md) en el índice. También se puede leer en Obsidian y, con la CLI de Obsidian activada, consultar desde la terminal (sección *Leerla en Obsidian* del mismo índice).

`npm run docs:check` corre `scripts/verificar-docs.ts`, que revisa:

- que los enlaces relativos lleven a archivos que existen, y que las anclas (`archivo.md#título`) coincidan con un título, con el formato de GitHub;
- que fuera del código no haya sintaxis que solo entiende Obsidian: `[[…]]`, `![[…]]`, `==…==` ni `%%…%%`;
- que el frontmatter sea `clave: valor`, renglón por renglón, y que `tipo` sea `decision` o `roadmap`;
- que cada decisión tenga un `estado` válido (`Propuesta`, `Aceptada` o `Reemplazada por NNNN`) y una `fecha` `AAAA-MM-DD`, que no repita número y que esté enlazada en `decisiones/README.md` (la plantilla no lleva fecha);
- que cada nota con `tipo: roadmap` esté en `roadmap/`, con `grupo`, `estado` y `orden` válidos, sin repetir el `orden` dentro del grupo, y que aparezca una sola vez en `roadmap.md`, con el mismo estado en la casilla o en la columna. Si no hay notas del roadmap, esta parte no se revisa.

Si encuentra algo, muestra el archivo y el renglón de cada problema, y termina con error, lo que hace fallar la revisión automática. Si se suma un valor de propiedad o un tipo de nota, hay que actualizar las listas del principio del script y sus pruebas (`scripts/__tests__/verificar-docs.test.ts`).

Cómo está armado:

- Node 24 corre el TypeScript directo, sin compilar.
- El script de npm agrega `--disable-warning=MODULE_TYPELESS_PACKAGE_JSON`. Sin eso, Node avisa que tiene que adivinar si el archivo es un módulo ES. La solución sería poner `"type": "module"` en `package.json`, pero eso rompe `eslint.config.js`, que usa `require`.
- El script pide los tipos de Node con `/// <reference types="node" />`. TypeScript 6 ya no los carga solo, y `@types/node` llega instalado con `expo`, así que no hace falta agregarlo como dependencia.
- La lógica está en funciones puras, que reciben el contenido de las notas. Por eso las pruebas usan documentos armados en memoria.
