# Registro de cambios

Cada entrega suma una entrada arriba de todo: fecha, qué cambió y, si corresponde, qué documentos o decisiones se actualizaron.

## 2026-12-06 — SGSI: alcance, política y tres registros

Primer PR de [Armar el SGSI](roadmap/armar-el-sgsi.md), hecho a partir de su spec. El punto pasa a `En curso`; la Declaración de Aplicabilidad queda para el segundo PR.

- **Carpeta nueva [sgsi/](sgsi/README.md):**
  - el índice, que explica cada propiedad y sus valores, cómo se evalúan los riesgos, cómo se mantienen los registros y qué falta aprobar;
  - el [alcance](sgsi/alcance.md) y la [política de seguridad](sgsi/politica-de-seguridad.md), con los roles, las reglas básicas y qué hacer ante un incidente. La política queda pendiente de aprobación por la persona responsable de seguridad.
- **Tres registros, con una nota por fila y una tabla de Obsidian (`.base`) cada uno:**
  - **proveedores:** Supabase, AWS, Google, Expo, Apple, GitHub y Anthropic, con sus certificaciones, su región, su contrato y sus cuentas. Los datos salen de las páginas oficiales de cada uno, citadas en cada nota;
  - **datos personales:** 19 datos, con dónde se guardan, quién los ve, para qué, cuánto se guardan y qué proveedores los reciben. Describe lo que la app hace hoy. El teléfono y la patente quedan con una pregunta, porque no tienen una finalidad clara;
  - **riesgos:** 12 amenazas, con probabilidad, impacto, tratamiento, controles del Anexo A y estado, cada una con el punto del roadmap que la trata. La tabla calcula el nivel.
- **`npm run docs:check`** suma la regla `sgsi`: los tipos `proveedor`, `dato-personal` y `riesgo` en su carpeta, sus propiedades y valores, las fechas, los niveles, los controles que existen en el Anexo A, los proveedores registrados y el índice. Está en `scripts/verificar-docs.ts`, con 8 pruebas nuevas en `scripts/__tests__/verificar-docs.test.ts`.
  - La validación de fechas, que ahora comparten las decisiones y los registros, ya no se rompe con un mes inexistente como `2026-13-01`.
  - Un comentario de `estadoEnIndice` que había quedado arriba de otra función vuelve a su lugar.
- **Títulos de las columnas en las tablas de Obsidian:** Obsidian solo usa el `displayName` de una propiedad de las notas si va con el prefijo `note.` (por ejemplo, `note.estado`). Sin él, las tablas de [decisiones](decisiones/decisiones.base) y del [roadmap](roadmap/roadmap.base) mostraban "estado" en vez de "Estado". Se corrigió en esas dos y se usa en las tres nuevas.
- **[Decisión 0012](decisiones/0012-registros-del-sgsi-en-docs.md):** los registros del SGSI son notas con tablas de Obsidian dentro de `docs/`, públicas, con los riesgos escritos al nivel del informe ISO y con roles en vez de personas.
- **`CLAUDE.md`:** pide mantener los registros al día en el mismo cambio y describe la regla nueva del chequeo.
- **Documentos actualizados:**
  - [README.md](README.md): el SGSI en el índice, la regla de mantener los registros y sus tres tablas en *Leerla en Obsidian*;
  - [desarrollo.md](desarrollo.md): qué revisa el chequeo y el cambio en `CLAUDE.md`;
  - [roadmap.md](roadmap.md) y la nota del punto: `En curso`, y la spec con el dato que se sumó al inventario (el id y la fecha de alta de la cuenta) y cómo se escriben los controles de un riesgo aceptado;
  - [Borrar la cuenta](roadmap/borrar-la-cuenta.md) y las etapas [3](roadmap/etapa-3-mapa-y-ubicacion.md) y [4](roadmap/etapa-4-notificaciones-push.md): enlazan los registros que antes solo nombraban.
- **Cómo se probó:** `npm run docs:check`, `npm run lint`, `npm run typecheck` y `npx jest --ci` sin problemas, y las tres tablas probadas en Obsidian con su CLI.

## 2026-12-06 — Spec de "Armar el SGSI"

- **[roadmap/armar-el-sgsi.md](roadmap/armar-el-sgsi.md)** tiene su spec, con `spec: Lista`. Es el primer punto del grupo *SGSI y certificación* con spec, y la primera spec `Lista`. Todavía no se implementa nada: la spec es el pedido.
- **Qué propone:**
  - una carpeta nueva, `docs/sgsi/`, con el alcance, la política de seguridad y un índice;
  - tres registros como tablas de Obsidian Bases, con una nota por fila y un `.base` por registro, como las decisiones y el roadmap:
    - proveedores: Supabase, AWS, Google, Expo, Apple, GitHub y Anthropic (controles 5.19 a 5.23);
    - datos personales: qué dato, dónde se guarda, quién lo ve, para qué, con qué base legal y por cuánto tiempo (ISO/IEC 27701 y control 5.34). También es la fuente de los formularios de privacidad de las tiendas;
    - riesgos: probabilidad, impacto, tratamiento, controles del Anexo A y estado, con un enlace al punto del roadmap que trata cada uno;
  - qué propiedades lleva cada registro y qué valores permite;
  - la Declaración de Aplicabilidad en un segundo PR, como un cuarto registro con los 93 controles;
  - una regla nueva, `sgsi`, en `npm run docs:check`, con sus pruebas: tipos de nota nuevos, valores permitidos, fechas, números de control que existen en el Anexo A y proveedores registrados.
