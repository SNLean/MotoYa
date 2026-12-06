---
tipo: dato-personal
donde: Solo el teléfono (estado de la app)
proveedores: Ninguno
visibilidad: Solo la persona
finalidad: Pedir y aceptar viajes y envíos
conservacion: Hasta cerrar sesión
obligatorio: No
sensible: Puede
base-legal: Por decidir
revisado: 2026-12-06
---
# Pedidos

Los pedidos de viaje o de envío: quién pide, el origen y el destino (texto), el detalle, el precio ofrecido, el estado y quién lo acepta.

- **Hoy solo están en el teléfono:** en el estado de la app (AsyncStorage; en la web, `localStorage`), sin cifrar y junto con datos de prueba. En Android, ese estado entra en las copias de seguridad automáticas del teléfono.
- **Se borran al cerrar sesión,** porque cerrar sesión vacía el estado de la app.
- **El origen y el destino** dicen dónde está o va a estar una persona. Con la [etapa 3](../../roadmap/etapa-3-mapa-y-ubicacion.md) pasan a ser direcciones del mapa.
- **Puede tener datos sensibles:** el detalle es texto libre.
- **Cuando pasen a Supabase** ([etapa 1](../../roadmap/etapa-1-supabase.md)), `donde`, `proveedores`, `visibilidad` y `conservacion` cambian en el mismo cambio.
