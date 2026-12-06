---
tipo: dato-personal
donde: Supabase (tabla perfiles) y el teléfono
proveedores: "Supabase, AWS"
visibilidad: Solo la persona
finalidad: Por definir, hoy solo se muestra en Mi perfil
conservacion: Mientras exista la cuenta
obligatorio: Sí
sensible: No
base-legal: Por decidir
revisado: 2026-12-06
---
# Teléfono

Diez dígitos: código de área y número, sin `+54`, `9`, `0` ni `15`.

- **Dónde está:**
  - en Supabase, en `perfiles.telefono`;
  - en el teléfono, dentro del perfil propio, en el almacenamiento seguro del sistema (en la web, en `sessionStorage`);
  - mientras se confirma el mail, también en los [datos del registro](datos-del-registro.md).
- **Quién lo ve:** solo la persona, en *Mi perfil*. Nunca pasa a `PerfilPublico`.

## Pregunta para la persona responsable

¿Para qué se pide el teléfono? La app lo pide como obligatorio, pero hoy no lo usa para nada más que mostrarlo en *Mi perfil*. La ley pide no juntar datos que no hacen falta para la finalidad (art. 4): o se define para qué sirve, o deja de pedirse.
