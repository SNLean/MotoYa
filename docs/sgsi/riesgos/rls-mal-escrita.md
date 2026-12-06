---
tipo: riesgo
probabilidad: 2
impacto: 3
tratamiento: Reducir
controles: "8.3, 8.26, 8.29"
estado: Pendiente
revisado: 2026-12-06
---
# Una regla de RLS mal escrita deja leer datos de otra persona

- **Qué puede pasar:** la app habla directo con la base de Supabase, así que lo único que separa los datos de cada persona son las reglas de seguridad por fila (RLS). Una tabla sin reglas, o con una regla de más, deja que una persona con sesión lea o cambie datos de otra.
- **A qué afecta:** a todos los datos que guarda Supabase, empezando por el [DNI](../datos-personales/dni.md), el [teléfono](../datos-personales/telefono.md) y la [patente](../datos-personales/patente.md), y más adelante a los mensajes y los pedidos.
- **Cómo se trata:** cada tabla nueva tiene RLS desde el primer día, con pruebas del tipo "A no puede leer lo de B", y los canales de Realtime también se autorizan ([Seguridad por fila y Realtime](../../roadmap/seguridad-por-fila-rls.md)). Hoy `perfiles` ya tiene RLS y solo deja leer y editar la fila propia.
- **Riesgo que queda:** bajo cuando las pruebas de la base corran con cada cambio: probabilidad 1, nivel 3.
