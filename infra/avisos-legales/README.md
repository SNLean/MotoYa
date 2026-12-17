# Avisos legales de MotoYa

Desde la raíz, con Python 3.11 o superior. Sin dependencias. Ejemplo ficticio para revisar el correo **sin conexión**:

```sh
python infra/avisos-legales/avisar.py --version 2 --vigencia 2027-01-15 --resumen "Actualizamos la información sobre las fotos."
```

1. Antes del envío, cotejar la versión con `VERSION_TERMINOS`, la fecha, el resumen aprobado y las dos páginas publicadas. Conservar el comando de simulación y su huella. **El aviso no registra ni sustituye el consentimiento.**
2. Aplicar manualmente la [migración](../../supabase/migrations/20261213000700_avisos_legales.sql) primero en un proyecto de prueba. En una terminal privada configurar `SUPABASE_URL` (`https://<ref>.supabase.co`) y `SUPABASE_SERVICE_ROLE_KEY` (service_role o `sb_secret_…`). Nunca en Expo ni en el repositorio. Agregar `--contar` al comando para consultar cuántas cuentas están disponibles ahora, sin reservar ni revelar direcciones.
3. Solo para el envío real, verificar el proyecto y la cuota disponible de Hostinger (casilla compartida con los códigos de ingreso). Configurar `SMTP_CONTRASENA` de `no-reply@motosargentina.com`. Agregar al comando original `--enviar N --limite 1`, reemplazando N por la misma versión. Esto **envía al primer usuario elegible**, no a una dirección de prueba. SMTP con TLS en `smtp.hostinger.com:465`.
4. Repetir el comando con el mismo contenido para continuar. Lotes de 1 a 20 (10 por defecto), pausa de 3 segundos, máximo compartido de 40 reservas de avisos por hora móvil. El primer envío fija la huella y el corte de altas incluso si no hay destinatarios. Se consideran cuentas Auth no eliminadas, no anónimas, con correo confirmado al reservar. Una reserva por cuenta y versión salvo fallo temporal confirmado. Borrar la cuenta elimina sus registros.

## Seguimiento y recuperación

En SQL Editor con privilegios administrativos:

```sql
select version, estado, intento, count(*), max(inicio)
from privado.avisos_legales group by version, estado, intento order by version, intento;
```

Los totales cuentan intentos. `sin_disponibles` incluye esperas y bloqueos; `limite` requiere esperar. El proceso se detiene al primer error. `aceptado` significa aceptación SMTP, no entrega en bandeja. `temporal` (4xx explícito) habilita otro intento después de una hora, hasta tres en total. `rechazado` (5xx o dirección incompatible) e `incierto` no se reintentan automáticamente.

Si el proceso se corta, una fila `reservado` también bloquea el reenvío. Revisar el ID de consola, la hora y el Message-ID `<ID@motosargentina.com>` en Hostinger con el proceso detenido. Solo si se confirma el resultado, cerrar una reserva pendiente con `select public.finalizar_aviso_legal('UUID_DEL_INTENTO', 'aceptado');` o `temporal` si consta que no se aceptó y la causa fue transitoria. Ante duda, conservar el bloqueo. No crear otra versión para forzar reenvíos.

## Pruebas locales

```sh
python -B -m unittest discover -s infra/avisos-legales -v
```

Para [prueba.sql](prueba.sql), usar exclusivamente PostgreSQL descartable vacío con roles `anon`, `authenticated`, `service_role` y tabla simulada `auth.users(id uuid primary key, email text, created_at timestamptz, email_confirmed_at timestamptz, deleted_at timestamptz, is_anonymous boolean)`. Ejecutar la migración y después la prueba con `plpgsql.check_asserts` activo. La prueba revierte sus datos.
