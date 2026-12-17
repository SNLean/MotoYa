---
area: Comunidad
clase: Decisión
tipo: decision
estado: Aceptada
fecha: 2026-12-11
---
# 0030 — Bloqueo bilateral y reportes privados en el muro

Ocultar una tarjeta en el teléfono no impide que la otra cuenta lea el muro o envíe mensajes por la API. Por eso la base aplica el bloqueo en ambos sentidos, incluso para un chat directo preexistente. La app actualiza su lista local para reflejar la misma regla. Bloquear no elimina las publicaciones ni disuelve los grupos compartidos.

Solo el autor con sesión verificada puede eliminar su publicación. Para contenido ajeno, reportar y bloquear son acciones independientes: reportar deja un registro privado para moderación, sin borrar la publicación ni bloquear a su autor.

Ver [acciones, migraciones y estado del despliegue](../muro.md), [modelo de datos](../modelo-de-datos.md) y [políticas por fila de PostgreSQL en Supabase](https://supabase.com/docs/guides/database/postgres/row-level-security).