- **Ya decidido:**
  - todo va en `docs/`, aunque el repositorio es público. Los riesgos se escriben al nivel del informe ISO, sin detalles que sirvan para atacar algo que todavía no se arregló;
  - una sola persona es la dirección y la responsable de seguridad: aprueba la política y el tratamiento de los riesgos, y es dueña de todos. Los documentos nombran solo el rol; quién lo ocupa queda fuera del repositorio;
  - el inventario de activos no es un registro aparte: cada nota de proveedor suma sus cuentas, las claves de firma van en la de Expo y la política cubre las computadoras del equipo;
  - las propiedades con varios valores (`datos`, `proveedores` y `controles`) son texto en un renglón, con el detalle en el cuerpo de la nota;
  - un riesgo de nivel 1 o 2 se puede aceptar; uno de 3 o 4 se trata, o se acepta con la razón escrita; uno de 6 o 9 se trata siempre;
  - la Declaración de Aplicabilidad es el cuarto registro, `docs/sgsi/controles/`, con 93 notas, en el segundo PR;
  - los datos personales llevan una propiedad `base-legal`, cuyo valor se decide con el abogado junto con la política de privacidad;
  - el registro incluye a los proveedores que no reciben datos de usuarios, como Anthropic por Claude Code, con `datos: Ninguno`.
- **Preguntas abiertas:** ninguna. Con todas respondidas, quien lleva el proyecto pasó la spec a `Lista`. Ya se puede pedir "implementá `roadmap/armar-el-sgsi.md`".
- **[roadmap.md](roadmap.md), *Specs*:** la lista de qué puntos tienen spec suma este, con la spec lista.
- **Cómo se probó:** lint, typecheck y `npm run docs:check` sin problemas.

## 2026-12-06 — Specs en las notas del roadmap

- **Cómo se trabaja ahora:** cada punto del roadmap puede llevar su spec en la misma nota. Cuando la spec está lista, alcanza con pedir "implementá `roadmap/<nota>.md`".
- **[roadmap.md](roadmap.md), sección nueva *Specs*:** cómo se escribe una spec, sus secciones y cuándo pasa de `Borrador` a `Lista`. Solo quien lleva el proyecto la pasa a `Lista`.
- **Propiedad nueva `spec`** en las notas del roadmap: `Borrador` o `Lista`. Sin la propiedad, el punto no tiene spec.
- **Plantilla nueva:** [plantillas/spec-del-roadmap.md](plantillas/spec-del-roadmap.md), con las siete secciones:
  - *Qué hace*;
  - *Casos*;
  - *Fuera de alcance*;
  - *Datos que toca*;
  - *Controles ISO y ley*;
  - *Cómo se prueba*;
  - *Preguntas abiertas*.
- **Specs en borrador** para los nueve puntos pendientes que terminan en cambios en la app:
  - [etapa 1](roadmap/etapa-1-supabase.md), con una propuesta de orden en seis pasos;
  - etapas [2](roadmap/etapa-2-fotos.md), [3](roadmap/etapa-3-mapa-y-ubicacion.md), [4](roadmap/etapa-4-notificaciones-push.md) y [5](roadmap/etapa-5-tiendas.md);
  - [seguridad por fila (RLS)](roadmap/seguridad-por-fila-rls.md);
  - [política de privacidad](roadmap/politica-de-privacidad-y-consentimiento.md);
  - [pedidos de acceso](roadmap/pedidos-de-acceso-rectificacion-y-supresion.md);
  - [borrar la cuenta](roadmap/borrar-la-cuenta.md).
- **Qué traen las specs:** salen del código, del [modelo de datos](modelo-de-datos.md) y del [informe ISO](informe-normas-iso.md). Lo que falta decidir quedó en *Preguntas abiertas*, a veces con una propuesta. Por ejemplo:
  - el perfil público en una tabla aparte o en una vista;
  - denunciar y bloquear, que piden las tiendas;
  - qué pasa con los mensajes de una cuenta borrada;
  - qué se hace con la patente en las fotos de motos;
  - la edad mínima.
- **[roadmap/roadmap.base](roadmap/roadmap.base):**
  - la columna *Spec* en la vista *Pendiente*;
  - una vista nueva, *Para implementar*, con los puntos que tienen la spec `Lista` y no están hechos.
- **[README.md](README.md), *Leerla en Obsidian*:**
  - las cuatro vistas de la tabla del roadmap;
  - cómo activar el complemento Plantillas para insertar la spec.
- **`CLAUDE.md`:** cómo implementar un punto a partir de su spec:
  - leerla antes de programar;
  - si no está `Lista`, hacer primero las preguntas abiertas;
  - hacer exactamente sus casos y nada de lo que está fuera de alcance;
  - escribir specs nuevas solo como `Borrador`.
