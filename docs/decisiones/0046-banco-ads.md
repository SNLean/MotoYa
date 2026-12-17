---
area: Comunidad
clase: Decisión
tipo: decision
estado: Aceptada
fecha: 2026-12-15
---
# 0046 — Banco híbrido de MotoYa Ads

## Contexto

El titular puede promocionar [originales del Muro](0043-promociones.md), cargar un anuncio por cuenta de una marca sin perfil o recibir solicitudes de emprendimientos con cuenta. La decisión editorial y los resultados internos pertenecen al administrador.

## Decisión

El [formulario compartido](../../infra/admin/banco.js) se usa en [ADMIN](../../infra/admin/index.html) y [Mis solicitudes](../../infra/admin/solicitar.html). Cada acceso tiene su propia sesión. [PostgreSQL](../../supabase/migrations/20261215000300_banco_ads.sql) determina solicitante y estado inicial por sesión verificada y rol: los usuarios comunes solo ven lo propio sin métricas y sus solicitudes empiezan pendientes. La presentación del formulario no concede permisos. La marca identifica al anunciante por nombre, sin distinguir mayúsculas.

El banco vive fuera de las publicaciones sociales. Guarda texto, ciudad, provincia, enlace HTTPS, vigencia, logo, hasta diez fotos y un video MP4. El bucket privado `ads` restringe la lectura por persona, rol y visibilidad. Las rutas tienen prefijo de cuenta y se incluyen en la purga de bajas. [Storage](https://supabase.com/docs/guides/storage/security/access-control) valida permisos al emitir las firmas; las ya emitidas duran 30 minutos. El [Muro](../../src/hooks/use-promociones.ts) solo solicita las del anuncio elegido. La [pieza independiente](../../src/components/anuncio-del-banco.tsx) identifica la marca, permite ver los medios y abrir el destino externo sin inventar un autor social.

## Alternativas y consecuencias

Un segundo carrusel sumaría publicidad; crear perfiles ficticios mezclaría anuncios y contenido social. Se mantiene un único espacio cada ocho publicaciones normales. Para las dos fuentes se comparte el límite de dos reservas por marca y lector por día argentino. Se evita la última marca, se prioriza la ciudad y, en igualdad de cercanía, alternar fuentes. Una cuenta no recibe sus propias piezas. Las campañas programadas o finalizadas no participan fuera de fecha aunque se hayan aprobado. El servidor comprueba la vigencia también al confirmar métricas. Una pausa se refleja en el siguiente refresco; no hay revocación instantánea de copias abiertas.

Quitar una pieza no borra automáticamente sus archivos de Storage. Antes del lanzamiento definir retención y limpieza de archivos huérfanos, verificar límites efectivos del proyecto para video y probar altas, moderación y baja con archivos reales.
