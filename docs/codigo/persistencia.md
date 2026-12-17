---
area: Ingeniería
clase: Referencia
---
# De la app a los datos

[Código](indice.md) · [Modelo y diagramas](../modelo-de-datos.md) · [Despliegues](../operacion/estado.md)

El [cliente](../../src/lib/supabase.ts) determina si hay conexión configurada. Con Supabase, el store conserva una copia de lo que la sesión puede ver. Sin configuración, la demostración guarda datos locales que no se transfieren. Ver [decisión 0028](../decisiones/0028-datos-de-la-comunidad-en-supabase.md).

## Trazabilidad

| Dato | Quién lo usa | Regla o contrato | Prueba |
| --- | --- | --- | --- |
| Cuenta | [Sesión](../../src/lib/sesion.ts) · [código](../../src/lib/codigo-de-ingreso.ts) | [Perfil privado](../../supabase/schemas/perfiles.sql) · [correo](../../supabase/functions/mandar-codigo/index.ts) | [Código de ingreso](../../supabase/pruebas/codigo_de_ingreso.sql) |
| Perfil visible | [Perfiles públicos](../../src/lib/datos/perfiles-publicos.ts) | [Proyección pública](../../supabase/schemas/perfiles_publicos.sql) | [Aislamiento](../../supabase/pruebas/perfiles_publicos.sql) |
| Amistades | [Solicitudes](../../src/lib/datos/amistades.ts) | [Relaciones](../../supabase/schemas/amistades.sql) · [Realtime](../../supabase/schemas/amistades_en_vivo.sql) | [En vivo](../../supabase/pruebas/amistades_en_vivo.sql) |
| Muro | [Publicaciones](../../src/lib/datos/publicaciones.ts) | [Publicaciones](../../supabase/schemas/publicaciones.sql) · [fotos](../../supabase/schemas/fotos_del_muro.sql) · [Guardados](../../supabase/schemas/guardados.sql) | [Publicaciones](../../supabase/pruebas/publicaciones.sql) |
| Moderación | [Bloqueos y reportes](../../src/lib/datos/publicaciones.ts) | [Bloqueos](../../supabase/schemas/moderacion_del_muro.sql) · [reportes](../../supabase/schemas/reportes_publicaciones.sql) | [Dos cuentas](../beta.md) |
| Historias | [Cliente](../../src/lib/historias.ts) · [medios en VPS](../../infra/historias/medios.mjs) | [Visibilidad y archivo](../../supabase/schemas/historias.sql) | [SQL](../../supabase/pruebas/historias.sql) · [HTTP](../../infra/historias/pruebas.mjs) |
| Mensajes | [Chats](../../src/lib/datos/chats.ts) | [Miembros y mensajes](../../supabase/schemas/chats.sql) | [SQL](../../supabase/pruebas/chats.sql) · [cliente](../../src/lib/datos/__tests__/chats.test.ts) |
| Campana | [Actividad](../../src/components/notificaciones.tsx) | [Avisos del muro](../../supabase/schemas/notificaciones_muro.sql) | [Destinatarios](../../supabase/pruebas/notificaciones_muro.sql) |
| Market | [Artículos](../../src/lib/datos/market.ts) · [limpieza](../../src/hooks/use-limpieza-de-vendidos.ts) | [Market y Storage](../../supabase/schemas/market.sql) | [SQL](../../supabase/pruebas/market.sql) · [vendidos](../../src/lib/__tests__/vendidos.test.ts) |
| Hogar y Trabajo | [Lugares](../../src/lib/datos/lugares-privados.ts) | [Solo titular](../../supabase/schemas/lugares_privados.sql) | [SQL](../../supabase/pruebas/lugares_privados.sql) |
| Avisos de tránsito | [Suscripción](../../src/hooks/use-alertas-viales.ts) · [calle](../../src/lib/calle-del-aviso.ts) | [Vigencia y purga](../../supabase/schemas/alertas_viales.sql) | [SQL](../../supabase/pruebas/alertas_viales.sql) |
| Rutas | [Cliente](../../src/lib/ruta.ts) · [función](../../supabase/functions/calcular-ruta/ruta.ts) | [Cupo por hora](../../supabase/schemas/limite_de_rutas.sql) | [Cupo](../../supabase/pruebas/limite_de_rutas.sql) · [maniobras](../../src/lib/__tests__/indicaciones.test.ts) |
| Pedidos fuera de beta | [Pedidos](../../src/lib/datos/pedidos.ts) · [precio](../../src/lib/precio-sugerido.ts) | [Reglas de pedidos](../../supabase/schemas/pedidos.sql) | [SQL](../../supabase/pruebas/pedidos.sql) |

## Cómo leer un cambio de datos

1. Consultá la regla en [schemas](../../supabase/schemas/) y su evolución en [migrations](../../supabase/migrations/). Un archivo local no demuestra que la versión esté aplicada.
2. Para permisos, contrastá la operación del cliente con la política [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security) y probá como titular, tercero y cuenta bloqueada cuando corresponda. Las pruebas SQL se ejecutan en un entorno aislado.
3. Para datos en vivo, comprobá también la carga inicial, las suscripciones y la limpieza al cerrar sesión. Para medios, verificá el acceso al archivo además del registro en la base.
