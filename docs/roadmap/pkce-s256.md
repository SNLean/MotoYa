---
tipo: roadmap
grupo: Seguridad técnica
estado: Pendiente
orden: 8
---
# PKCE con S256 en el teléfono

El ingreso con Google y los enlaces del mail usan PKCE: la app le manda a Supabase un desafío y después canjea el código con el verificador. En el teléfono no hay WebCrypto, así que supabase-js usa el método `plain`: el desafío es el verificador mismo, y queda a la vista en la dirección del pedido y en los registros de Supabase. Con `S256` viaja solo su hash, como pide el RFC 7636 siempre que se pueda. Toca los controles 8.5 (autenticación segura) y 8.24 (criptografía).

Arreglo: darle a supabase-js un `crypto.subtle.digest` antes de crear el cliente (por ejemplo, con `expo-crypto`, que ya está en el proyecto) y comprobar en los registros de Supabase que el pedido llegue con `code_challenge_method=s256`.

Se encontró el 2026-12-06, al probar el ingreso con Google en Expo Go ([cuentas-y-login.md](../cuentas-y-login.md#pendiente)).

Parte del [camino hacia la certificación ISO](../roadmap.md#camino-hacia-la-certificación-iso).
