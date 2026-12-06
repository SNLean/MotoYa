---
tipo: roadmap
grupo: SGSI y certificación
estado: Pendiente
orden: 1
spec: Borrador
---
# Armar el SGSI

Armar el SGSI en `docs/`: alcance, política de seguridad, inventario de activos y de datos, registro de proveedores, análisis de riesgos y Declaración de Aplicabilidad.

## Qué hace

El sistema de gestión (SGSI) queda escrito en una carpeta nueva, `docs/sgsi/`, con el alcance, la política de seguridad y tres registros: proveedores, datos personales y riesgos. Cada registro es una carpeta con una nota por fila y una tabla de Obsidian Bases, como las [decisiones](../decisiones/README.md) y el roadmap. Es la base que pide la certificación, y de ahí salen la política de privacidad, la inscripción de la base y los formularios de las tiendas.

## Casos

- **Dos PR:**
  1. El alcance, la política y los tres registros. El punto pasa a `En curso`.
  2. La Declaración de Aplicabilidad. El punto pasa a `Hecho`.
- **Índice, `docs/sgsi/README.md`:**
  - enlaza el alcance, la política y cada nota de los tres registros, para leerlos en GitHub;
  - explica cómo se evalúan los riesgos y cómo se mantienen los registros.

  En GitHub, cada nota muestra sus propiedades como una tabla arriba de todo. En Obsidian, cada `.base` las junta en una tabla.
- **Alcance, `docs/sgsi/alcance.md`:**
  - qué cubre el SGSI: la app (Android, iOS y web), su código y su CI, los servicios en la nube que usa y las personas que trabajan en ella;
  - quiénes le piden algo y qué: quienes usan la app, la AAIP, las tiendas y los proveedores.
- **Política de seguridad, `docs/sgsi/politica-de-seguridad.md`:**
  - objetivos de seguridad, roles y reglas básicas: verificación en dos pasos, cuentas personales y nunca compartidas, datos de prueba fuera de producción, cómo se avisa un incidente;
  - cómo se cuidan las computadoras del equipo: disco cifrado, bloqueo de pantalla y actualizaciones al día;
  - cuándo la aprobó la dirección.
- **Roles:** una sola persona es a la vez la dirección, que pide ISO/IEC 27001, y la responsable de seguridad, que recomienda la Res. 47/2018:
  - aprueba la política y el tratamiento de los riesgos, y acepta el riesgo que queda;
  - es dueña de todos los riesgos;
  - es titular de las cuentas de desarrollador, o representa a la empresa titular ([etapa 5](etapa-5-tiendas.md)).

  Los documentos nombran solo el rol, nunca a la persona. Quién ocupa el rol y la constancia de cada aprobación quedan fuera del repositorio.
