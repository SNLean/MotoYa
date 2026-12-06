# SGSI de MotoYa

El sistema de gestión de seguridad de la información (SGSI) de MotoYa: lo que pide ISO/IEC 27001 para poder certificar, y la base de la privacidad que pide ISO/IEC 27701. Lo pide la regla principal del proyecto ([decisión 0010](../decisiones/0010-cumplir-iso-27001-y-27701.md)), y cómo se lleva está en la [decisión 0012](../decisiones/0012-registros-del-sgsi-en-docs.md). Se armó a partir de la spec de [Armar el SGSI](../roadmap/armar-el-sgsi.md).

## Documentos

- [Alcance](alcance.md): qué cubre el SGSI y quiénes le piden algo.
- [Política de seguridad](politica-de-seguridad.md): objetivos, roles y reglas básicas.

Y tres registros, con una nota por fila: [proveedores](#proveedores), [datos personales](#datos-personales) y [riesgos](#riesgos). En GitHub, cada nota muestra sus propiedades como una tabla arriba de todo. En Obsidian, el `.base` de cada carpeta las junta en una tabla ([Leerla en Obsidian](../README.md#leerla-en-obsidian)).

La Declaración de Aplicabilidad, con los 93 controles del Anexo A, llega en un segundo cambio.

## Cómo se mantienen los registros

- **En el mismo cambio:** un cambio que suma, mueve o comparte un dato personal, o que suma un proveedor, actualiza el registro que corresponde. Por ejemplo, las fotos de la [etapa 2](../roadmap/etapa-2-fotos.md), el proveedor de mapas de la [etapa 3](../roadmap/etapa-3-mapa-y-ubicacion.md) y los avisos de la [etapa 4](../roadmap/etapa-4-notificaciones-push.md).
- **Describen lo que la app hace hoy,** no lo que va a hacer. Lo que va a cambiar se anota en el cuerpo de la nota.
- **Revisión:** cada nota dice en `revisado` cuándo se revisó por última vez. La vista *Para revisar* de cada tabla muestra las que tienen más de un año. `npm run docs:check` no frena por una fecha vieja, porque si no la revisión automática fallaría sola con el paso del tiempo.
- **Lo que revisa `npm run docs:check`:**
  - cada nota está en la carpeta de su tipo y tiene todas sus propiedades, con valores válidos;
  - `revisado` es una fecha `AAAA-MM-DD`;
  - `probabilidad` e `impacto` van de 1 a 3;
  - los números de `controles` existen en el Anexo A, y hay al menos uno salvo con `tratamiento: Aceptar`;
  - cada proveedor que nombra un dato tiene su nota en `proveedores/`;
  - cada nota aparece en esta página.
- **Las propiedades con varios valores** (`datos`, `proveedores` y `controles`) van en un renglón, entre comillas y separadas por comas. `Ninguno` dice que no hay ninguno. El detalle va en el cuerpo de la nota.
- **Repositorio público:** los proveedores y los datos personales dicen lo mismo que va a decir la política de privacidad. Los riesgos se escriben al nivel del [informe ISO](../informe-normas-iso.md), que ya es público, sin ningún detalle que sirva para atacar algo que todavía no se arregló.
- **Personas:** los documentos nombran el rol, nunca a la persona. Quién ocupa cada rol y la constancia de cada aprobación quedan fuera del repositorio.

## Proveedores

Una nota por proveedor en `proveedores/`, con `tipo: proveedor`. Incluye también a los que no reciben datos de usuarios pero tocan el código o las cuentas, porque el control 5.19 abarca a todos. Cada nota tiene una sección *Cuentas* con las cuentas que MotoYa tiene ahí. Controles 5.19 a 5.23.

| Propiedad | Qué dice | Valores |
| --- | --- | --- |
| `servicio` | Qué usa MotoYa de ese proveedor | Texto |
| `datos` | Qué datos personales de quienes usan la app recibe | Texto, o `Ninguno` |
| `region` | País o región donde guarda o trata los datos | Texto |
| `transferencia` | Si mandar los datos ahí cumple el art. 12 de la Ley 25.326 | `Adecuada`, `Con garantías`, `Pendiente` o `No aplica` |
| `certificaciones` | Las que publica, con la fuente en el cuerpo de la nota | Texto, o `Ninguna` |
| `contrato` | Qué contrato cubre los datos (Decreto 1558/2001, art. 25) | `DPA`, `Subencargado`, `Solo términos`, `Pendiente` o `No aplica` |

- **`transferencia`:**
  - `Adecuada`: el país está en la lista de la AAIP, como la UE, el Reino Unido o Uruguay;
  - `Con garantías`: no está en la lista, pero hay cláusulas modelo de la AAIP, un DPA presentado ante ella o el consentimiento expreso de la persona;
  - `Pendiente`: falta resolverla;
  - `No aplica`: no recibe datos personales de quienes usan la app.
- **`contrato`:**
  - `DPA`: hay un contrato de tratamiento de datos aceptado o firmado;
  - `Subencargado`: lo cubre el DPA de otro proveedor, como AWS con el de Supabase;
  - `Solo términos`: solo están los términos de uso, que no alcanzan para el art. 25;
  - `Pendiente`: falta aceptarlo;
  - `No aplica`: no recibe datos personales de quienes usan la app.
- **En Obsidian:** [proveedores.base](proveedores/proveedores.base), con las vistas *Todos*, *Pendientes* y *Para revisar*.

Notas:

- [Supabase](proveedores/supabase.md)
- [AWS](proveedores/aws.md)
- [Google](proveedores/google.md)
- [Expo](proveedores/expo.md)
- [Apple](proveedores/apple.md)
- [GitHub](proveedores/github.md)
- [Anthropic](proveedores/anthropic.md)

## Datos personales

Una nota por dato en `datos-personales/`, con `tipo: dato-personal`. Es el registro de los tratamientos que pide ISO/IEC 27701 y la fuente de la [política de privacidad](../roadmap/politica-de-privacidad-y-consentimiento.md), de la [inscripción de la base](../roadmap/inscribir-la-base-de-datos.md) y de los formularios de privacidad de las tiendas ([Borrar la cuenta y formularios](../roadmap/borrar-la-cuenta.md)). Junto con las cuentas de cada proveedor, es el inventario de activos (control 5.9).

| Propiedad | Qué dice | Valores |
| --- | --- | --- |
| `donde` | Dónde se guarda: tabla, cuenta, almacenamiento del teléfono | Texto |
| `proveedores` | Qué proveedores lo reciben, con el nombre de su nota | Nombres separados por comas, o `Ninguno` |
| `visibilidad` | Quién lo ve dentro de la app | `Solo la persona`, `Participantes`, `Comunidad` o `Nadie` |
| `finalidad` | Para qué se usa | Texto |
| `conservacion` | Por cuánto tiempo se guarda | Texto |
| `obligatorio` | Si hace falta para tener cuenta (art. 6) | `Sí` o `No` |
| `sensible` | Si es un dato sensible del art. 2 | `Sí`, `No` o `Puede` |
| `base-legal` | Por qué se puede tratar el dato (art. 5) | `Consentimiento`, `Relación contractual`, `Obligación legal` o `Por decidir` |

- **`visibilidad`:**
  - `Participantes`: las personas de un chat o de un pedido;
  - `Comunidad`: toda persona con sesión;
  - `Nadie`: ninguna persona desde la app, como la contraseña o los registros técnicos.

  Quien administra Supabase ve todo desde el panel: eso lo cubre la [política de seguridad](politica-de-seguridad.md#reglas).
- **`sensible: Puede`:** la app no lo pide, pero la gente lo puede escribir, como la salud en un mensaje.
- **`base-legal`:** se decide con el abogado, junto con la política de privacidad. Hasta entonces, todos los datos llevan `Por decidir`.
- **`conservacion`:** todavía no se puede borrar la cuenta desde la app ([Borrar la cuenta](../roadmap/borrar-la-cuenta.md)), así que "mientras exista la cuenta" hoy no tiene un final que dependa de la persona.
- **En Obsidian:** [datos-personales.base](datos-personales/datos-personales.base), con las vistas *Todos*, *Por visibilidad*, *Para las tiendas* y *Para revisar*.

Notas:

- **De la cuenta:**
  - [Nombre completo](datos-personales/nombre-completo.md)
  - [DNI](datos-personales/dni.md)
  - [Teléfono](datos-personales/telefono.md)
  - [Mail](datos-personales/mail.md)
  - [Contraseña](datos-personales/contrasena.md)
  - [Datos de Google](datos-personales/datos-de-google.md)
  - [Sesión](datos-personales/sesion.md)
  - [Datos del registro](datos-personales/datos-del-registro.md)
  - [Id y fecha de alta de la cuenta](datos-personales/alta-de-la-cuenta.md)
- **Del perfil:**
  - [Moto](datos-personales/moto.md)
  - [Patente](datos-personales/patente.md)
  - [Ciudad](datos-personales/ciudad.md)
  - [Bio](datos-personales/bio.md)
- **De la comunidad,** que hoy solo están en el teléfono:
  - [Publicaciones, comentarios y "me gusta"](datos-personales/publicaciones.md)
  - [Mensajes](datos-personales/mensajes.md)
  - [Artículos del market](datos-personales/articulos.md)
  - [Pedidos](datos-personales/pedidos.md)
  - [Amistades y solicitudes](datos-personales/amistades.md)
- **Técnicos:**
  - [Registros de acceso](datos-personales/registros-de-acceso.md)

## Riesgos

Una nota por amenaza en `riesgos/`, con `tipo: riesgo`. El nombre de la nota es la amenaza, y el cuerpo dice qué puede pasar, a qué datos o proveedores afecta, cómo se trata (con el punto del roadmap que lo resuelve) y qué riesgo queda después.

| Propiedad | Qué dice | Valores |
| --- | --- | --- |
| `probabilidad` | Qué tan posible es | `1` (baja), `2` (media) o `3` (alta) |
| `impacto` | Cuánto daño haría | `1` (leve), `2` (serio) o `3` (grave) |
| `tratamiento` | Qué se hace con el riesgo | `Reducir`, `Aceptar`, `Evitar` o `Compartir` |
| `controles` | Controles del Anexo A que lo tratan | Números separados por comas, como `"5.15, 8.3"`, o `Ninguno` si se acepta |
| `estado` | En qué está el tratamiento | `Pendiente`, `En curso` o `Hecho` |

### Cómo se evalúa un riesgo

- **El nivel es la probabilidad por el impacto,** de 1 a 9. No es una propiedad: lo calcula `riesgos.base`, así no queda desactualizado.
- **El impacto cuenta el daño a las personas y a MotoYa,** y se toma el mayor de los dos.
- **Criterio para aceptar un riesgo, según su nivel:**
  - hasta 2, se puede aceptar;
  - 3 o 4, se trata, o se acepta con la razón escrita en la nota;
  - 6 o 9, se trata siempre.
- **Quién decide:** Claude propone los valores, y la persona responsable de seguridad los revisa y aprueba el tratamiento y el riesgo que queda ([política de seguridad](politica-de-seguridad.md#roles)).
- **Cuándo se vuelve a evaluar:** una vez por año y con cada cambio grande, como pasar datos a Supabase o sumar un proveedor.
- **En Obsidian:** [riesgos.base](riesgos/riesgos.base), con las vistas *Por nivel*, *Abiertos* y *Para revisar*.

Notas:

- [Una regla de RLS mal escrita deja leer datos de otra persona](riesgos/rls-mal-escrita.md)
- [Alguien entra a una cuenta del equipo](riesgos/cuenta-del-equipo-tomada.md)
- [Se filtra la clave secreta de Supabase o quedan activas las claves viejas](riesgos/clave-secreta-filtrada.md)
- [Se pierden datos y no hay un backup que se pueda restaurar](riesgos/perdida-de-datos.md)
- [Un cambio rompe producción porque no hay un entorno de prueba separado](riesgos/cambio-rompe-produccion.md)
- [Los datos van a un país sin protección adecuada y sin las garantías de la ley](riesgos/transferencia-sin-garantias.md)
- [Una filtración de la base expone los DNI](riesgos/filtracion-de-dni.md)
- [Los mensajes traen datos sensibles que escribe la gente](riesgos/datos-sensibles-en-mensajes.md)
- [Un pedido de acceso o de supresión no se responde a tiempo](riesgos/pedido-de-derechos-sin-responder.md)
- [Un incidente no se detecta o no se avisa](riesgos/incidente-sin-detectar.md)
- [Un teléfono perdido expone el perfil privado](riesgos/telefono-perdido.md)
- [Una dependencia trae una vulnerabilidad conocida](riesgos/dependencia-vulnerable.md)

## Pendiente de aprobación

La persona responsable de seguridad tiene que revisar y aprobar:

- la [política de seguridad](politica-de-seguridad.md);
- los niveles de los riesgos, su tratamiento y el riesgo que queda;
- la finalidad del [teléfono](datos-personales/telefono.md) y de la [patente](datos-personales/patente.md), que hoy no está clara: cada nota tiene la pregunta;
- si el DNI se guarda como un hash con clave, como propone el [riesgo de filtración](riesgos/filtracion-de-dni.md).
