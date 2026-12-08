---
tipo: dato-personal
donde: Supabase (tabla perfiles) y el teléfono
proveedores: "Supabase, AWS"
visibilidad: Solo la persona
finalidad: Mostrar quién es cada persona en la comunidad
conservacion: Mientras exista la cuenta
obligatorio: Sí
sensible: No
base-legal: Por decidir
revisado: 2026-12-06
---
# Nombre completo

Nombre y apellido, como la persona los escribe al crear la cuenta (de 3 a 80 caracteres).

- **Dónde está:**
  - en Supabase, en `perfiles.nombre_completo`;
  - en el teléfono, dentro del perfil propio, en el almacenamiento seguro del sistema (en la web, en `sessionStorage`);
  - mientras se confirma el mail, también en los [datos del registro](datos-del-registro.md).
- **Quién lo ve hoy:** solo la persona. El resto de la comunidad todavía es de prueba y vive en el teléfono.
- **Cuando haya perfiles públicos** ([etapa 1](../../roadmap/etapa-1-supabase.md)), lo va a ver toda persona con sesión, a través de `PerfilPublico`: `visibilidad` pasa a `Comunidad`.
- **Con Google,** la app lo toma de los [datos de Google](datos-de-google.md) para no pedirlo de nuevo.
