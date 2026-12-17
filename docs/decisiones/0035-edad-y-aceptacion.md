---
area: Privacidad
clase: Decisión
tipo: decision
estado: Aceptada
fecha: 2026-12-13
---
# 0035 — Edad mínima, consentimiento y avisos por versión

## Contexto

La [decisión 0027](0027-consentimiento-con-version-y-fecha.md) registró la primera aceptación. Los avisos informativos y la aceptación de nuevos términos requieren pruebas distintas.

## Alternativas y decisión

Se exige fecha de nacimiento privada y edad de 18 años cumplidos en lugar de una declaración simple o un nuevo documento. No acredita identidad. La [base](../../supabase/migrations/20261213000500_privacidad.sql) toma la hora, guarda el usuario, versión, IP, modelo y sistema operativo; el dispositivo declara los dos últimos. Las constancias antiguas son históricas, sin inventar los campos ausentes.

En lugar de bloquear ante cada edición, se notifica por [correo](../../infra/avisos-legales/README.md) cada actualización publicada. Solo se eleva la versión mínima cuando corresponda aceptar nuevamente. Los envíos no son aceptaciones. La [app](../../src/components/control-de-privacidad.tsx) pide los datos pendientes.

## Consecuencias

Coordinar publicación, versión vigente, mínima y app compatible. Verificar origen de la IP y justificar necesidad y retención antes de activar. Probar [altas y permisos](../../supabase/pruebas/privacidad.sql). El registro por correo requiere una app compatible con el comprobante previo a Auth.
