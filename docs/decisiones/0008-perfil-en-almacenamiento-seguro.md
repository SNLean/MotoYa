---
tipo: decision
estado: Aceptada
fecha: 2026-12-05
---
# 0008 — Perfil propio en el almacenamiento seguro y fuera de la cuenta

## Contexto

Una investigación sobre normas ISO de seguridad de la información y la Ley 25.326 encontró dos lugares donde los datos privados del perfil (DNI, teléfono, mail y patente) quedaban más expuestos de lo necesario:

- El store de la app se guardaba entero en AsyncStorage, incluido el perfil propio (`yo`). AsyncStorage no está cifrado y en Android entra en las copias de seguridad automáticas.
- Al crear una cuenta con mail, el DNI, el teléfono y la moto se guardan en los metadatos de la cuenta (`user_metadata.registro`) para crear el perfil en el primer ingreso ([0006](0006-cuentas-con-supabase-auth.md)), pero nunca se borraban. Esos metadatos viajan dentro del token de sesión y la propia persona los puede cambiar.

La ley pide medidas de seguridad (art. 9) y no guardar más datos de los necesarios (art. 4). OWASP MASVS pide cifrar en el dispositivo los datos personales sensibles.

## Decisión

- El perfil propio se guarda aparte del resto del estado (`src/lib/almacenamiento.ts`):
  - En Android e iOS va a **`expo-secure-store`** (Keystore y Keychain), con `WHEN_UNLOCKED_THIS_DEVICE_ONLY`: solo se lee con el teléfono desbloqueado y no pasa a otro equipo con un backup. El complemento de `expo-secure-store` deja ese dato fuera de las copias de seguridad de Android.
  - En la web, que no tiene almacenamiento seguro, va a `sessionStorage`: se borra al cerrar la pestaña.
  - En AsyncStorage queda el resto del estado con `yo: null` y el id del perfil (`perfilId`). Al cargar, el perfil solo se usa si su id coincide; si falta o es de otra cuenta, no hay sesión.
- Lo guardado por la versión anterior (con el perfil adentro) se pasa solo al formato nuevo al abrir la app, sin borrar datos ni subir la versión del store.
- Cuando el perfil ya existe en `perfiles`, la app borra `registro` de los metadatos de la cuenta (`borrarDatosDeRegistro` en `src/lib/cuenta.ts`). Si no puede, lo vuelve a intentar en el próximo ingreso.

## Consecuencias

- Si el almacenamiento seguro se pierde (por ejemplo, al restaurar un backup en otro teléfono), con Supabase el perfil se vuelve a cargar de `perfiles`; en modo de prueba hay que registrarse de nuevo.
- En la web, al cerrar la pestaña el perfil se borra del navegador. Con Supabase se vuelve a cargar al abrir la app; en modo de prueba se vuelve a la bienvenida.
- Sin conexión, la app sigue entrando con el perfil guardado, igual que antes.
- El DNI sigue en los metadatos entre la creación de la cuenta y el primer ingreso. Las cuentas que ya tenían perfil y no vuelven a entrar conservan esos datos hasta que se limpien a mano (consulta en [cuentas-y-login.md](../cuentas-y-login.md)).
- La sesión de Supabase (sus tokens) sigue en AsyncStorage. Pasarla al almacenamiento seguro queda pendiente: no entra entera en el Keychain y hace falta cifrarla con una clave guardada ahí.
- `expo-secure-store` está incluida en Expo Go, así que no hace falta un development build.
