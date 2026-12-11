---
tipo: roadmap
grupo: Etapas
estado: En curso
orden: 1
---
# Etapa 1 — Supabase

- ✅ Cuentas reales: registro, ingreso con mail y contraseña o con Google, recuperar la contraseña por mail, perfil en la base ([cuentas-y-login.md](../cuentas-y-login.md)).
- ✅ Perfiles públicos en la base (`perfiles_publicos`, sin datos privados), aplicado en el proyecto de prueba; falta «MotoYa Producción».
- ✅ Amistades y solicitudes de amistad en la base, aplicado en el proyecto de prueba; falta «MotoYa Producción».
- ✅ Publicaciones, «me gusta», comentarios y reposts en la base, aplicado en el proyecto de prueba; falta «MotoYa Producción».
- ✅ Market con las fotos en Storage, aplicado en el proyecto de prueba; falta «MotoYa Producción».
- ✅ Pedidos con sus reglas en la base, aplicado en el proyecto de prueba; falta «MotoYa Producción». El origen y el destino son el texto que escribe quien pide; guardar puntos elegidos en el mapa está pendiente.
- ✅ Chats directos y de grupo en la base, con los mensajes en vivo por Realtime, aplicado en el proyecto de prueba; falta «MotoYa Producción». Con Supabase, la semilla ya no se usa (queda para el modo de prueba).
- Falta: aplicar las migraciones de la [decisión 0028](../decisiones/0028-datos-de-la-comunidad-en-supabase.md) en «MotoYa Producción» y el mail propio con el código al ingresar (armado, [decisión 0029](../decisiones/0029-codigo-por-mail-con-la-base-como-guardia.md); aplicado en prueba; falta probarlo con la app). El límite de rutas por persona ya está (30 por hora, [proveedores del mapa](proveedores-del-mapa.md)).

Parte de las [etapas del roadmap](../roadmap.md#etapas).
