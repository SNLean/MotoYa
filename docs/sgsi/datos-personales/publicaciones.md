---
tipo: dato-personal
donde: Solo el teléfono (estado de la app)
proveedores: Ninguno
visibilidad: Solo la persona
finalidad: El inicio de la comunidad
conservacion: Hasta cerrar sesión
obligatorio: No
sensible: Puede
base-legal: Por decidir
revisado: 2026-12-06
---
# Publicaciones, comentarios y "me gusta"

Lo que la persona publica en *Inicio*, sus comentarios, sus reposts y a qué le puso "me gusta".

- **Hoy solo están en el teléfono:** en el estado de la app (AsyncStorage; en la web, `localStorage`), sin cifrar y junto con datos de prueba. En Android, ese estado entra en las copias de seguridad automáticas del teléfono.
- **Se borran al cerrar sesión,** porque cerrar sesión vacía el estado de la app.
- **Puede tener datos sensibles:** es texto libre.
- **Cuando pasen a Supabase** ([etapa 1](../../roadmap/etapa-1-supabase.md)), `donde`, `proveedores`, `visibilidad` (`Comunidad`) y `conservacion` cambian en el mismo cambio.
