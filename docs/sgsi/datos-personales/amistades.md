---
tipo: dato-personal
donde: Solo el teléfono (estado de la app)
proveedores: Ninguno
visibilidad: Solo la persona
finalidad: Conectar a las personas de la comunidad
conservacion: Hasta cerrar sesión
obligatorio: No
sensible: No
base-legal: Por decidir
revisado: 2026-12-06
---
# Amistades y solicitudes

Con quién tiene amistad cada persona y las solicitudes enviadas y recibidas.

- **Hoy solo están en el teléfono:** en el estado de la app (AsyncStorage; en la web, `localStorage`), sin cifrar y junto con datos de prueba.
- **Se borran al cerrar sesión,** porque cerrar sesión vacía el estado de la app.
- **Cuando pasen a Supabase** ([etapa 1](../../roadmap/etapa-1-supabase.md)), `donde`, `proveedores`, `visibilidad` (`Participantes`) y `conservacion` cambian en el mismo cambio.