- **`npm run docs:check` revisa las specs** (`scripts/verificar-docs.ts`, regla nueva `spec`):
  - `spec` va solo en las notas del roadmap y en la plantilla, y vale `Borrador` o `Lista`;
  - la spec tiene sus siete secciones (lista `SECCIONES_SPEC` al principio del script);
  - una spec `Lista` no tiene ítems en *Preguntas abiertas*.

  Suma 3 pruebas en `scripts/__tests__/verificar-docs.test.ts`. `CLAUDE.md` describe las reglas nuevas.
- **Cómo se probó:**
  - lint, typecheck, las pruebas y `npm run docs:check` sin problemas: las nueve specs y la plantilla cumplen las reglas;
  - con una spec pasada a `Lista` a propósito, el chequeo la frenó en el renglón de *Preguntas abiertas*;
  - la tabla del roadmap no se abrió en Obsidian, porque la CLI no ve los worktrees.
- **Documentos:** actualizados [desarrollo.md](desarrollo.md) (la fila de `CLAUDE.md` y qué revisa el chequeo) y [README.md](README.md) (*Cómo mantener esta carpeta*).

## 2026-12-06 — Diagramas del modelo de datos

- **[modelo-de-datos.md](modelo-de-datos.md), sección nueva *Cómo se relacionan*:** tres diagramas de entidad y relación en Mermaid, uno por área:
  - perfil y publicaciones;
  - amistades y chats;
  - market y pedidos.
- **Qué muestran:** cada entidad de `src/types/models.ts` con sus campos, qué campo guarda el id de otra (`FK`) y cuántos puede haber de cada lado de cada relación.
  - Marcan como **privado** el DNI, el teléfono, el mail y la patente, los datos que nunca pasan a `PerfilPublico`. Así el diagrama también ayuda a identificar los datos personales que guarda la app (control 5.34 de ISO/IEC 27001 y los de privacidad de ISO/IEC 27701).
  - Una tabla corta explica cómo leer las puntas de las líneas.
  - Una nota aclara qué va dentro de otra entidad y qué está hoy en Supabase.
- **Por qué tres diagramas y no uno:** con las nueve entidades juntas, Mermaid las pone en una sola fila de más de 2000 px. GitHub y Obsidian la achican hasta que no se lee. Partido, ninguno pasa de unos 1000 px de ancho.
- **Cómo se probó:** se dibujaron con Mermaid 10 y 11. Ninguno dio error, y no hay etiquetas encimadas entre sí ni sobre las cajas. También se comprobó que el texto del documento es idéntico al que se probó.
- **Documentos:** actualizado [README.md](README.md): el índice dice que `modelo-de-datos.md` tiene los diagramas.

## 2026-12-06 — Revisión automática de la documentación

- **`scripts/verificar-docs.ts`, nuevo**, se corre con `npm run docs:check`. Revisa `docs/` y avisa con archivo y renglón:
  - enlaces relativos rotos y anclas que no coinciden con ningún título (con el formato de GitHub);
  - sintaxis que solo entiende Obsidian fuera del código: `[[…]]`, `![[…]]`, `==…==` y `%%…%%`;
  - frontmatter que no es `clave: valor`, y tipos de nota desconocidos;
  - decisiones con `estado` o `fecha` inválidos, con el número repetido o que no figuran en `decisiones/README.md`;
  - notas del roadmap (`tipo: roadmap`) fuera de `roadmap/`, con propiedades inválidas, con el `orden` repetido o cuyo estado no coincide con el de `roadmap.md`. Se activa sola cuando existan esas notas.
- **Pruebas:** 18 nuevas, en `scripts/__tests__/verificar-docs.test.ts`. Usan documentos armados en memoria y cubren cada regla, en el caso bueno y en los que tienen que fallar.
- **Revisión automática (CI):** `.github/workflows/ci.yml` suma el paso `npm run docs:check`, dentro del mismo job *Lint, tipos y pruebas*. Ese job es el que exige la protección de `main`, así que el chequeo pasa a ser obligatorio sin tocar la protección.
- **`package.json`:**
  - script nuevo `docs:check`;
  - `npm run format` también formatea `scripts/`.
- **[README.md](README.md):** *Cómo mantener esta carpeta* suma el chequeo.
- **Se apoya en la entrega de la CLI de Obsidian.** Esa entrega corrige el único problema que encontró el chequeo en `docs/`: el **Usar `[[Wikilinks]]`** de `README.md`.
- **`CLAUDE.md`:**
  - suma el comando y lo pide cuando cambia `docs/`;
  - aclara que el job del CI no se renombra;
  - explica qué reglas impone el chequeo;
  - indica que las pruebas importan desde `@jest/globals`.
