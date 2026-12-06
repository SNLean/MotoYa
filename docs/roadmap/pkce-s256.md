---
tipo: roadmap
grupo: Seguridad técnica
estado: En curso
orden: 8
---
# PKCE con S256 en el teléfono

El ingreso con Google y los enlaces del mail usan PKCE: la app le manda a Supabase un desafío y después canjea el código con el verificador. En el teléfono no hay WebCrypto, así que supabase-js usa el método `plain`: el desafío es el verificador mismo, y queda a la vista en la dirección del pedido y en los registros de Supabase. Con `S256` viaja solo su hash, como pide el RFC 7636 siempre que se pueda. Toca los controles 8.5 (autenticación segura) y 8.24 (criptografía).

Además, sin `crypto` global supabase-js arma el verificador con `Math.random()`, que no es un generador seguro.

Arreglado en el código el 2026-12-06: `src/lib/cripto-web.ts` completa `getRandomValues` y `subtle.digest` con `expo-crypto` antes de crear el cliente ([decisión 0012](../decisiones/0012-webcrypto-con-expo-crypto-para-pkce.md)). Falta comprobar en los registros de Supabase que el pedido del teléfono llegue con `code_challenge_method=s256`.

Se encontró el 2026-12-06, al probar el ingreso con Google en Expo Go ([cuentas-y-login.md](../cuentas-y-login.md#pendiente)).

Parte del [camino hacia la certificación ISO](../roadmap.md#camino-hacia-la-certificación-iso).
