# Documentación de MotoYa

Esta carpeta es el registro de toda la documentación del proyecto: qué hace la app, cómo está armada, qué decisiones se tomaron y qué cambió en cada etapa.

## Regla principal: normas ISO

> [!IMPORTANT]
> **Toda la app tiene que cumplir las normas ISO/IEC 27001 y 27701 para poder certificar** ([decisión 0010](decisiones/0010-cumplir-iso-27001-y-27701.md)). La Ley 25.326 es el mínimo que obliga la ley.
>
> Cada cambio se revisa contra los controles que le aplican y nunca debilita uno que ya se cumple. Lo que falta para cumplir está en [roadmap.md](roadmap.md), y el contexto (qué normas certifican, costos y obligaciones legales) en [informe-normas-iso.md](informe-normas-iso.md).

## Índice

| Documento | De qué trata |
| --- | --- |
| [producto.md](producto.md) | Qué es MotoYa, para quién es y qué se puede hacer en cada sección. |
| [arquitectura.md](arquitectura.md) | Tecnología, navegación, estado de la app y piezas de interfaz. |
| [identidad-visual.md](identidad-visual.md) | Cómo se ve, se mueve y habla MotoYa: ícono, logotipo, colores, letra, piezas, movimiento y tono de los textos. |
| [modelo-de-datos.md](modelo-de-datos.md) | Entidades, campos, diagramas de cómo se relacionan, reglas de negocio y qué datos son privados. |
| [validaciones.md](validaciones.md) | Reglas de los formularios (nombre, DNI, mail, teléfono, contraseña, patente, año, precio) y formatos de presentación. |
| [cuentas-y-login.md](cuentas-y-login.md) | Crear cuenta, ingresar con mail o Google, y cómo configurar Supabase y Google. |
| [mapa-y-ubicacion.md](mapa-y-ubicacion.md) | La pestaña Mapa: paradas, ruta en moto, qué se hace con la ubicación, cómo configurar Stadia Maps y la función de Supabase, y los errores conocidos. |
| [desarrollo.md](desarrollo.md) | Entorno de trabajo: versiones de Node y npm, dependencias, variables, revisión automática (CI), pruebas, configuración, editor y archivos para agentes de IA. |
| [roadmap.md](roadmap.md) | Etapas del proyecto, dónde estamos y qué sigue, y el camino hacia la certificación ISO. Cada punto es una nota en `roadmap/`. |
| [informe-normas-iso.md](informe-normas-iso.md) | Investigación sobre normas ISO de seguridad de la información y la Ley 25.326: qué normas certifican, costos y plazos, obligaciones legales y prioridades para MotoYa. |
| [sgsi/](sgsi/README.md) | El sistema de gestión de seguridad (SGSI): alcance, política de seguridad y los registros de proveedores, datos personales y riesgos. |
| [decisiones/](decisiones/README.md) | Registro de decisiones técnicas (por qué se eligió cada cosa). |
| [registro-de-cambios.md](registro-de-cambios.md) | Qué se agregó o cambió en cada entrega. |

## Cómo mantener esta carpeta

> [!IMPORTANT]
> **Todo lo que se hace en el proyecto se documenta acá, sin excepciones.** No solo el código de la app: también la configuración, las dependencias, la revisión automática (CI), las herramientas, los archivos para agentes de IA (`CLAUDE.md`, `AGENTS.md`, `.claude/`) y la propia documentación. La documentación va en el mismo cambio, no después.
>
> Antes de cada commit, revisar archivo por archivo lo que cambió (`git status` y `git diff`) y confirmar que cada uno aparece en el registro de cambios y en el documento que corresponda.

