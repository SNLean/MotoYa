# Roadmap

Cada punto del roadmap es una nota en la carpeta `roadmap/`. Al principio de la nota van sus propiedades: `grupo`, `estado` (`Hecho`, `En curso` o `Pendiente`) y `orden`. Acá está la lista para leer en GitHub. En Obsidian, [roadmap/roadmap.base](roadmap/roadmap.base) muestra los mismos puntos como tabla, agrupados por grupo o por estado, o solo los pendientes.

Cuando un punto cambia de estado, hay que actualizar el `estado` de su nota y su renglón en esta página, y anotarlo en [registro-de-cambios.md](registro-de-cambios.md). Un punto nuevo es una nota nueva en `roadmap/` con las mismas propiedades, y se suma a esta lista.

## Specs

Antes de pedir el código de un punto, se escribe su spec en la misma nota: qué hace, qué casos cubre, qué datos toca y qué controles ISO le aplican. Cuando está lista, alcanza con pedirle a Claude "implementá `roadmap/<nota>.md`".

- **La propiedad `spec` dice en qué está:**
  - `Borrador`: falta revisarla o le quedan preguntas abiertas;
  - `Lista`: está revisada y no le quedan preguntas, así que se puede implementar;
  - sin la propiedad: el punto todavía no tiene spec.
- **Siempre las mismas secciones:** *Qué hace*, *Casos*, *Fuera de alcance*, *Datos que toca*, *Controles ISO y ley*, *Cómo se prueba* y *Preguntas abiertas*. La plantilla está en [plantillas/spec-del-roadmap.md](plantillas/spec-del-roadmap.md). En Obsidian se inserta con el complemento Plantillas (ver [Leerla en Obsidian](README.md#leerla-en-obsidian)).
- **Una spec pasa a `Lista`** cuando se respondieron sus preguntas abiertas. Lo decide quien lleva el proyecto, no Claude. Las respuestas pasan a las otras secciones, y en *Preguntas abiertas* no queda ningún ítem: `npm run docs:check` frena una spec `Lista` con preguntas, una spec a la que le falta una sección y un valor de `spec` desconocido.
- **Al terminar el punto,** la spec queda como registro de lo que se pidió. Si algo cambió en el camino, se corrige en el mismo cambio.
- **Qué puntos tienen spec:** los pendientes que terminan en cambios en la app, por ahora en borrador, y *Armar el SGSI*, con la spec lista. Los trámites y los otros documentos del SGSI pueden sumarla cuando haga falta.
- **En Obsidian,** la vista *Para implementar* de [roadmap/roadmap.base](roadmap/roadmap.base) muestra los puntos con la spec `Lista` que todavía no están hechos.

## Etapas

| Etapa | Estado |
| --- | --- |
| [0. Base + pantallas](roadmap/etapa-0-base-y-pantallas.md) | ✅ Hecho |
| [1. Supabase](roadmap/etapa-1-supabase.md) | 🚧 En curso |
| [2. Fotos](roadmap/etapa-2-fotos.md) | Pendiente |
| [3. Mapa y ubicación](roadmap/etapa-3-mapa-y-ubicacion.md) | 🚧 En curso |
| [4. Notificaciones push](roadmap/etapa-4-notificaciones-push.md) | 🚧 En curso |
| [5. Tiendas](roadmap/etapa-5-tiendas.md) | Pendiente |

## Camino hacia la certificación ISO

Es la regla principal del proyecto: toda la app tiene que cumplir ISO/IEC 27001 y 27701 para poder certificar ([decisión 0010](decisiones/0010-cumplir-iso-27001-y-27701.md)). No es una etapa más: atraviesa todas. La lista sale de la tabla de prioridades del [informe](informe-normas-iso.md). Cada punto se marca cuando se termina. Lo que un cambio no pueda cumplir se suma como una nota nueva con `estado: Pendiente`.

**Ley y tiendas** (antes de cargar datos reales o publicar: Ley 25.326 y tiendas)

- [ ] [Región de Supabase y transferencia internacional](roadmap/region-de-supabase.md)
- [ ] [Política de privacidad y consentimiento](roadmap/politica-de-privacidad-y-consentimiento.md)
- [ ] [Inscribir la base de datos](roadmap/inscribir-la-base-de-datos.md)
- [ ] [Pedidos de acceso, rectificación y supresión](roadmap/pedidos-de-acceso-rectificacion-y-supresion.md)
- [ ] [DPA de Supabase](roadmap/dpa-de-supabase.md)
- [ ] [Borrar la cuenta y formularios de las tiendas](roadmap/borrar-la-cuenta.md)
- [ ] [Condiciones del buscador de direcciones](roadmap/condiciones-del-buscador.md)
- [ ] [Créditos del mapa plegados antes de lo que pide OpenStreetMap](roadmap/creditos-del-mapa.md)
- [ ] [Avisos de licencias en la app](roadmap/avisos-de-licencias.md)
- [ ] [Landing publicada](roadmap/landing-publicada.md)

**Seguridad técnica** (controles del Anexo A)

- [x] [Datos privados fuera del perfil público](roadmap/datos-privados-fuera-del-perfil-publico.md)
- [x] [Perfil y sesión protegidos en el teléfono](roadmap/perfil-y-sesion-protegidos.md)
- [x] [Dependencias sin vulnerabilidades conocidas](roadmap/dependencias-sin-vulnerabilidades.md)
- [ ] [Seguridad por fila (RLS) y Realtime](roadmap/seguridad-por-fila-rls.md)
- [ ] [Claves de Supabase y verificación en dos pasos](roadmap/claves-y-mfa.md)
- [ ] [Plan Pro, entornos separados y backups](roadmap/plan-pro-entornos-y-backups.md)
- [ ] [Procedimiento de incidentes](roadmap/procedimiento-de-incidentes.md)
- [x] [PKCE con S256 en el teléfono](roadmap/pkce-s256.md)
- [ ] [Dominio y correo protegidos](roadmap/dominio-y-correo-protegidos.md)
- [ ] [Proveedores del mapa](roadmap/proveedores-del-mapa.md)
- [ ] [Servidor de rutas de prueba compartido](roadmap/servidor-de-rutas-de-prueba.md)

**SGSI y certificación** (sistema de gestión)

- [ ] [Armar el SGSI](roadmap/armar-el-sgsi.md)
- [ ] [SGSI en marcha y auditoría interna](roadmap/sgsi-en-marcha-y-auditoria-interna.md)
- [ ] [Certificar 27001 y 27701](roadmap/certificar-27001-y-27701.md)
