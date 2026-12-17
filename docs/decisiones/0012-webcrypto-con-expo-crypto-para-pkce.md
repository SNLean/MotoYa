---
area: Cuentas
clase: Decisión
tipo: decision
estado: Aceptada
fecha: 2026-12-06
---
# 0012 — WebCrypto mínima con expo-crypto para el PKCE en el teléfono

## Contexto

supabase-js usa PKCE para el ingreso con Google y para los enlaces del mail ([decisión 0006](0006-cuentas-con-supabase-auth.md)). Para eso busca dos cosas en el `crypto` global: `getRandomValues`, para el verificador, y `subtle.digest`, para mandar solo su SHA-256.

En el teléfono (Hermes, también en Expo Go) no hay `crypto` global. Entonces supabase-js arma el verificador con `Math.random()`, que no es un generador seguro, y lo manda tal cual (`code_challenge_method=plain`): queda a la vista en la dirección del pedido y en los registros de Supabase. Se vio el 2026-12-06 en los registros, al probar Google en un iPhone. El RFC 7636 pide `S256` siempre que se pueda, y lo piden también los controles 8.5 (autenticación segura) y 8.24 (criptografía) de la norma.

## Decisión

Antes de crear el cliente de Supabase, `src/lib/cripto-web.ts` completa el `crypto` global con `getRandomValues` y `subtle.digest` (solo SHA) de `expo-crypto`, sin pisar lo que ya traiga la plataforma.

Se descartaron:

- `react-native-quick-crypto`: trae WebCrypto entera, pero tiene código nativo, así que no anda en Expo Go y suma una dependencia.
- Armar el PKCE a mano: depende de detalles internos de supabase-js que cambian entre versiones.

## Consecuencias

- El verificador sale del generador seguro del sistema y viaja solo su hash (`S256`). No hay dependencias nuevas (`expo-crypto` ya cifraba la sesión) y anda en Expo Go.
- Otras librerías que busquen `crypto.getRandomValues` ahora lo encuentran.
- `crypto.subtle` queda incompleto, solo con `digest`. `supabase.auth.getClaims()` lo ve y trata de verificar la firma del token con `importKey` y `verify`, que no están, así que falla. En el teléfono hay que usar `getUser()`, que es lo que usa `src/lib/sesion.ts`. Si algún día hace falta `getClaims()`, hay que pasar a una WebCrypto entera.
- En la web no cambia nada: el navegador ya trae WebCrypto. Si una versión futura de React Native la trae, `completarCriptoWeb()` tampoco hace nada.
