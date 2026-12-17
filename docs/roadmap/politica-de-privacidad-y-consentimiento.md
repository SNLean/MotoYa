---
area: Privacidad
clase: Roadmap
tipo: roadmap
grupo: Ley y tiendas
estado: En curso
orden: 2
---
# Política de privacidad y consentimiento

Política de privacidad con todo lo que pide el art. 6, y consentimiento expreso al registrarse (guardando versión y fecha).

**Revisión del 12 de diciembre de 2026:** la [política publicada](https://motosargentina.com/privacidad/) todavía menciona el buscador del teléfono y no incluye los cambios del [texto fuente](../../sitio-fuente/paginas/privacidad.html) sobre Photon en Brasil, Hogar y Trabajo privados y avisos viales con nombre y punto sobre la calle.

- [x] 13/12: borrador local de [Historias](../muro.md#historias): medios en Brasil, audiencia, espectadores, exclusiones, archivo privado después de 24 h y eliminación.
- [ ] Antes de publicar, completar datos del responsable, definir la versión y fecha de vigencia y revisar cómo renovar el consentimiento de las cuentas existentes.
- [ ] Publicar y cotejar el HTML servido con el aprobado. Verificar los enlaces desde la app y la portada.

Hecho (2026-12-10):

- [x] Primera versión publicada en `https://motosargentina.com/privacidad/` ([páginas legales](../landing.md#páginas-legales), [decisión 0026](../decisiones/0026-paginas-legales-en-la-landing.md)). Cubre lo del art. 6 (responsable y domicilio, finalidad, destinatarios, datos obligatorios, derechos y cómo ejercerlos), los proveedores (Supabase en Frankfurt, el servidor de rutas o Stadia Maps, OpenFreeMap, el buscador del teléfono, Google y Hostinger), la transferencia internacional, los plazos de los arts. 14 y 16, la leyenda de la AAIP, la edad mínima (18 años) y que la web no usa cookies ni analíticas.
- [x] Enlazada desde el pie de todas las páginas de la landing, en lugar de la sección `#privacidad` de la portada.
- [x] **El consentimiento en la app** ([decisión 0027](../decisiones/0027-consentimiento-con-version-y-fecha.md), [cuentas-y-login.md](../cuentas-y-login.md#consentimiento-a-la-política-y-los-términos)): casilla obligatoria y desmarcada en el último paso del registro y en `completar-perfil`, con enlaces a las dos páginas. Guarda la versión aceptada (`VERSION_TERMINOS`, hoy 1) y el momento en `perfiles` (`terminos_version`, `terminos_aceptados_en`) y, en modo de prueba, en el perfil del teléfono. La base no deja crear un perfil sin ellos ni cambiarlos desde la app. La política suma ese dato a «Qué datos usamos».

Lo que falta:

- **Completar los datos marcados** en el texto (es **lo último** del camino a producción; el dueño decidió el 2026-12-10 dejar los nombres y datos legales del responsable para el final, después de todo lo demás): `[NOMBRE O RAZÓN SOCIAL]`, `[CUIT]`, `[DOMICILIO]`, `[NÚMERO DE INSCRIPCIÓN]` (sale de [inscribir la base de datos](inscribir-la-base-de-datos.md)) y `[FECHA DE VIGENCIA]`. Después, sacar `"noIndexar": true` de la página en `sitio-fuente/paginas.json`. Una prueba impide indexar una página que todavía tenga datos sin completar.
- [x] 13/12/2026: el dueño confirmó la recepción del correo de prueba en el [alias de privacidad](../landing.md#páginas-legales). La compra de una casilla independiente queda para más adelante. Ver [circuito de pedidos](pedidos-de-acceso-rectificacion-y-supresion.md).
- **Revisión de un abogado** especializado en datos personales, incluido el texto exacto que pide la Res. AAIP 14/2018 ([informe](../informe-normas-iso.md)).
- **Aplicar la migración del consentimiento en «MotoYa Producción»** (`supabase/migrations/20261210000000_consentimiento_terminos.sql`), antes de usar esa versión de la app con ese proyecto. En el de prueba se aplicó el 2026-12-10 ([cambios a la tabla](../cuentas-y-login.md#cambios-a-la-tabla-perfiles)).
- **Pedir la aceptación de nuevo:** a los perfiles creados antes (tienen `terminos_version` en `null`) y a todos cuando suba la versión, antes de seguir usando la app, como promete la política. Como desde la app no se pueden editar esas columnas, va con una función de la base.
- **Mantenerla al día:** cada vez que la app sume un dato o un proveedor (fotos o chats en Supabase, notificaciones push, pedidos en el servidor), se actualiza el texto y su versión. Con la [decisión 0028](../decisiones/0028-datos-de-la-comunidad-en-supabase.md), con Supabase ya van a la base los perfiles públicos, las amistades, las publicaciones, el Market con sus fotos (Storage), los pedidos y los chats con sus mensajes. El 2026-12-11 se corrigió la versión 1 (todavía sin fecha de vigencia, así que no hizo falta subirla): Supabase guarda también lo que se hace en la app; los mails de la app y el código de cada ingreso salen por Hostinger ([decisión 0029](../decisiones/0029-codigo-por-mail-con-la-base-como-guardia.md)); qué se guarda para cuidar la cuenta (huella del código, sesiones verificadas, rutas por hora) y por cuánto; quién ve los mensajes y las amistades; y qué queda de los pedidos y grupos al borrar la cuenta. Los términos piden cuidar también el acceso al mail.
- **El enlace en la ficha de cada tienda,** al publicar ([etapa 5](etapa-5-tiendas.md)).

Parte del [camino hacia la certificación ISO](../roadmap.md#camino-hacia-la-certificación-iso).
