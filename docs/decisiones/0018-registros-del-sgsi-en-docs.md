---
tipo: decision
estado: Aceptada
fecha: 2026-12-06
---
# 0018 — Registros del SGSI como notas con tablas de Obsidian, dentro de `docs/`

## Contexto

Para certificar ISO/IEC 27001 y 27701 ([decisión 0010](0010-cumplir-iso-27001-y-27701.md)), MotoYa necesita un sistema de gestión (SGSI) documentado: alcance, política, un registro de proveedores, un inventario de datos personales, un análisis de riesgos y, después, la Declaración de Aplicabilidad. Esos registros cambian con la app: cada dato nuevo, cada proveedor nuevo y cada riesgo que se trata.

Las opciones eran una planilla o una herramienta de cumplimiento aparte, o notas dentro de `docs/`. El repositorio es público, y los riesgos muestran lo que falta arreglar. La spec de [Armar el SGSI](../roadmap/armar-el-sgsi.md) planteó las preguntas, y la persona que lleva el proyecto eligió las respuestas.

## Decisión

- **Los registros son notas en `docs/sgsi/`, una por fila,** con sus valores en las propiedades y una tabla de Obsidian Bases (`.base`) por registro, igual que las decisiones y el roadmap. Así viven junto al código, cambian en el mismo PR que lo que describen y el historial de git sirve de control de versiones (cláusula 7.5).
- **`npm run docs:check` revisa los registros** (regla `sgsi`): tipos y carpetas, propiedades obligatorias, valores de las listas, fechas, niveles, controles que existen en el Anexo A, proveedores registrados y el índice `sgsi/README.md`.
- **Las propiedades con varios valores son texto en un renglón,** separado por comas, porque el chequeo solo acepta `clave: valor`. El detalle va en el cuerpo de la nota.
- **Todo es público, como el resto del repositorio.** Los proveedores y los datos personales dicen lo mismo que la política de privacidad. Los riesgos se escriben al nivel del [informe ISO](../informe-normas-iso.md), que ya es público, sin detalles que sirvan para atacar algo que todavía no se arregló (control 5.12).
- **Los documentos nombran roles, no personas.** Una sola persona es la dirección y la responsable de seguridad. Quién es y la constancia de cada aprobación quedan fuera del repositorio.
- **No hay un inventario de activos aparte:** las cuentas de cada proveedor van en su nota, y la política cubre las computadoras del equipo.

## Consecuencias

- Cada cambio que suma, mueve o comparte un dato personal, o que suma un proveedor, actualiza el registro en el mismo PR. `CLAUDE.md` lo pide.
- Las tablas se ven en Obsidian; en GitHub, cada nota muestra sus propiedades arriba de todo y `sgsi/README.md` las enlaza.
- El nivel de cada riesgo lo calcula `riesgos.base`, así que en GitHub se lee la probabilidad y el impacto, no el nivel.
- Si alguna vez hace falta escribir un riesgo con detalle, va en un lugar privado y la nota pública lo resume.
- Un tipo de registro nuevo (como los controles de la Declaración de Aplicabilidad) se suma a `REGISTROS_SGSI` en `scripts/verificar-docs.ts`, con sus pruebas.
