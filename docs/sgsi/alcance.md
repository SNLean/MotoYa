# Alcance del SGSI

Qué cubre el sistema de gestión de seguridad de la información de MotoYa y quiénes le piden algo. Es la cláusula 4.3 de ISO/IEC 27001, con el contexto de las cláusulas 4.1 y 4.2. Índice del SGSI: [README](README.md).

## Qué cubre

- **La app MotoYa** para Android, iOS y web: su código, su configuración y las versiones que se publican en las tiendas.
- **El desarrollo:** el repositorio, la revisión automática (CI), las herramientas con las que se trabaja y las computadoras del equipo.
- **Los servicios en la nube que usa la app,** cada uno con su nota en el [registro de proveedores](README.md#proveedores): base de datos y cuentas, publicación en las tiendas, avisos, código y herramientas de desarrollo.
- **Los datos personales** de quienes usan la app, en cualquier lugar donde estén: la nube, el teléfono o los registros técnicos. El detalle está en el [inventario de datos personales](README.md#datos-personales).
- **Las personas que trabajan en MotoYa,** con los [roles](politica-de-seguridad.md#roles) de la política.

## Qué no cubre

- **La seguridad interna de cada proveedor:** se evalúa a través de sus certificaciones y sus contratos, y queda en su nota del registro.
- **Los teléfonos y las computadoras de quienes usan la app:** la app protege lo que guarda ahí ([perfil y sesión protegidos](../roadmap/perfil-y-sesion-protegidos.md)), pero el equipo es de cada persona.

## Quiénes le piden algo y qué

| Quién | Qué pide |
| --- | --- |
| Las personas que usan la app | Que sus datos privados no los vea nadie más, que la app no pierda sus datos, y poder ver, corregir y borrar lo suyo |
| La AAIP, por la Ley 25.326 y su decreto | Datos adecuados y con finalidad, consentimiento informado, seguridad (art. 9 y Res. 47/2018), transferencias con garantías (art. 12), inscripción de la base (art. 21) y respuesta a los pedidos de acceso, rectificación y supresión (arts. 14 y 16) |
| Las tiendas (Google Play y App Store) | Los formularios de privacidad de la app, coherentes con lo que guarda, y borrar la cuenta desde la app y por web |
| Los proveedores | Cumplir sus términos y la parte de la seguridad que les toca a sus clientes, como la RLS y las claves en Supabase |
| Un organismo de certificación, más adelante | Que el SGSI cumpla ISO/IEC 27001 y 27701 y que funcione ([Certificar 27001 y 27701](../roadmap/certificar-27001-y-27701.md)) |

El contexto legal y de las normas está en el [informe ISO](../informe-normas-iso.md).

## Cuándo se revisa

Una vez por año, y cuando cambia algo de esta página: un servicio nuevo, una plataforma nueva o personas nuevas en el equipo.
