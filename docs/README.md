# Documentación de MotoYa

Esta carpeta es el registro de toda la documentación del proyecto: qué hace la app, cómo está armada, qué decisiones se tomaron y qué cambió en cada etapa.

## Índice

| Documento | De qué trata |
| --- | --- |
| [producto.md](producto.md) | Qué es MotoYa, para quién es y qué se puede hacer en cada sección. |
| [arquitectura.md](arquitectura.md) | Tecnología, navegación, estado de la app y piezas de interfaz. |
| [modelo-de-datos.md](modelo-de-datos.md) | Entidades, campos, reglas de negocio y qué datos son privados. |
| [validaciones.md](validaciones.md) | Reglas de los formularios (nombre, DNI, mail, teléfono, contraseña, patente, año, precio) y formatos de presentación. |
| [cuentas-y-login.md](cuentas-y-login.md) | Crear cuenta, ingresar con mail o Google, y cómo configurar Supabase y Google. |
| [roadmap.md](roadmap.md) | Etapas del proyecto: dónde estamos y qué sigue. |
| [decisiones/](decisiones/README.md) | Registro de decisiones técnicas (por qué se eligió cada cosa). |
| [registro-de-cambios.md](registro-de-cambios.md) | Qué se agregó o cambió en cada entrega. |

## Cómo mantener esta carpeta

- **Cada cambio que se entrega** suma una entrada en [registro-de-cambios.md](registro-de-cambios.md), arriba de todo.
- **Cada decisión técnica importante** (elegir una librería, cambiar cómo se guardan los datos, una regla de privacidad) se escribe como un documento nuevo en [decisiones/](decisiones/README.md), copiando la plantilla.
- **Si un cambio vuelve viejo un documento** (una pantalla nueva, un campo nuevo en el modelo, una validación distinta), se actualiza ese documento en el mismo cambio.
- Todo se escribe en español, en Markdown, y con enlaces relativos entre documentos.
- El `README.md` de la raíz queda como presentación corta y guía para probar la app; el detalle vive acá.
