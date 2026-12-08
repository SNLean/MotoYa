---
tipo: dato-personal
donde: Supabase (tabla perfiles) y el teléfono
proveedores: "Supabase, AWS"
visibilidad: Solo la persona
finalidad: Mostrar la moto y poder aceptar pedidos
conservacion: Mientras exista la cuenta
obligatorio: No
sensible: No
base-legal: Por decidir
revisado: 2026-12-06
---
# Moto

Marca, modelo y año de la moto, si la persona tiene una. La [patente](patente.md) va aparte, porque es privada.

- **Dónde está:**
  - en Supabase, en `perfiles.moto_marca`, `moto_modelo` y `moto_anio`;
  - en el teléfono, dentro del perfil propio, en el almacenamiento seguro del sistema (en la web, en `sessionStorage`);
  - mientras se confirma el mail, también en los [datos del registro](datos-del-registro.md).
- **Para qué:** se muestra en el perfil, y solo quien tiene moto puede aceptar un pedido de viaje o de envío.
- **Quién la ve hoy:** solo la persona. Cuando haya perfiles públicos ([etapa 1](../../roadmap/etapa-1-supabase.md)), la marca, el modelo y el año los va a ver toda persona con sesión: `visibilidad` pasa a `Comunidad`.
