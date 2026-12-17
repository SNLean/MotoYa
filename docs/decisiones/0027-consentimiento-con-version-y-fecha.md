---
area: Privacidad
clase: Decisión
tipo: decision
estado: Aceptada
fecha: 2026-12-10
---
# 0027 — Consentimiento a la política y los términos, con versión y fecha en `perfiles`

## Contexto

La Ley 25.326 (arts. 5 y 6) pide el consentimiento libre, expreso e informado de cada persona, y la política de privacidad y los términos ya están publicados en la landing, versión 1 ([decisión 0026](0026-paginas-legales-en-la-landing.md)). Hasta ahora la app solo mostraba un aviso (`AvisoPrivacidad`) al crear la cuenta: no pedía aceptar nada ni guardaba constancia. Para demostrar el consentimiento (y, más adelante, pedirlo de nuevo cuando cambie el texto) hay que saber qué versión aceptó cada persona y cuándo. Eso también es parte de los controles de privacidad de ISO/IEC 27701 ([decisión 0010](0010-cumplir-iso-27001-y-27701.md)).

## Decisión

- **Una casilla obligatoria y desmarcada** («Acepto la política de privacidad y los términos y condiciones.») en el último paso del registro y en *Completá tu perfil* (la primera vez con Google), con enlaces a las dos páginas. Sin marcarla no se crea la cuenta. Una sola casilla para las dos, porque van juntas y tienen la misma versión.
- **La versión vigente es una constante** en la app (`VERSION_TERMINOS`, `src/lib/terminos.ts`, hoy `1`). Una prueba controla que sea la misma que dicen las dos páginas en `sitio-fuente/paginas/`.
- **Se guardan la versión y el momento** en que se crea la cuenta con la casilla marcada: en `perfiles`, columnas `terminos_version` y `terminos_aceptados_en`; en `MiPerfil`, el campo `terminos`. Con mail y contraseña viajan dentro de `user_metadata.registro` hasta que se crea el perfil, como los demás datos del registro; un registro sin ellos no vale y lleva a *Completá tu perfil*, que vuelve a pedir la casilla.
- **La base lo exige y lo protege:** la política de INSERT de `perfiles` no deja crear un perfil sin las dos columnas, y el permiso de UPDATE pasa a ser solo de las columnas del perfil (nombre, DNI, teléfono, moto, ciudad y bio), así nadie cambia desde la app su constancia, su id ni su fecha de alta.
- **Los perfiles de antes quedan vacíos** (`null`), en Supabase y en el teléfono (paso v3 → v4 de `migrarEstado`): no aceptaron ninguna versión y no se inventa una aceptación.

## Consecuencias

- La migración `supabase/migrations/20261210000000_consentimiento_terminos.sql` se aplica a mano, primero en el proyecto de prueba y después en «MotoYa Producción», antes de publicar la app que manda las columnas: una app vieja ya no puede crear perfiles después de aplicarla.
- El momento guardado es el reloj del teléfono al crear la cuenta. La fecha de alta de la cuenta en Supabase Auth (`auth.users.created_at`, del servidor) sirve para corroborarlo.
- Falta pedir la aceptación a quien no tiene una de la versión vigente (los perfiles de antes y, cuando cambie el texto, todos): como la persona no puede editar las columnas, se hará con una función de la base. Queda en el roadmap ([Política de privacidad y consentimiento](../roadmap/politica-de-privacidad-y-consentimiento.md)).
- Cambiar algo importante de la política o los términos es subir la versión en las páginas y en `VERSION_TERMINOS` a la vez.
