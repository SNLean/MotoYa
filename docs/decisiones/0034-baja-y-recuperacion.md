---
area: Cuentas
clase: Decisión
tipo: decision
estado: Aceptada
fecha: 2026-12-13
---
# 0034 — Desactivación recuperable y baja irreversible

## Contexto

Una persona puede querer volver sin perder su comunidad. Ocultar una cuenta indefinidamente no satisface una solicitud de supresión. Ver [Apple](https://developer.apple.com/support/offering-account-deletion-in-your-app/) y [Google](https://support.google.com/googleplay/android-developer/answer/13327111?hl=es).

## Alternativas y decisión

En vez de pedir escribir una palabra o exigir una espera para toda baja, se elige una acción, se explican sus consecuencias y se confirma mediante un código por correo de seis cifras, específico para la operación, de un uso y válido diez minutos. Disponible en [Configuración](../../src/components/gestion-de-cuenta.tsx) y [web](../../sitio-fuente/paginas/eliminar-cuenta.html).

- Desactivar revoca las sesiones y oculta el contenido durante 360 días. La recuperación requiere otro código y volver a ingresar. No se reinician vencimientos.
- Eliminar ahora o alcanzar el límite impide recuperar. La limpieza física puede requerir reintentos. No prometer borrado instantáneo de copias.
- Mientras dure la desactivación se conservan conversaciones como «Usuario desactivado» sin envíos directos. Los demás integrantes pueden seguir usando sus grupos.

## Consecuencias

La [función pública](../../supabase/functions/gestion-cuenta/index.ts) limita intentos y no confirma si existe la cuenta al pedir un código. La [base](../../supabase/migrations/20261213000100_gestion_cuenta.sql) controla la transición y la [visibilidad](../../supabase/migrations/20261213000400_visibilidad_cuentas.sql). La [purga](../../supabase/migrations/20261213000200_purga_cuenta.sql) elimina primero los objetos de Storage; el servicio de Historias retira archivos huérfanos. Una URL ya firmada puede funcionar hasta vencer. [Pruebas y pendientes](../roadmap/borrar-la-cuenta.md).
