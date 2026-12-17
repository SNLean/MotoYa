---
area: Comunidad
clase: Decisión
tipo: decision
estado: Aceptada
fecha: 2026-12-15
---
# 0047 — Difusión gratuita de emprendimientos motociclistas

## Contexto

El [banco híbrido](0046-banco-ads.md) identificaba marcas por nombre y solo daba prioridad a la ciudad. Un taller local podía llegar fuera de su zona y cambiar de nombre podía alterar el cupo.

## Decisión

La [ficha privada](../../supabase/migrations/20261215000600_emprendimientos.sql) tiene UUID, propietario, rubro, contactos, sede y cobertura. Se crea con la primera pieza y se reutiliza. Cada solicitud necesita revisión, aunque la ficha esté activa. ADMIN puede cargar directamente y editar la ficha compartida; cada pieza conserva su ID, logo, vigencia y métricas. Borrar la última elimina la ficha. El banco anterior se migró sin fusionar homónimos.

La cobertura local admite varias localidades de una provincia según el [catálogo Georef/INDEC](https://infra.datos.gob.ar/georef/localidades.json). Provincial usa la provincia de sede; regional, dos o más provincias; nacional admite lectores sin ubicación. [Perfil](../../src/components/ciudad-de-perfil.tsx) conserva la ciudad pública opcional y permite agregar la provincia en el mismo campo. No se consulta el GPS. Si no se puede determinar la provincia, no se habilita cobertura restringida. CABA se reconoce también por su nombre completo.

La [selección](../../supabase/migrations/20261215000700_distribucion_ads.sql) compara una candidata por ficha, comparte límites por nombre entre banco y originales y conserva el ID en la reserva al editar. Prioriza cercanía, menor frecuencia, cambio de rubro, alternancia de fuentes y menos impresiones. Desempata por sorteo. Máximo dos reservas diarias por lector y ficha o marca, sin repetir consecutivamente. Cada ocho publicaciones normales hay una oportunidad, no una obligación de mostrar publicidad. Los originales independientes conservan la preferencia por ciudad y no tienen ficha territorial.

## Alternativas y consecuencias

Se descartaron pujas, ranking por clics y perfiles de intereses. La rotación es explicable y no premia el volumen de piezas; no garantiza igual cantidad de impresiones. El [ocultamiento](../../src/hooks/use-promociones.ts) se guarda por cuenta y pieza hasta borrar la promoción o la cuenta. No afecta el original social. El catálogo requiere actualización periódica. Las reservas no vistas siguen consumiendo cupo.

Ver [pruebas del registro](../../supabase/pruebas/emprendimientos.sql), [distribución](../../supabase/pruebas/distribucion_ads.sql) y [prueba en teléfono](../pruebas-beta.md).