- **Cómo se probó:**
  - lint, typecheck, las 120 pruebas, Prettier y `npm run docs:check`, sin problemas;
  - el chequeo, sobre las ramas de las entregas del diagrama de sesión y del roadmap en notas: solo marca ese `[[Wikilinks]]` viejo. Las 22 notas del roadmap coinciden con su índice, y las anclas con tilde (`#navegación`, `#qué-pasa-al-entrar`) se resuelven;
  - en una copia del roadmap en notas, con un estado cambiado, un `orden` repetido y un enlace mal escrito a propósito, detectó los cuatro problemas y terminó con error.
- **Documentos:** actualizado [desarrollo.md](desarrollo.md): pasos del CI, pruebas, configuración y qué revisa el chequeo, en *Documentación*.

## 2026-12-06 — CLI de Obsidian para consultar la documentación

- **[README.md](README.md), sección *Leerla en Obsidian*:** explica cómo activar la CLI de Obsidian (*Configuración → General → Avanzado → Interfaz de línea de comandos*). Suma tres comandos para revisar la documentación: la tabla de una base, los enlaces rotos y las propiedades de una nota. También aclara el límite: la CLI solo ve la bóveda que Obsidian tiene abierta, no los worktrees de `.claude/`.
- **Enlace roto corregido:** en la misma sección, **Usar `[[Wikilinks]]`**, el nombre de la opción de Obsidian, pasa a ir entre comillas invertidas. Obsidian lo tomaba como enlace interno a una nota "Wikilinks" que no existe. Lo encontró `obsidian unresolved` y era el único enlace roto de `docs/`.
- **`CLAUDE.md`:** si la CLI está disponible, usarla para revisar la documentación como la ve Obsidian. Incluye el mismo límite de los worktrees.
- **Cómo se probó** (con Obsidian 1.15.1):
  - `obsidian version`, `bases`, `base:query` sobre `decisiones.base` (las dos vistas), `unresolved`, `properties` y `search`;
  - el comando anda en PowerShell y en Git Bash.
- **Documentos:** actualizado [desarrollo.md](desarrollo.md), en la sección *Documentación*.

## 2026-12-06 — El roadmap, una nota por punto y tabla en Obsidian

- **Carpeta nueva `docs/roadmap/` con 22 notas**, una por punto: las 6 etapas y los 16 puntos del camino hacia la certificación ISO.
  - Cada nota lleva las propiedades `tipo: roadmap`, `grupo`, `estado` y `orden`:
    - `grupo` puede ser `Etapas`, `Ley y tiendas`, `Seguridad técnica` o `SGSI y certificación`;
    - `estado` puede ser `Hecho`, `En curso` o `Pendiente`;
    - `orden` es la posición dentro del grupo.
  - El texto de cada nota es el que ya estaba en `roadmap.md`. Los puntos con varias partes quedan en una lista.
  - Los tres puntos ISO ya hechos pasan al grupo *Seguridad técnica*.
- **Nuevo [roadmap/roadmap.base](roadmap/roadmap.base)** (Obsidian Bases) con tres vistas: *Por grupo*, *Pendiente* y *Por estado*.
- **[roadmap.md](roadmap.md) pasa a ser el índice para GitHub:**
  - las etapas, en una tabla con enlace y estado;
  - los puntos ISO, en listas con casilla agrupadas como en la base;
  - arriba, cómo se mantiene: si un punto cambia de estado, se actualizan la nota y su renglón; un punto nuevo es una nota nueva.
- **`CLAUDE.md`:**
  - explica cómo se llevan las notas del roadmap y qué propiedades usan;
  - lo que un cambio no pueda cumplir de las normas ISO se anota como nota pendiente;
  - la lista de documentos a mantener al día suma `roadmap/`.
- **Cómo se probó:** un script revisó lo siguiente, sin problemas:
  - el YAML de la base y de las 22 notas;
  - que los valores de `grupo` y `estado` sean los permitidos y que no se repita un `orden` dentro de un grupo;
  - que cada nota aparezca una sola vez en `roadmap.md`, con el mismo estado;
  - los enlaces y las anclas.

  La base no se abrió en Obsidian. Usa la misma estructura que [decisiones.base](decisiones/decisiones.base).
- **Documentos:** actualizados [README.md](README.md) (índice, *Cómo mantener esta carpeta* y *Leerla en Obsidian*) y [desarrollo.md](desarrollo.md) (fila de `CLAUDE.md`).

## 2026-12-06 — Diagrama de los estados de la sesión

