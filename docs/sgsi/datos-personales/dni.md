---
tipo: dato-personal
donde: Supabase (tabla perfiles) y el teléfono
proveedores: "Supabase, AWS"
visibilidad: Solo la persona
finalidad: Que cada persona tenga una sola cuenta
conservacion: Mientras exista la cuenta
obligatorio: Sí
sensible: No
base-legal: Por decidir
revisado: 2026-12-06
---
# DNI

Número de documento, solo dígitos (7 u 8). No es un dato sensible para la ley, porque la lista del art. 2 es cerrada, pero sí es un dato personal.

- **Dónde está:**
  - en Supabase, en `perfiles.dni`, que no se repite entre cuentas;
  - en el teléfono, dentro del perfil propio, en el almacenamiento seguro del sistema (en la web, en `sessionStorage`);
  - mientras se confirma el mail, también en los [datos del registro](datos-del-registro.md).
- **Quién lo ve:** solo la persona, en *Mi perfil*. Nunca pasa a `PerfilPublico` ([modelo de datos](../../modelo-de-datos.md#privacidad)).
- **Riesgo:** [una filtración de la base expone los DNI](../riesgos/filtracion-de-dni.md).
