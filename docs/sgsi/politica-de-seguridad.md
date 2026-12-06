# Política de seguridad de la información

Las reglas de seguridad de MotoYa. Valen para todas las personas que trabajan en el proyecto y para todo lo que cubre el [alcance](alcance.md). Índice del SGSI: [README](README.md).

## Objetivos

- **Que los datos privados solo los vea quien tiene que verlos:** el DNI, el teléfono, el mail y la patente, solo la persona; los mensajes, solo quienes participan del chat.
- **Que la app no pierda datos** y se pueda recuperar de un error o de una falla.
- **Que nadie de afuera entre a las cuentas del proyecto** ni pueda publicar una versión falsa de la app.
- **Cumplir la Ley 25.326 y poder certificar ISO/IEC 27001 y 27701** ([decisión 0010](../decisiones/0010-cumplir-iso-27001-y-27701.md)).

Cada riesgo del [registro](README.md#riesgos) dice qué se hace para cumplir estos objetivos y en qué está.

## Roles

- **Responsable de seguridad.** Una sola persona es a la vez la dirección, que pide ISO/IEC 27001, y la responsable de seguridad, que recomienda la Res. AAIP 47/2018:
  - aprueba esta política y el tratamiento de los riesgos, y acepta el riesgo que queda;
  - es dueña de todos los riesgos;
  - recibe los avisos de incidentes y decide a quién comunicarlos;
  - es titular de las cuentas de desarrollador de las tiendas, o representa a la empresa titular ([etapa 5](../roadmap/etapa-5-tiendas.md)).
- **Quienes desarrollan:** cumplen esta política, mantienen los registros al día en cada cambio y avisan cualquier incidente.
- **Claude Code:** propone los valores de los riesgos y escribe los registros. No aprueba nada.

Los documentos nombran solo el rol, nunca a la persona. Quién ocupa cada rol queda fuera del repositorio.

## Reglas

- **Cuentas personales:** cada persona usa su propia cuenta en cada servicio. Ninguna cuenta se comparte.
- **Verificación en dos pasos** en todas las cuentas del proyecto: Supabase, GitHub, Expo, Apple, Google y Anthropic. La sección *Cuentas* de cada [proveedor](README.md#proveedores) dice si está activada.
- **Acceso a los datos:** el panel de Supabase muestra todos los datos, así que se entra solo para administrar el proyecto, y los datos de las personas se miran solo cuando hace falta, por ejemplo para responder un pedido de acceso.
- **Datos de prueba:** las pruebas, la semilla de la app y los entornos de desarrollo usan datos inventados. Nunca se copian datos reales fuera de producción, ni se pegan en chats o en herramientas de IA.
- **Claves:** los valores reales van en `.env.local`, que no se sube a GitHub. La clave secreta de Supabase nunca va en la app ni en el repositorio.
- **Cambios:** todo cambio pasa por un pull request con la revisión automática, y documenta lo que cambia en `docs/`.
- **Proveedores:** un servicio nuevo que reciba datos o toque el código o las cuentas se suma al registro de proveedores antes de usarlo, con su contrato y su transferencia evaluados.
- **Computadoras del equipo** (control 8.1):
  - disco cifrado;
  - bloqueo de pantalla con contraseña;
  - sistema y programas actualizados.

## Incidentes

Un incidente es cualquier cosa que pueda dejar datos a la vista de quien no debe, cambiarlos o perderlos: una cuenta del equipo con un ingreso raro, una clave publicada por error, una falla que muestra datos de otra persona, un teléfono del equipo perdido.

1. Se avisa enseguida a la persona responsable de seguridad, por un canal que no sea el que puede estar comprometido.
2. Se corta lo que se pueda: cambiar la contraseña, deshabilitar la clave, sacar la versión de la app.
3. La persona responsable decide si se avisa a quienes usan la app y a la AAIP.

El procedimiento completo, con el registro de incidentes, es otro punto del roadmap ([Procedimiento de incidentes](../roadmap/procedimiento-de-incidentes.md)).

## Revisión y aprobación

- Se revisa una vez por año y cuando cambia algo grande: datos que pasan a Supabase, un proveedor nuevo o personas nuevas en el equipo.
- **Versión 1, del 2026-12-06:** pendiente de aprobación por la persona responsable de seguridad. La constancia de cada aprobación queda fuera del repositorio; el historial de git guarda cada versión.
