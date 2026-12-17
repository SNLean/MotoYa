---
area: Privacidad
clase: Decisión
tipo: decision
estado: Aceptada
fecha: 2026-12-05
---
# 0004 — DNI y patente fuera del perfil público

## Contexto

El registro pide DNI y patente para dar confianza a la comunidad (sobre todo en viajes y envíos), pero son datos sensibles que no deberían quedar a la vista de cualquiera.

## Decisión

Separar el perfil en dos tipos: `MiPerfil` (completo, solo para la propia persona) y `PerfilPublico` (sin DNI ni patente). Todo lo que se muestra a otras personas pasa por `PerfilPublico`, y el perfil propio se convierte con `perfilPublicoDe()`.

## Consecuencias

- Una prueba automática verifica que el perfil público no exponga esos datos.
- Con Supabase, la misma separación tiene que existir en el servidor (por ejemplo, columnas o tablas protegidas con reglas de acceso), no solo en la app.
- Ver [modelo-de-datos.md](../modelo-de-datos.md#privacidad).
