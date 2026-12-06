---
tipo: dato-personal
donde: Solo el teléfono (estado de la app)
proveedores: Ninguno
visibilidad: Solo la persona
finalidad: Los chats entre personas y en grupos
conservacion: Hasta cerrar sesión
obligatorio: No
sensible: Puede
base-legal: Por decidir
revisado: 2026-12-06
---
# Mensajes

Los mensajes de los chats directos y de grupo, con quién los escribió y cuándo.

- **Hoy solo están en el teléfono:** en el estado de la app (AsyncStorage; en la web, `localStorage`), sin cifrar y junto con datos de prueba. En Android, ese estado entra en las copias de seguridad automáticas del teléfono.
- **Se borran al cerrar sesión,** porque cerrar sesión vacía el estado de la app.
- **Pueden tener datos sensibles:** por ejemplo, de salud después de un accidente ([riesgo](../riesgos/datos-sensibles-en-mensajes.md)).
- **Cuando pasen a Supabase** ([etapa 1](../../roadmap/etapa-1-supabase.md)), `donde`, `proveedores`, `visibilidad` (`Participantes`) y `conservacion` cambian en el mismo cambio.
