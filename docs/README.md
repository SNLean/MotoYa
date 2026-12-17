---
area: Proyecto
clase: Índice
---
# Documentación de MotoYa

**Beta en preparación.** Las pruebas con Expo Go usan servicios reales. El acceso público por tiendas todavía está pendiente. [Qué está desplegado](operacion/estado.md) · [Qué falta para publicar](beta.md) · [Últimos cambios](registro-de-cambios.md)

## Por dónde empezar

| Necesito… | Abrí | Después consultá |
| --- | --- | --- |
| Entender el alcance | [Producto](producto.md) | [Plan de funciones](plan-funciones-comunidad.md) · [Roadmap](roadmap.md) |
| Localizar una pantalla o un error | [Mapa del código](codigo/indice.md) | [Arquitectura](arquitectura.md) · [Guía de desarrollo](desarrollo.md) |
| Saber quién accede a un dato | [Contratos y pruebas por función](codigo/persistencia.md) | [Modelo de datos](modelo-de-datos.md) · [Privacidad](roadmap/politica-de-privacidad-y-consentimiento.md) |
| Revisar un cambio técnico | [Decisiones](decisiones/README.md) | [Historial diario](registro-de-cambios.md#historial-por-fecha) |
| Probar una entrega | [Pruebas entre teléfonos](pruebas-beta.md) | [Estado por entorno](operacion/estado.md) · [Lista de salida](beta.md) |

En Obsidian abrí [Catálogo](catalogo.base) para ver **Guías por área**, **Decisiones y pendientes**, **Archivo diario** o **Últimas ediciones**. Las dos bases especializadas siguen en [Decisiones](decisiones/decisiones.base) y [Roadmap](roadmap/roadmap.base).

## Regla principal: normas ISO

> [!IMPORTANT]
> **Toda la app tiene que cumplir las normas ISO/IEC 27001 y 27701 para poder certificar** ([decisión 0010](decisiones/0010-cumplir-iso-27001-y-27701.md)). La Ley 25.326 es el mínimo que obliga la ley.
>
> Cada cambio se revisa contra los controles que le aplican y nunca debilita uno que ya se cumple. Lo que falta para cumplir está en [roadmap.md](roadmap.md), y el contexto (qué normas certifican, costos y obligaciones legales) en [informe-normas-iso.md](informe-normas-iso.md).

## Índice

Para preparar la beta: [estado de los servicios y pruebas entre teléfonos](pruebas-beta.md) · [lista de salida de la beta pública y gratuita](beta.md).

| Documento | De qué trata |
| --- | --- |
| [producto.md](producto.md) | Qué es MotoYa, para quién es y qué se puede hacer en cada sección. |
| [Plan de funciones de comunidad, mapa y viajes](plan-funciones-comunidad.md) | Orden, dependencias, implementación y criterios de aceptación de cinco funciones propuestas. |
| [muro.md](muro.md) | Publicaciones con fotos, hashtags, gestos, moderación y pruebas desde el teléfono. |
| [Chats, amistades y notificaciones](codigo/comunicaciones.md) | Quién recibe cada evento y cómo investigar una actualización que falta. |
| [arquitectura.md](arquitectura.md) | Tecnología, navegación (incluidos Guardados y Configuración), estado de la app y piezas de interfaz. |
| [identidad-visual.md](identidad-visual.md) | Cómo se ve, se mueve y habla MotoYa: ícono, logotipo, colores, letra, piezas, movimiento y tono de los textos. |
| [modelo-de-datos.md](modelo-de-datos.md) | Entidades, campos, diagramas de cómo se relacionan, reglas de negocio y qué datos son privados. |
| [validaciones.md](validaciones.md) | Reglas de los formularios (nombre, DNI, mail, teléfono, contraseña, patente, año, precio) y formatos de presentación. |
| [cuentas-y-login.md](cuentas-y-login.md) | Crear cuenta, ingresar con mail o Google, y cómo configurar Supabase y Google. |
| [mapa-y-ubicacion.md](mapa-y-ubicacion.md) | Brújula, GPS, velocímetro, búsqueda, Hogar y Trabajo, rutas y avisos viales. |
| [motoya-maps.md](motoya-maps.md) | Buscador Photon, rutas con Stadia o Valhalla, operación, mediciones, licencias y próximas etapas. |
| [market-y-fotos.md](market-y-fotos.md) | Las fotos de los artículos del Market: galería o cámara, el orden y la portada, qué se hace con cada foto y qué falta. |
| [plan-paginas-por-tema.md](plan-paginas-por-tema.md) | Plan para sumar a la landing una página por tema (comprar y vender, grupos, ruta en moto, envíos), para que aparezca en más búsquedas. |
| [landing.md](landing.md) | La landing promocional de `sitio/`: qué muestra, sus archivos, las insignias oficiales de las tiendas y cómo verla. |
| [desarrollo.md](desarrollo.md) | Entorno de trabajo: versiones de Node y npm, dependencias, variables, cómo probar en el teléfono, revisión automática (CI), pruebas, configuración, editor y archivos para agentes de IA. |
| [roadmap.md](roadmap.md) | Etapas del proyecto, dónde estamos y qué sigue, y el camino hacia la certificación ISO. Cada punto es una nota en `roadmap/`. |
| [informe-normas-iso.md](informe-normas-iso.md) | Investigación sobre normas ISO de seguridad de la información y la Ley 25.326: qué normas certifican, costos y plazos, obligaciones legales y prioridades para MotoYa. |
| [decisiones/](decisiones/README.md) | Registro de decisiones técnicas (por qué se eligió cada cosa). |
| [registro-de-cambios.md](registro-de-cambios.md) | Qué se agregó o cambió en cada entrega. |

## Cómo mantener esta carpeta

Cada nota lleva `area` (tema) y `clase` (función de la nota). Reservá `tipo` para `decision` y `roadmap`. Al crear una guía, enlazala desde esta portada o desde su índice de área. [Decisión 0033](decisiones/0033-estructura-del-vault.md).

Cuando cierres un día del registro, mové sus entradas a `historial/AAAA-MM-DD.md`, con `area: Historial`, `clase: Bitácora`, `fecha` y `entradas`. Actualizá la tabla del registro, las rutas relativas y las referencias a títulos movidos. Los antecedentes se conservan; el estado actual se corrige en la guía y en [Operación](operacion/estado.md).

> [!IMPORTANT]
> **Todo lo que se hace en el proyecto se documenta acá, sin excepciones.** No solo el código de la app: también la configuración, las dependencias, la revisión automática (CI), las herramientas, los archivos para agentes de IA (`CLAUDE.md`, `AGENTS.md`, `.claude/`) y la propia documentación. La documentación va en el mismo cambio, no después.
>
> Antes de cada commit, revisar archivo por archivo lo que cambió (`git status` y `git diff`) y confirmar que cada uno aparece en el registro de cambios y en el documento que corresponda.

- **Cada cambio que se entrega** suma una entrada en [registro-de-cambios.md](registro-de-cambios.md), arriba de todo.
- **Cada decisión técnica importante** (elegir una librería, cambiar cómo se guardan los datos, una regla de privacidad) se escribe como un documento nuevo en [decisiones/](decisiones/README.md), copiando la plantilla. La fecha y el estado van en las propiedades del principio del archivo (`tipo`, `estado`, `fecha`).
- **Cada punto del roadmap** (una etapa o un pendiente de las normas ISO) es una nota en `roadmap/`, con las propiedades `tipo: roadmap`, `grupo`, `estado` y `orden`. Si un punto cambia de estado, se actualizan su `estado` y su renglón en [roadmap.md](roadmap.md). Un punto nuevo es una nota nueva y se suma a esa lista.
- **Si un cambio vuelve viejo un documento** (una pantalla nueva, un campo nuevo en el modelo, una validación distinta), se actualiza ese documento en el mismo cambio.
- **Cambios de entorno o herramientas** (una dependencia, una versión de Node, la configuración, el CI, el editor, los archivos para agentes de IA) se anotan en [desarrollo.md](desarrollo.md).
- Todo se escribe en español, en Markdown, y con enlaces relativos entre documentos.
- **`npm run docs:check`** revisa enlaces, anclas, sintaxis, propiedades y los índices de decisiones y del roadmap. También corre en la revisión automática, así que un PR que rompe algo de esto no pasa. Qué revisa exactamente: [desarrollo.md](desarrollo.md#documentación).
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
- [roadmap/roadmap.base](roadmap/roadmap.base) hace lo mismo con el roadmap. Tiene tres vistas: todos los puntos agrupados por grupo, solo los pendientes y todos agrupados por estado.
