---
tipo: dato-personal
donde: Solo el teléfono (estado de la app)
proveedores: Ninguno
visibilidad: Solo la persona
finalidad: Vender en el market
conservacion: Hasta cerrar sesión
obligatorio: No
sensible: Puede
base-legal: Por decidir
revisado: 2026-12-06
---
# Artículos del market

Lo que la persona publica para vender: título, precio, categoría, estado, descripción y ubicación (texto libre, como el barrio o la ciudad).

- **Hoy solo están en el teléfono:** en el estado de la app (AsyncStorage; en la web, `localStorage`), sin cifrar y junto con datos de prueba. En Android, ese estado entra en las copias de seguridad automáticas del teléfono.
- **Se borran al cerrar sesión,** porque cerrar sesión vacía el estado de la app.
- **Puede tener datos sensibles:** la descripción es texto libre.
- **Cuando pasen a Supabase** ([etapa 1](../../roadmap/etapa-1-supabase.md)), `donde`, `proveedores`, `visibilidad` (`Comunidad`) y `conservacion` cambian en el mismo cambio. Las fotos llegan con la [etapa 2](../../roadmap/etapa-2-fotos.md).
