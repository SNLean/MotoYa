# Roadmap

| Etapa | Estado | Qué incluye |
| --- | --- | --- |
| **0. Base + pantallas** | ✅ Hecha | App completa con datos de prueba guardados en el teléfono: registro, muro, perfiles, market, viajes y envíos, chats y grupos. Tema claro/oscuro y pruebas automáticas. |
| **1. Supabase** | 🚧 En curso | ✅ Cuentas reales: registro, ingreso con mail y contraseña o con Google, recuperar la contraseña por mail, perfil en la base ([cuentas-y-login.md](cuentas-y-login.md)). Falta: perfiles públicos, publicaciones, market, pedidos y chats en tiempo real en la base. |
| **2. Fotos** | Pendiente | Foto de perfil, de publicaciones y de artículos del market. |
| **3. Mapa y ubicación** | Pendiente | Origen y destino en el mapa para viajes y envíos. |
| **4. Notificaciones push** | Pendiente | Mensajes, solicitudes de amistad y pedidos aceptados. |
| **5. Tiendas** | Pendiente | Publicación en Google Play y App Store con EAS Build. |

Cuando una etapa se termina, se marca acá y se anota en [registro-de-cambios.md](registro-de-cambios.md).

## Camino hacia la certificación ISO

Es la regla principal del proyecto: toda la app tiene que cumplir ISO/IEC 27001 y 27701 para poder certificar ([decisión 0010](decisiones/0010-cumplir-iso-27001-y-27701.md)). No es una etapa más: atraviesa todas. La lista sale de la tabla de prioridades del [informe](informe-normas-iso.md). Cada punto se marca cuando se termina, y lo que un cambio no pueda cumplir se suma acá como pendiente.

**Hecho**

- [x] Datos privados fuera del perfil público ([decisión 0004](decisiones/0004-datos-privados-fuera-del-perfil-publico.md)).
- [x] Perfil y sesión protegidos en el teléfono, y DNI fuera de los metadatos de la cuenta ([decisión 0008](decisiones/0008-perfil-en-almacenamiento-seguro.md)).
- [x] Dependencias sin vulnerabilidades conocidas ([decisiones 0005](decisiones/0005-overrides-de-dependencias-por-seguridad.md) y [0009](decisiones/0009-test-exclude-7-sin-glob-7.md)).

**Antes de cargar datos reales o publicar** (Ley 25.326 y tiendas)

- [ ] Elegir la región de Supabase y el mecanismo de transferencia internacional (art. 12), con asesoramiento legal. La región no se puede cambiar después.
- [ ] Política de privacidad con todo lo que pide el art. 6, y consentimiento expreso al registrarse (guardando versión y fecha).
- [ ] Inscribir la base en el Registro Nacional de Bases de Datos Personales.
- [ ] Circuito para los pedidos de acceso (10 días corridos) y de rectificación o supresión (5 días hábiles).
- [ ] Aceptar el DPA (contrato de tratamiento de datos) de Supabase.
- [ ] Borrar la cuenta desde la app y por web; completar los formularios de privacidad de Google Play y Apple.

**Seguridad técnica** (controles del Anexo A)

- [ ] Políticas de seguridad por fila (RLS) en cada tabla nueva, con pruebas de que una persona no lee los datos de otra; permisos para los canales de Realtime de los chats; revisar el Security Advisor de Supabase en cada entrega.
- [ ] Deshabilitar las claves viejas de Supabase; verificación en dos pasos (MFA) en todas las cuentas del proyecto; ninguna cuenta compartida.
- [ ] Plan Pro de Supabase, proyectos separados para desarrollo y producción, una prueba de restauración del backup, registro de conexiones, servidor de mail propio y CAPTCHA.
- [ ] Procedimiento de incidentes, con responsable y registro.

**Sistema de gestión (SGSI) y certificación**

- [ ] Armar el SGSI en `docs/`: alcance, política de seguridad, inventario de activos y de datos, registro de proveedores, análisis de riesgos y Declaración de Aplicabilidad.
- [ ] Hacerlo funcionar al menos tres meses, con registros, una auditoría interna independiente y la revisión por la dirección.
- [ ] Elegir una certificadora acreditada (pedir el número y el alcance de su acreditación) y certificar 27001 y 27701 en una auditoría integrada.