- **Registro de proveedores, una nota por proveedor:** se arranca con seis, completados con lo que ya dice el [informe ISO](../informe-normas-iso.md#supabase-ya-tiene-iso-27001-pero-la-rls-las-claves-la-región-y-el-teléfono-quedan-del-lado-de-motoya). Lo demás se verifica en el sitio de cada proveedor, y la fuente queda en la nota.
  - **Supabase:** base de datos y Auth, y más adelante Storage, Realtime y Edge Functions. Recibe todos los datos de la cuenta. Tiene ISO/IEC 27001:2022 y SOC 2 Type 2. La transferencia y el contrato quedan `Pendiente` hasta resolver la [región](region-de-supabase.md) y el [DPA](dpa-de-supabase.md).
  - **AWS:** la infraestructura de Supabase, en la misma región. Tiene ISO/IEC 27001, 27017, 27018 y 27701. Su contrato es el de Supabase: `Subencargado`.
  - **Google:** el ingreso con Google, Google Play y, desde la [etapa 4](etapa-4-notificaciones-push.md), los avisos en Android.
  - **Expo:** EAS para armar y subir la app y, desde la etapa 4, el servicio de avisos. Hoy no recibe datos de usuarios.
  - **Apple:** el App Store y, desde la etapa 4, los avisos en iPhone. Hoy no recibe datos de usuarios.
  - **GitHub:** el código, la documentación y el CI. No recibe datos de usuarios: los datos de prueba son inventados.
- **Inventario de activos, sin un registro aparte** (control 5.9):
  - cada nota de proveedor tiene una sección *Cuentas*, con las cuentas que MotoYa tiene ahí, qué rol las maneja y si tienen verificación en dos pasos;
  - las claves de firma de la app van en la nota de Expo, porque las guarda EAS ([etapa 5](etapa-5-tiendas.md));
  - el dominio, cuando haya uno, va en la nota de su proveedor;
  - las computadoras del equipo las cubre la política.

  Junto con el inventario de datos personales, eso es el inventario de activos.
- **Inventario de datos personales, una nota por dato:** describe lo que la app hace hoy, no lo que va a hacer. Se arranca con estos datos:
  - **de la cuenta:**
    - nombre completo, DNI, teléfono, mail y contraseña;
    - lo que manda Google al ingresar con Google;
    - la sesión;
    - los datos del registro en `user_metadata.registro`, que se borran cuando se crea el perfil;
  - **del perfil:** la moto (marca, modelo y año), la patente, la ciudad y la bio;
  - **de la comunidad,** que hoy solo están en el teléfono:
    - publicaciones, comentarios y "me gusta";
    - mensajes;
    - artículos;
    - pedidos, con su origen y su destino;
    - amistades y solicitudes;
  - **técnicos:** los registros de acceso de Supabase Auth, con la IP.
- **Un dato sin una finalidad clara** se anota como pregunta para quien lleva el proyecto, porque la ley pide no juntar datos que no hacen falta (art. 4). Por ejemplo, el teléfono: hoy solo se muestra en *Mi perfil*.
- **Registro de riesgos, una nota por amenaza:** el nombre de la nota es la amenaza. Cada nota explica qué puede pasar, a qué datos o proveedores afecta, cómo se trata (con un enlace al punto del roadmap que lo resuelve) y qué riesgo queda después. Se arranca con estos:
  - una regla de RLS mal escrita deja leer datos de otra persona ([RLS](seguridad-por-fila-rls.md));
  - alguien entra a una cuenta del equipo en Supabase, GitHub, Expo, Apple o Google ([claves y verificación en dos pasos](claves-y-mfa.md));
  - se filtra la clave secreta de Supabase, o quedan activas las claves viejas (el mismo punto);
  - se pierden datos y no hay un backup que se pueda restaurar ([plan Pro y backups](plan-pro-entornos-y-backups.md));
  - un cambio rompe producción porque no hay un entorno de prueba separado (el mismo punto);
  - los datos van a un país sin protección adecuada y sin las garantías de la ley ([región de Supabase](region-de-supabase.md));
  - una filtración de la base expone los DNI. El informe propone guardar un hash con clave en vez del número;
  - los mensajes traen datos sensibles que escribe la gente, como la salud después de un accidente ([etapa 1](etapa-1-supabase.md));
  - un pedido de acceso o de supresión no se responde a tiempo ([pedidos de acceso](pedidos-de-acceso-rectificacion-y-supresion.md));
  - un incidente no se detecta o no se avisa ([procedimiento de incidentes](procedimiento-de-incidentes.md));
  - un teléfono perdido expone el perfil privado. Ya está tratado ([perfil y sesión protegidos](perfil-y-sesion-protegidos.md)): `estado: Hecho`;
  - una dependencia trae una vulnerabilidad conocida. Ya está tratado ([dependencias](dependencias-sin-vulnerabilidades.md)): `estado: Hecho`.
- **Cómo se evalúa un riesgo:**
  - el nivel es la probabilidad por el impacto, de 1 a 9;
  - el impacto cuenta el daño a las personas y a MotoYa, y se toma el mayor;
  - Claude propone los valores, y la persona responsable de seguridad los revisa y aprueba el tratamiento y el riesgo que queda;
  - el criterio para aceptar un riesgo está en las preguntas abiertas.
- **Todo va en `docs/`, aunque el repositorio es público:**
  - los proveedores y los datos personales dicen lo mismo que va a decir la política de privacidad;
  - los riesgos se escriben al nivel del informe ISO, que ya es público. Nunca llevan un detalle que sirva para atacar algo que todavía no se arregló.
- **Los registros se mantienen al día:**
  - un cambio que suma, mueve o comparte un dato personal, o que suma un proveedor, actualiza el registro en el mismo cambio. Por ejemplo, las fotos de la [etapa 2](etapa-2-fotos.md), el proveedor de mapas de la [etapa 3](etapa-3-mapa-y-ubicacion.md) y los avisos de la [etapa 4](etapa-4-notificaciones-push.md);
  - esa regla se suma a `CLAUDE.md`.
- **Revisión:**
  - cada nota tiene la fecha de su última revisión;
  - la vista *Para revisar* de cada tabla muestra las que tienen más de un año;
  - el chequeo no frena por una fecha vieja, porque el CI fallaría solo con el paso del tiempo.
- **Declaración de Aplicabilidad, en el segundo PR.** Propuesta (ver *Preguntas abiertas*):
  - un cuarto registro, `docs/sgsi/controles/`, con una nota por cada uno de los 93 controles del Anexo A;
  - por cada control: si aplica, por qué y en qué está;
  - su `.base` es la Declaración de Aplicabilidad;
  - cada riesgo enlaza los controles que lo tratan, así la Declaración no queda desconectada de los riesgos, que es un hallazgo común en las auditorías.
- **El chequeo de la documentación** (`npm run docs:check`) suma una regla, `sgsi`:
  - `proveedor`, `dato-personal` y `riesgo` se suman a los tipos de nota conocidos;
  - cada tipo vive en su carpeta, y cada nota de esas carpetas tiene su tipo, como pasa con el roadmap;
  - están las propiedades obligatorias, y las de valores fijos tienen uno de su lista. Las listas van al principio del script, como `ESTADOS_ROADMAP`;
  - `revisado` es una fecha `AAAA-MM-DD` válida, con la misma validación que la `fecha` de las decisiones;
  - `probabilidad` e `impacto` son enteros de 1 a 3;
  - cada número de `controles` existe en el Anexo A: de 5.1 a 5.37, de 6.1 a 6.8, de 7.1 a 7.14 y de 8.1 a 8.34. Hace falta al menos uno, salvo con `tratamiento: Aceptar`;
  - cada nombre en `proveedores` de un dato es una nota del registro de proveedores, así un dato no puede ir a un proveedor que no está registrado;
  - cada nota aparece en `docs/sgsi/README.md`, como las decisiones en su índice.

## Fuera de alcance

- **Hacer funcionar el SGSI:** el seguimiento, la auditoría interna y la revisión por la dirección van en [SGSI en marcha y auditoría interna](sgsi-en-marcha-y-auditoria-interna.md).
- **El procedimiento de incidentes:** tiene su [propio punto](procedimiento-de-incidentes.md). El registro de riesgos solo lo enlaza.
- **Resolver lo que los registros marcan como pendiente,** como elegir la región, aceptar los DPA o completar los formularios de las tiendas. Cada cosa tiene su punto, y acá solo se anota su estado.
- **Las políticas por tema** (control de acceso, backups, uso aceptable…): se suman cuando el análisis de riesgos las pida.
- **Copiar el texto de las normas,** que tiene derechos de autor. Los controles se citan por número, con un nombre corto en palabras propias.
- **Un chequeo automático que compare el inventario con el código.**
- **Cambios en el código de la app.**

## Datos que toca

Todos los registros llevan `tipo` y `revisado` (fecha `AAAA-MM-DD`). Las propiedades de texto con comas van entre comillas, porque el chequeo solo acepta `clave: valor` en un renglón.

**Proveedores** (`docs/sgsi/proveedores/<proveedor>.md`, `tipo: proveedor`):

| Propiedad | Qué dice | Valores |
| --- | --- | --- |
| `servicio` | Qué usa MotoYa de ese proveedor | Texto |
| `datos` | Qué datos personales recibe | Texto, o `Ninguno` |
| `region` | País o región donde guarda o trata los datos | Texto |
| `transferencia` | Si mandar los datos ahí cumple el art. 12 | `Adecuada`, `Con garantías`, `Pendiente` o `No aplica` |
| `certificaciones` | Las que publica, con la fuente en el cuerpo de la nota | Texto, o `Ninguna` |
| `contrato` | Qué contrato cubre los datos (Decreto 1558/2001, art. 25) | `DPA`, `Subencargado`, `Solo términos`, `Pendiente` o `No aplica` |

- **`transferencia`:**
  - `Adecuada`: el país está en la lista de la AAIP, como la UE, el Reino Unido o Uruguay;
  - `Con garantías`: no está en la lista, pero hay cláusulas modelo de la AAIP, un DPA presentado ante ella o el consentimiento expreso de la persona;
  - `Pendiente`: falta resolverla;
  - `No aplica`: no recibe datos personales.
- **`contrato`:**
  - `DPA`: hay un contrato de tratamiento de datos aceptado o firmado;
  - `Subencargado`: lo cubre el DPA de otro proveedor, como AWS con el de Supabase;
  - `Solo términos`: solo están los términos de uso, que no alcanzan para el art. 25;
  - `Pendiente`: falta aceptarlo;
  - `No aplica`: no recibe datos personales.
- **Vistas de `proveedores.base`:** *Todos*, *Pendientes* (`transferencia` o `contrato` en `Pendiente`) y *Para revisar*.

**Datos personales** (`docs/sgsi/datos-personales/<dato>.md`, `tipo: dato-personal`):

| Propiedad | Qué dice | Valores |
| --- | --- | --- |
| `donde` | Dónde se guarda: tabla, cuenta, almacenamiento del teléfono | Texto |
| `proveedores` | Qué proveedores lo reciben, con el nombre de su nota | Nombres separados por comas, o `Ninguno` |
| `visibilidad` | Quién lo ve dentro de la app | `Solo la persona`, `Participantes`, `Comunidad` o `Nadie` |
| `finalidad` | Para qué se usa | Texto |
| `conservacion` | Por cuánto tiempo se guarda, con los backups | Texto |
| `obligatorio` | Si hace falta para tener cuenta (art. 6) | `Sí` o `No` |
| `sensible` | Si es un dato sensible del art. 2 | `Sí`, `No` o `Puede` |

- **`visibilidad`:**
  - `Participantes`: las personas de un chat o de un pedido;
  - `Comunidad`: toda persona con sesión;
  - `Nadie`: ninguna persona desde la app, como la contraseña o los registros técnicos.

  Quien administra Supabase ve todo desde el panel. Eso va en la política, no en cada dato.
- **`sensible: Puede`:** la app no lo pide, pero la gente lo puede escribir, como la salud en un mensaje.
- **Vistas de `datos-personales.base`:**
  - *Todos*;
  - *Por visibilidad*;
  - *Para las tiendas*: las columnas que piden los formularios de privacidad;
  - *Para revisar*.

**Riesgos** (`docs/sgsi/riesgos/<amenaza>.md`, `tipo: riesgo`):

| Propiedad | Qué dice | Valores |
| --- | --- | --- |
| `probabilidad` | Qué tan posible es | `1` (baja), `2` (media) o `3` (alta) |
| `impacto` | Cuánto daño haría | `1`, `2` o `3` |
| `tratamiento` | Qué se hace con el riesgo | `Reducir`, `Aceptar`, `Evitar` o `Compartir` |
| `controles` | Controles del Anexo A que lo tratan | Números separados por comas, como `"5.15, 8.3"` |
| `estado` | En qué está el tratamiento | `Pendiente`, `En curso` o `Hecho`, como en el roadmap |

- **El nivel no es una propiedad:** lo calcula `riesgos.base` con una fórmula, así no queda desactualizado.
- **Vistas de `riesgos.base`:**
  - *Por nivel*, de mayor a menor;
  - *Abiertos*, con el estado distinto de `Hecho`;
  - *Para revisar*.

**Archivos:**

- **Carpeta nueva `docs/sgsi/`:**
  - `README.md`, `alcance.md` y `politica-de-seguridad.md`;
  - las carpetas `proveedores/`, `datos-personales/` y `riesgos/`, cada una con sus notas y su `.base`.
- **El chequeo:** `scripts/verificar-docs.ts` (regla nueva `sgsi` en el tipo `Regla`, y las listas de valores) y `scripts/__tests__/verificar-docs.test.ts`.
- **Una decisión nueva** en `docs/decisiones/`: los registros del SGSI son notas con Bases dentro de `docs/`, públicas como el resto del repositorio, con los riesgos escritos al nivel del informe ISO.
- **`CLAUDE.md`:**
  - la regla de mantener los registros al día;
  - las reglas nuevas del chequeo.
- **Documentos:**
  - [README.md](../README.md): el índice y las tres tablas en *Leerla en Obsidian*;
  - [desarrollo.md](../desarrollo.md): qué revisa el chequeo y el cambio en `CLAUDE.md`;
  - [roadmap.md](../roadmap.md) y esta nota: el estado;
  - [Borrar la cuenta](borrar-la-cuenta.md) y las etapas [3](etapa-3-mapa-y-ubicacion.md) y [4](etapa-4-notificaciones-push.md): enlazar los registros que hoy solo nombran;
  - [registro-de-cambios.md](../registro-de-cambios.md).
- **Datos personales:** los registros describen datos personales, pero no tienen ninguno. Tampoco nombran a las personas del equipo: solo su rol.

## Controles ISO y ley

- **ISO/IEC 27001, cláusulas:**
  - 4.3 (alcance);
  - 5.2 (política) y 5.3 (roles);
  - 6.1.2 (evaluación de riesgos, con criterios para aceptarlos);
  - 6.1.3 (tratamiento de riesgos y Declaración de Aplicabilidad);
  - 7.5 (información documentada): el historial de git sirve de control de versiones;
  - 8.2 (evaluar los riesgos cada tanto y con cada cambio grande).
- **Anexo A:**
  - 5.1 (políticas de seguridad) y 5.2 (roles y responsabilidades);
  - 5.9 (inventario de la información y otros activos);
  - 8.1 (dispositivos de los usuarios finales), por las computadoras del equipo;
  - 5.12 (clasificación de la información), por lo que se publica de los riesgos;
  - 5.19 a 5.23: relación con proveedores, acuerdos, cadena de suministro, seguimiento y servicios en la nube;
  - 5.31 (requisitos legales, reglamentarios y contractuales);
  - 5.34 (privacidad y protección de datos personales).
- **ISO/IEC 27701:**
  - el inventario es el registro de los tratamientos: qué datos, para qué, quién los recibe, a qué país van y cuánto se guardan;
  - los riesgos cuentan el daño a las personas, no solo a MotoYa.
- **Ley 25.326:**
  - art. 4 (datos adecuados y no excesivos, que no se guardan más de lo necesario): `finalidad` y `conservacion`;
  - art. 9 y Res. AAIP 47/2018 (seguridad): el análisis de riesgos justifica las medidas;
  - art. 12 (transferencia internacional): `transferencia`;
  - Decreto 1558/2001, art. 25 (contrato con quien trata los datos): `contrato`;
  - arts. 6 y 21: el inventario alimenta la [política de privacidad](politica-de-privacidad-y-consentimiento.md) y la [inscripción de la base](inscribir-la-base-de-datos.md).
- **Tiendas:** el inventario es la fuente de sus formularios de privacidad ([Borrar la cuenta y formularios](borrar-la-cuenta.md)).

## Cómo se prueba

- **Jest,** en `scripts/__tests__/verificar-docs.test.ts`:
  - acepta notas completas de los tres registros;
  - avisa la nota fuera de su carpeta o sin su tipo;
  - avisa la propiedad que falta o que tiene un valor desconocido;
  - avisa la fecha inválida;
  - avisa el control que no existe y el riesgo sin controles;
  - avisa el proveedor que no está registrado;
  - avisa la nota que falta en el índice.
- **`npm run docs:check`:** todas las notas nuevas pasan.
- **A mano, contra el código y las cuentas:**
  - cada campo de `MiPerfil` (`src/types/models.ts`) y cada columna de `supabase/schemas/perfiles.sql` tiene su nota en el inventario;
  - cada servicio externo del código y de `app.json` figura en el registro de proveedores;
  - los `datos` de cada proveedor coinciden con los datos que lo nombran;
  - cada cuenta del proyecto figura en la sección *Cuentas* de su proveedor.
- **En Obsidian,** con los cambios ya en `main`, porque la CLI no ve los worktrees: `obsidian base:query path=sgsi/riesgos/riesgos.base format=md` y las otras dos tablas, con todas sus vistas.
- **La persona responsable de seguridad** revisa y aprueba la política, los niveles de los riesgos y su tratamiento.

## Preguntas abiertas

- **¿Las propiedades con varios valores** (`datos`, `proveedores` y `controles`) van como texto o como listas de YAML? Las listas se ven mejor en Obsidian, pero el chequeo hoy solo acepta `clave: valor` en un renglón. Propuesta: texto en un renglón, y el detalle en el cuerpo de la nota.
- **¿Con qué criterio se acepta un riesgo?** Propuesta, con el nivel de 1 a 9:
  - hasta 2, se puede aceptar;
  - 3 o 4, se trata, o se acepta con la razón escrita;
  - 6 o 9, se trata siempre.
- **¿Cómo se arma la Declaración de Aplicabilidad?** Propuesta: el cuarto registro de *Casos*, con 93 notas. La otra opción es una tabla en una sola nota, más simple pero sin vistas ni chequeo.
- **¿Se registra la base legal de cada dato?** ISO/IEC 27701 pide identificarla y documentarla: consentimiento o relación contractual (art. 5 de la ley). Propuesta: una propiedad `base-legal`, que se decide con el abogado junto con la [política de privacidad](politica-de-privacidad-y-consentimiento.md).
- **¿Entran los proveedores que no reciben datos de usuarios, pero sí tocan el código o las cuentas?** Por ejemplo, Anthropic, por Claude Code. El control 5.19 abarca a todos. Propuesta: sí, con `datos: Ninguno`.

Parte del [camino hacia la certificación ISO](../roadmap.md#camino-hacia-la-certificación-iso).
