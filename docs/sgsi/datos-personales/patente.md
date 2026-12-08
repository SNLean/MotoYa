---
tipo: dato-personal
donde: Supabase (tabla perfiles) y el teléfono
proveedores: "Supabase, AWS"
visibilidad: Solo la persona
finalidad: Por definir, hoy solo se muestra en Mi perfil
conservacion: Mientras exista la cuenta
obligatorio: No
sensible: No
base-legal: Por decidir
revisado: 2026-12-06
---
# Patente

La patente de la moto, en formato Mercosur (`A123BCD`) o anterior (`123ABC`), sin espacios. No es un dato sensible, pero asociada a una persona es un dato personal.

- **Dónde está:**
  - en Supabase, en `perfiles.moto_patente`;
  - en el teléfono, dentro del perfil propio, en el almacenamiento seguro del sistema (en la web, en `sessionStorage`);
  - mientras se confirma el mail, también en los [datos del registro](datos-del-registro.md).
- **Quién la ve:** solo la persona, en *Mi perfil*. Nunca pasa a `PerfilPublico`, ni cuando la moto sea pública.
- **En fotos:** las fotos de motos de la [etapa 2](../../roadmap/etapa-2-fotos.md) pueden mostrarla.

## Pregunta para la persona responsable

¿Para qué se pide la patente? Hoy no se usa para nada más que mostrarla en *Mi perfil*. La ley pide no juntar datos que no hacen falta para la finalidad (art. 4): o se define para qué sirve (por ejemplo, para dar confianza en los pedidos), o deja de pedirse.