- En [arquitectura.md](arquitectura.md#navegación), el esquema de texto de *Navegación* pasa a ser un diagrama `mermaid`. Muestra:
  - los estados de `useSesion` (`src/lib/sesion.ts`);
  - las dos preguntas de `procesar()`: primero la sesión y el enlace de recuperación, después el perfil;
  - los botones que cierran la sesión.
- Se suma una tabla con lo que se ve en cada estado. El esquema anterior solo mostraba `(auth)` y `(app)`. Ahora aparecen también *Completá tu perfil*, *Elegí una contraseña nueva* y *No pudimos entrar*.
- [cuentas-y-login.md](cuentas-y-login.md#qué-pasa-al-entrar) enlaza al diagrama.
- El código no cambia.
- **Cómo se probó:** el diagrama se dibujó con mermaid 10 y 11, sin errores ni etiquetas encimadas.

## 2026-12-06 — Las ramas se borran al mergear el PR

- **Regla nueva:** cada vez que se mergea un PR, se borra su rama.
- **GitHub:** se activó la opción del repositorio *Automatically delete head branches*. Desde ahora GitHub borra sola la rama de cada PR mergeado, también cuando el merge se hace desde la web. Es una opción de GitHub, no un archivo del repositorio.
- **Ramas borradas a mano** (todas mergeadas, se pueden restaurar desde su PR):
  - `claude/happy-shamir-e7005c`, del PR #6;
  - `claude/sacar-glob-7`, del PR #7;
  - `claude/normas-iso`, del PR #8.

  Se borraron en GitHub y en la copia local.
- [desarrollo.md](desarrollo.md) suma la sección *Ramas y pull requests*, con la regla y cómo borrar la copia local.
- `CLAUDE.md` suma la regla, en la parte de comandos.

## 2026-12-06 — Regla principal: cumplir las normas ISO para poder certificar

- **Regla nueva del proyecto:** toda la app tiene que cumplir ISO/IEC 27001:2022 (con la Enmienda 1:2024) e ISO/IEC 27701:2025 para poder certificar. La Ley 25.326 sigue siendo el mínimo que obliga la ley. Cada cambio se revisa contra los controles que le aplican y nunca debilita uno que ya se cumple.
- **Nuevo [informe-normas-iso.md](informe-normas-iso.md):** la investigación del 5 de diciembre sobre las normas ISO de seguridad de la información y la Ley 25.326, que hasta ahora estaba fuera del repositorio.
  - Se sumó tal como se escribió, con un título nuevo y una nota arriba.
  - La nota aclara que su recomendación de dejar la certificación para más adelante ya no rige, y que las dos deudas del código que señala se corrigieron en la decisión 0008.
- **[roadmap.md](roadmap.md)** suma el *Camino hacia la certificación ISO*, con lo hecho y lo pendiente:
  - las obligaciones de la ley y de las tiendas;
  - los controles técnicos;
  - el sistema de gestión (SGSI) y la auditoría.
- `CLAUDE.md` suma la sección *ISO compliance*: la regla, los controles del Anexo A que más pesan para la app y qué hacer cuando un cambio no puede cumplir uno.
- **Documentos:**
  - Decisión nueva: [0010](decisiones/0010-cumplir-iso-27001-y-27701.md).
  - Actualizados [README.md](README.md), que suma la regla y el informe al índice, [decisiones/README.md](decisiones/README.md) y [desarrollo.md](desarrollo.md), en la fila de `CLAUDE.md`.

## 2026-12-06 — Sin `glob` 7: se cierra la alerta de Dependabot que quedaba

- GitHub (Dependabot) seguía marcando `glob` 7.2.3 (alerta 5, GHSA-c6wh-w8c3-cv3g). Llegaba a la cobertura de Jest por `babel-plugin-istanbul` 6.1.1 y `test-exclude` 6. La [decisión 0005](decisiones/0005-overrides-de-dependencias-por-seguridad.md) la había dejado abierta porque forzar `glob` 14 rompía esa herramienta.
- `package.json` suma un override: `test-exclude@<7.0.0` pasa a `^7.0.2`. `test-exclude` 7 se usa igual que la 6 y busca archivos con `glob` 10, que los `overrides` ya llevan a la 14.0.7.
- `package-lock.json`, regenerado con npm 11:
  - se van `glob` 7.2.3 y sus dependencias (`inflight`, `once`, `wrappy`, `fs.realpath`, `path-is-absolute` y dos copias de `minimatch` 3);
  - las copias de `test-exclude` 7.0.2 que traía Jest 30 quedan en una sola.
  - Todo es de desarrollo: la app instalada no cambia.
- **Cómo se probó:**
  - `npm audit` sin vulnerabilidades;
  - lint, typecheck, las pruebas y `npx jest --coverage`;
  - `expo-doctor` (20/20);
  - un archivo pasado directamente por `babel-plugin-istanbul` 6.1.1: instrumenta los de `src/` y deja afuera las pruebas.
- `CLAUDE.md` menciona el override nuevo y la decisión 0009.
- **Documentos:**
  - Decisión nueva: [0009](decisiones/0009-test-exclude-7-sin-glob-7.md).
  - Actualizados [desarrollo.md](desarrollo.md) y [decisiones/README.md](decisiones/README.md).
  - [decisiones/0005](decisiones/0005-overrides-de-dependencias-por-seguridad.md) suma una nota.

## 2026-12-05 — Datos privados y sesión protegidos en el teléfono, DNI fuera de la cuenta

- **El perfil propio ya no se guarda en AsyncStorage.** El DNI, el teléfono, el mail y la patente van al almacenamiento seguro del sistema: Keychain en iOS y Keystore en Android, fuera de las copias de seguridad.
  - En la web van a `sessionStorage`, que se borra al cerrar la pestaña.
  - El resto de los datos de la app sigue en AsyncStorage.
  - Archivo nuevo: `src/lib/almacenamiento.ts`. El store (`src/store/app-store.ts`) lo usa para guardar.
- **La sesión de Supabase se guarda cifrada en el teléfono.** El token de acceso, el de renovación y el verificador de PKCE se cifran con AES-256-GCM (`expo-crypto`) antes de ir a AsyncStorage. La clave se genera una vez y va al almacenamiento seguro.
  - Funciona como el ejemplo de Supabase para Expo, pero con el módulo oficial de Expo en lugar de `aes-js`.
  - Está en `almacenamientoDeSesion` (`src/lib/almacenamiento.ts`), y `src/lib/supabase.ts` lo usa en Android e iOS.
  - En la web la sesión sigue en `localStorage`: no hay almacenamiento seguro y los enlaces del mail se abren en otra pestaña.
  - Si la clave se pierde o lo cifrado está dañado, se borra la sesión y hay que volver a ingresar.
- **Lo guardado por la versión anterior se pasa solo al formato nuevo** al abrir la app: el perfil sale de AsyncStorage y la sesión se cifra, sin perder datos, sin cerrar la sesión y sin cambiar la versión del store.
- **Los datos del registro se borran de la cuenta.** Con el perfil ya creado en `perfiles`, la app borra el DNI, el teléfono y la moto que quedaban en los metadatos de la cuenta de Supabase (`user_metadata.registro`). Funciones: `borrarDatosDeRegistro` en `src/lib/cuenta.ts`, llamada desde `src/lib/sesion.ts`.
  - Para las cuentas viejas que no vuelvan a entrar hay una consulta de limpieza en [cuentas-y-login.md](cuentas-y-login.md).
- **Dependencias nuevas**, con `npx expo install`: `expo-secure-store` (~58.0.3) y `expo-crypto` (~58.0.9, sin complemento).
  - `app.json` suma su complemento con `faceIDPermission: false`, porque la app no usa Face ID.
  - Actualizados `package.json` y `package-lock.json` (npm 11).
- **Pruebas:**
  - `jest.setup.js` suma una versión en memoria de `expo-secure-store` y una de `expo-crypto` que cifra con AES-GCM de verdad (el `crypto` de Node).
  - Nuevo `src/lib/__tests__/almacenamiento.test.ts`: separar y volver a juntar el perfil, descartar uno de otra cuenta, migrar lo guardado antes y verificar que el DNI, el teléfono, el mail, la patente y los tokens no queden legibles en AsyncStorage. También prueba el paso de texto a UTF-8 y una sesión dañada.
  - Los tokens de esas pruebas son textos inventados sin forma de token real: uno con forma de JWT hizo que GitGuardian lo marcara como secreto en el PR.
  - Ese aviso (incidente 42766707 de GitGuardian, en el commit `1f12ff1`) se marcó en el panel de GitGuardian como falso positivo, porque no era un secreto real. No se reescribió la historia de la rama.
- **Cómo se probó:** pruebas automáticas, typecheck, lint y `expo-doctor`, más la versión web en modo de prueba. En la web se verificó que:
  - un perfil guardado con el formato anterior se pasa al nuevo (sale de `localStorage` y va a `sessionStorage`);
  - al recargar, *Mi perfil* muestra los datos privados;
  - al cerrar sesión se borran los dos.
- **Qué no se probó:** en un teléfono (Keychain, Keystore y el cifrado nativo de `expo-crypto`) ni contra un proyecto real de Supabase, que todavía no existe. El cifrado de la sesión solo corre en el teléfono, así que por ahora lo cubren únicamente las pruebas automáticas.
- `CLAUDE.md` describe cómo se guardan el perfil y la sesión, el borrado de los datos del registro y los nuevos mocks de las pruebas.
- **Documentos:**
  - Decisión nueva: [0008](decisiones/0008-perfil-en-almacenamiento-seguro.md).
  - Actualizados [arquitectura.md](arquitectura.md), [cuentas-y-login.md](cuentas-y-login.md), [modelo-de-datos.md](modelo-de-datos.md), [desarrollo.md](desarrollo.md), [decisiones/README.md](decisiones/README.md) y [decisiones/0006](decisiones/0006-cuentas-con-supabase-auth.md), que suma una nota.

## 2026-12-05 — ¿Olvidaste tu contraseña?

- *Ingresar* suma el enlace **¿Olvidaste tu contraseña?** (solo con Supabase configurado: en modo de prueba no hay contraseñas).
- Pantalla nueva `src/app/(auth)/recuperar-contrasena.tsx`: se escribe el mail y Supabase manda un enlace. Responde siempre *"si hay una cuenta con ese mail, te mandamos un enlace"*, exista o no la cuenta; el límite de Supabase por pedidos repetidos a una misma cuenta también se responde así, porque avisarlo revelaría que la cuenta existe. Los demás errores (demasiados pedidos, mail inválido, sin conexión) se muestran en español.
- Pantalla nueva `src/app/nueva-contrasena.tsx` (*Elegí una contraseña nueva*): aparece al volver desde el enlace y no deja entrar a la app hasta guardar la contraseña (8 a 72 caracteres, con letras y números, repetida). *Cancelar* cierra la sesión del enlace y deja la contraseña de antes.
- `src/app/auth-callback.tsx` reconoce el enlace de recuperación (`tipo=recuperar`) y, si no sirve (venció, ya se usó o se abrió en otro dispositivo), muestra *No pudimos abrir el enlace* con *Pedir otro enlace*. Los regresos desde Google y desde el mail de confirmación siguen igual.
- `src/lib/sesion.ts`: estado nuevo `nueva-contrasena`. El aviso `PASSWORD_RECOVERY` de Supabase se escucha desde que se carga el archivo (en la web llega antes de que la app empiece a seguir la sesión) y, hasta elegir la contraseña, la sesión del enlace no carga el perfil ni entra a la app. Nueva `elegirContrasenaNueva`.
- `src/lib/cuenta.ts`: nuevas `pedirRecuperacion`, `errorDeRecuperacion` y `cambiarContrasena`; `direccionDeRegreso` acepta el tipo de regreso; `traducir` se exporta (para las pruebas) y traduce errores nuevos: contraseña igual a la anterior, sesión cerrada, pedido de volver a identificarse y enlace abierto en otro dispositivo (`pkce_code_verifier_not_found`).
- `src/lib/validacion.ts`: nueva `validarContrasenaNueva`; comparte con `validarCuenta` la regla de repetir la contraseña.
- `src/app/_layout.tsx`: guarda nueva para `nueva-contrasena` y **arreglo**: cada `Stack.Protected` lleva `redirectTo` cuando toca *Completá tu perfil* o *Elegí una contraseña nueva*. Sin eso, Expo Router mandaba a `auth-callback` y la navegación se repetía sin fin ("Maximum update depth exceeded"). Apareció al probar la recuperación; por el mismo motivo (Expo Router elige la pantalla libre de nombre más corto, y `auth-callback` es más corto que `completar-perfil`) también afectaba a *Completá tu perfil* (primera vez con Google), que nunca se había probado con Supabase. Con el arreglo, las dos se probaron en la web.
- `src/app/(auth)/_layout.tsx`: título *Recuperar contraseña*.
- Pruebas nuevas: `validarContrasenaNueva`, la respuesta al pedir el mail y las traducciones nuevas.
- **Qué se probó:** lint, tipos y pruebas; en la versión web, en modo de prueba (el enlace no aparece) y contra un servidor que imita a Supabase (armado solo para la prueba, no queda en el proyecto): pedir el mail (mail inválido, límite por cuenta respondido como envío, límite por pedidos mostrado), abrir el enlace hasta *Elegí una contraseña nueva*, contraseñas que no coinciden, contraseña igual a la anterior, guardar y entrar a la app, cuenta sin perfil que sigue a *Completá tu perfil*, *Cancelar*, y enlaces que no sirven (rechazado, vencido y abierto en otro navegador).
- **Qué no se probó:** con un proyecto real de Supabase (el mail de verdad, la plantilla y las direcciones de regreso con `?tipo=recuperar`) ni en el teléfono (Android, iOS ni Expo Go), donde el código se canjea en `auth-callback` y el aviso llega en ese momento.
- Documentos: [cuentas-y-login.md](cuentas-y-login.md) (cómo funciona, piezas del código, qué pasa al entrar, configuración y pendientes), [roadmap.md](roadmap.md), [arquitectura.md](arquitectura.md), [producto.md](producto.md), [validaciones.md](validaciones.md), el `README.md` del proyecto y `CLAUDE.md`. Decisión nueva: [0007](decisiones/0007-recuperar-la-contrasena.md).

## 2026-12-05 — Plantilla de variables de entorno (`.env.example`)

- Nuevo `.env.example` en la raíz: plantilla con `EXPO_PUBLIC_SUPABASE_URL` y `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` vacías y los pasos para usarla. Se copia como `.env.local` y se completa. Con los valores vacíos la app sigue en modo de prueba.
- El comentario de `src/lib/supabase.ts` ya nombraba este archivo, pero no existía: ahora sí.
- Documentos: [cuentas-y-login.md](cuentas-y-login.md) (paso 4 de la configuración), [desarrollo.md](desarrollo.md) (*Variables de entorno* y tabla de configuración) y `CLAUDE.md`.

## 2026-12-05 — Documentación completa y lista para Obsidian

- **Regla nueva:** todo cambio en el proyecto se documenta en `docs/`, sin excepciones (código, configuración, dependencias, CI, herramientas, archivos para agentes de IA y la propia documentación). Está en [README.md](README.md) y en `CLAUDE.md`.
- Nuevo [desarrollo.md](desarrollo.md): versiones de Node y npm, cómo agregar dependencias, variables de entorno, revisión automática, pruebas, archivos de configuración, editor y archivos para agentes de IA. Documenta cosas que ya existían y no estaban escritas (`AGENTS.md`, `.claude/settings.json`, `.vscode/`, el uso de npm 11 para el `package-lock.json`).
- [cuentas-y-login.md](cuentas-y-login.md) suma *Qué pasa al entrar*: cómo se decide qué pantalla ver, de dónde sale el perfil y qué pasa sin conexión o con un DNI repetido.
- Las decisiones (y la plantilla) llevan la fecha y el estado como propiedades al principio del archivo (`tipo`, `estado`, `fecha`) en lugar de viñetas. GitHub las muestra como tabla.
- Nueva [decisiones/decisiones.base](decisiones/decisiones.base): tabla de decisiones en Obsidian, con una vista agrupada por estado.
- `.obsidian/` queda fuera de git.
- Nuevo `.claude/launch.json`: le dice a Claude (app de escritorio) cómo levantar la versión web (`npm run web`, puerto 8081).
- `CLAUDE.md` suma las variables de Supabase, la revisión automática, los `overrides` de dependencias, cómo funciona la sesión (`src/lib/sesion.ts`), qué pasa al subir la versión de los datos guardados, detalles de las pruebas y las reglas de la documentación.
- Documentos: [README.md](README.md) suma *Leerla en Obsidian*, `desarrollo.md` en el índice y la regla de documentar todo; actualizados [decisiones/README.md](decisiones/README.md) y [cuentas-y-login.md](cuentas-y-login.md).

## 2026-12-05 — Revisión automática en GitHub (CI)

- Cada pull request y cada cambio en `main` corre en GitHub Actions la revisión de estilo (`npm run lint`), de tipos (`npm run typecheck`) y las pruebas (`npx jest --ci`). El archivo es `.github/workflows/ci.yml`.
- Corre con Node 24 (npm 11), la misma versión con la que se genera el `package-lock.json`: npm 10 interpreta distinto los `overrides` de `package.json`. *(Detalle agregado después: no había quedado anotado.)*

## 2026-12-05 — Cuentas reales: registro, ingreso con mail y con Google

- Se conecta **Supabase Auth**. Se puede crear una cuenta con mail y contraseña, ingresar con mail y contraseña, o **continuar con Google**.
- El registro pide **nombre completo, DNI, teléfono, mail, contraseña** y **¿tenés moto?** (si tenés: marca, modelo, año y patente), en 4 pasos con validaciones argentinas.
- La primera vez que alguien entra con Google se le pide **completar el perfil** (DNI, teléfono y moto; el nombre viene de Google).
- El perfil se guarda en la tabla `perfiles` de Supabase (`supabase/schemas/perfiles.sql`); cada persona solo puede leer y editar el suyo y un DNI no se puede repetir.
- Pantallas nuevas: ingresar, revisá tu mail, completá tu perfil y regreso desde Google o desde el mail. *Mi perfil* muestra teléfono y mail entre los datos privados.
- El nombre pasa a ser un solo campo (`nombreCompleto`). Los perfiles de prueba guardados antes se descartan.
- Sin Supabase configurado, la app sigue en **modo de prueba** (perfil solo en el teléfono).
- Se probó el registro completo en la versión web en modo de prueba. El ingreso real con Supabase y Google todavía no se probó: falta crear el proyecto (pasos en [cuentas-y-login.md](cuentas-y-login.md)).
- Documentos: nuevo [cuentas-y-login.md](cuentas-y-login.md); actualizados producto, arquitectura, modelo de datos, validaciones y roadmap. Decisión nueva: [0006](decisiones/0006-cuentas-con-supabase-auth.md).

## 2026-12-05 — Alertas de seguridad de dependencias

- GitHub marcó 4 alertas moderadas en `glob` y `minimatch` (librerías para buscar archivos por patrones). Llegan a través de Jest, ESLint y `@expo/fingerprint`; ninguna va dentro de la app instalada en el teléfono.
- Se agregan `overrides` en `package.json` para usar `glob` ^14.0.6 y `minimatch` ^11.0.8. Se cierran 3 de las 4 alertas.
- Queda abierta la de `glob` 7.2.3 (cobertura de Jest): actualizarla rompería la herramienta y el fallo no aplica a esa versión.
- Pruebas, cobertura, typecheck, lint, `@expo/fingerprint` y `expo-doctor` siguen pasando.
- Decisión nueva: [0005](decisiones/0005-overrides-de-dependencias-por-seguridad.md).

## 2026-12-05 — Carpeta de documentación

- Se crea `docs/` con el índice, producto, arquitectura, modelo de datos, validaciones, roadmap, registro de decisiones y este registro de cambios.
- Se agrega `CLAUDE.md` con la guía para trabajar en el código.

## 2026-12-05 — Base de la app (etapa 0)

- App comunitaria con Expo SDK 58, Expo Router y TypeScript, para Android, iOS y web.
- Registro en 3 pasos (nombre, apellido, DNI y moto) con validaciones para formatos argentinos.
- Muro con publicaciones, me gusta, comentarios y reposts.
- Perfiles públicos (sin DNI ni patente) y solicitudes de amistad.
- Marketplace entre personas con búsqueda, categorías y publicación.
- Chats directos y grupos.
- Pedidos de viajes y envíos que acepta quien tiene moto.
- Tema claro y oscuro; pruebas con Jest, ESLint y Prettier.
- Todo funciona con datos de prueba guardados en el teléfono; todavía no hay servidor.