- **Cada cambio que se entrega** suma una entrada en [registro-de-cambios.md](registro-de-cambios.md), arriba de todo.
- **Los registros del SGSI** ([sgsi/](sgsi/README.md)) se actualizan en el mismo cambio que suma, mueve o comparte un dato personal, o que suma un proveedor.
- **Cada decisión técnica importante** (elegir una librería, cambiar cómo se guardan los datos, una regla de privacidad) se escribe como un documento nuevo en [decisiones/](decisiones/README.md), copiando la plantilla. La fecha y el estado van en las propiedades del principio del archivo (`tipo`, `estado`, `fecha`).
- **Cada punto del roadmap** (una etapa o un pendiente de las normas ISO) es una nota en `roadmap/`, con las propiedades `tipo: roadmap`, `grupo`, `estado` y `orden`. Si un punto cambia de estado, se actualizan su `estado` y su renglón en [roadmap.md](roadmap.md). Un punto nuevo es una nota nueva y se suma a esa lista.
- **Si un cambio vuelve viejo un documento** (una pantalla nueva, un campo nuevo en el modelo, una validación distinta), se actualiza ese documento en el mismo cambio.
- **Cambios de entorno o herramientas** (una dependencia, una versión de Node, la configuración, el CI, el editor, los archivos para agentes de IA) se anotan en [desarrollo.md](desarrollo.md).
- Todo se escribe en español, en Markdown, y con enlaces relativos entre documentos.
- **`npm run docs:check`** revisa enlaces, anclas, sintaxis, propiedades, los índices de decisiones y del roadmap, las specs y los registros del SGSI. También corre en la revisión automática, así que un PR que rompe algo de esto no pasa. Qué revisa exactamente: [desarrollo.md](desarrollo.md#documentación).
- El `README.md` de la raíz queda como presentación corta y guía para probar la app; el detalle vive acá.

## Leerla en Obsidian

La carpeta se lee igual en GitHub y en [Obsidian](https://obsidian.md):

- Abrir **`docs/`** como bóveda (no la raíz del repo, que trae miles de notas de `node_modules`). La configuración de Obsidian (`.obsidian/`) no se sube a GitHub.
- En **Configuración → Archivos y enlaces**: desactivar **Usar `[[Wikilinks]]`**, elegir **Ruta relativa al archivo** como formato de enlaces y activar **Actualizar enlaces internos automáticamente**.
- **CLI de Obsidian** (probada con la versión 1.15.1): en **Configuración → General → Avanzado**, activar **Interfaz de línea de comandos**. Con Obsidian abierto, el comando `obsidian` consulta la bóveda desde la terminal. Así Claude Code puede revisar la documentación tal como la ve Obsidian. Por ejemplo:
  - `obsidian base:query path=decisiones/decisiones.base format=md`: la tabla de una base;
  - `obsidian unresolved verbose`: los enlaces rotos y la nota de la que sale cada uno;
  - `obsidian properties path=decisiones/0001-expo-y-expo-router.md`: las propiedades de una nota.

  Las rutas son relativas a la bóveda. Sin `vault=<nombre>`, el comando usa la última bóveda que se usó en Obsidian. La CLI solo ve esa bóveda: las copias de trabajo de `.claude/worktrees/` no aparecen, porque Obsidian ignora las carpetas que empiezan con punto.
- Usar solo sintaxis que también se vea en GitHub: enlaces `[texto](archivo.md)`, tablas, diagramas `mermaid` y avisos `> [!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]` o `[!CAUTION]`. Nada de `[[wikilinks]]`, `![[notas incrustadas]]`, `==resaltado==` ni `%%comentarios%%`.
- [decisiones/decisiones.base](decisiones/decisiones.base) muestra en Obsidian la tabla de decisiones a partir de sus propiedades, filtrable y agrupada por estado.
- [roadmap/roadmap.base](roadmap/roadmap.base) hace lo mismo con el roadmap. Tiene cuatro vistas:
  - todos los puntos, agrupados por grupo;
  - solo los pendientes, con el estado de su spec;
  - los que tienen la spec lista para implementar;
  - todos, agrupados por estado.
- Los registros del SGSI tienen una tabla cada uno, con una vista *Para revisar* para las notas revisadas hace más de un año (ver [sgsi/README.md](sgsi/README.md)):
  - [proveedores.base](sgsi/proveedores/proveedores.base): todos y los pendientes de transferencia o contrato;
  - [datos-personales.base](sgsi/datos-personales/datos-personales.base): todos, por visibilidad y lo que piden las tiendas;
  - [riesgos.base](sgsi/riesgos/riesgos.base): por nivel, que calcula la tabla, y los abiertos.
- **Plantillas:** en **Configuración → Complementos principales**, activar **Plantillas**, y en sus opciones poner `plantillas` como carpeta de plantillas. Después, con una nota del roadmap abierta, el comando **Plantillas: Insertar plantilla** → *spec-del-roadmap* suma las secciones de la spec y la propiedad `spec: Borrador` (ver [Specs](roadmap.md#specs)).
