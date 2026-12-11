---
tipo: roadmap
grupo: Seguridad técnica
estado: En curso
orden: 4
---
# Seguridad por fila (RLS) y Realtime

- Políticas de seguridad por fila (RLS) en cada tabla nueva, con pruebas de que una persona no lee los datos de otra. Hecho para `perfiles_publicos`, `solicitudes_amistad`, `amistades`, `publicaciones`, `me_gusta`, `comentarios`, `articulos`, el bucket `fotos-articulos`, `pedidos`, `chats`, `chat_miembros` y `mensajes` (pruebas en `supabase/pruebas/`); faltan las tablas que vienen ([decisión 0028](../decisiones/0028-datos-de-la-comunidad-en-supabase.md)).
- Permisos para los canales de Realtime de los chats.
- Revisar el Security Advisor de Supabase en cada entrega.

Parte del [camino hacia la certificación ISO](../roadmap.md#camino-hacia-la-certificación-iso).
