---
area: Mapa
clase: Decisión
tipo: decision
estado: Aceptada
fecha: 2026-12-12
---
# 0032 — Avisos viales temporales en el mapa

A diferencia de los [lugares privados](0031-hogar-y-trabajo.md), el [aviso vial](../mapa-y-ubicacion.md) comparte un punto sobre la calle más cercana y el nombre de la cuenta. Al iniciar el aviso, el dispositivo usa el GPS y las [calles del mapa](../../src/lib/calle-del-aviso.ts) para [proyectar el punto](../../src/lib/calle-cercana.ts). Si no hay calle a 150 m o no se puede verificar, no se publica. Solo se envía a Supabase el punto ajustado al confirmar. No hay seguimiento de la persona que lo emitió.

Supabase determina la hora y el vencimiento. Robo dura 24 horas y las otras cuatro categorías, 6 horas. Solo se consultan avisos vigentes desde cuentas verificadas sin bloqueo bilateral. El autor puede retirarlos antes. La actualización del mapa usa [Supabase Realtime](https://supabase.com/docs/guides/realtime/postgres-changes).
