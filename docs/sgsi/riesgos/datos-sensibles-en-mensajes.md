---
tipo: riesgo
probabilidad: 2
impacto: 3
tratamiento: Reducir
controles: "5.12, 5.34, 8.3"
estado: Pendiente
revisado: 2026-12-06
---
# Los mensajes traen datos sensibles que escribe la gente

- **Qué puede pasar:** la app no pide datos sensibles, pero en un chat alguien puede contar, por ejemplo, cómo quedó de salud después de un accidente. Si esos mensajes se filtran, el daño a la persona es grave.
- **A qué afecta:** a los [mensajes](../datos-personales/mensajes.md), y también a las [publicaciones](../datos-personales/publicaciones.md) y la [bio](../datos-personales/bio.md), que son texto libre.
- **Cómo se trata:** cuando los chats pasen a Supabase ([etapa 1](../../roadmap/etapa-1-supabase.md)), solo los ven quienes participan, con RLS y Realtime autorizado ([Seguridad por fila y Realtime](../../roadmap/seguridad-por-fila-rls.md)). La política de privacidad avisa que no se compartan datos sensibles.
- **Riesgo que queda:** con los chats restringidos a quienes participan: probabilidad 1, nivel 3.
