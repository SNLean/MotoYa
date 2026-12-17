---
area: Comunidad
clase: Guía
---
# Chats, amistades y notificaciones

[Pantallas](indice.md) · [Datos y permisos](persistencia.md) · [Muro e Historias](../muro.md)

## Qué debería recibir cada cuenta

Con la [baja recuperable](../decisiones/0034-baja-y-recuperacion.md), la [lista de chats](../../src/lib/datos/chats.ts) identifica a los miembros desactivados mediante `miembros_desactivados`, no por ausencia del perfil. Tras actualizar, se muestra «Usuario desactivado», se conserva el historial y se bloquean envíos directos tanto en la interfaz como en la base. Los grupos pueden continuar. La recuperación exige una nueva sesión.

| Acción | Resultado esperado | Dónde revisarlo |
| --- | --- | --- |
| A solicita amistad y B acepta | La solicitud y la relación cambian en ambas sesiones sin volver a abrir la app. | [Carga de comunidad](../../src/hooks/use-carga-de-la-comunidad.ts) y [prueba de Realtime](../../supabase/pruebas/amistades_en_vivo.sql) |
| A envía un mensaje privado o de grupo | Solo lo leen miembros autorizados. El emisor no debe ver una segunda copia cuando llega el evento propio. | [Conversación](../../src/app/%28app%29/chat/%5Bid%5D.tsx) y [sumarMensaje](../../src/lib/datos/chats.ts) |
| A envía una publicación | El mensaje enlaza al original. El acceso se resuelve de nuevo al abrirlo. | [Envío](../../src/app/%28app%29/enviar-publicacion.tsx) y [enlace](../../src/lib/enlace-publicacion.ts) |
| B responde una historia | La respuesta es privada. Al vencer la historia, el interlocutor pierde acceso a la miniatura; el archivo sigue siendo del autor. | [Visor](../../src/components/visor-historias.tsx) y [cliente de medios](../../src/lib/historias.ts) |
| B reacciona, comenta, cita o repostea | A recibe el aviso en la app. No hay autoavisos. Al borrar una cita o repost, el aviso permanece y el contenido puede dejar de estar disponible. | [Campana](../../src/components/notificaciones.tsx), [bandeja](../../src/app/%28app%29/notificaciones.tsx) y [migración de conservación](../../supabase/migrations/20261211001800_conservar_avisos_compartidos.sql) |

## Si falta una actualización

Si aparece al recargar, revisar la suscripción y el estado del cliente. Si tampoco aparece al recargar, comprobar sesión, membresía, bloqueo y vigencia del contenido. Si falla únicamente un adjunto, revisar su permiso y el servicio que lo entrega. Reproducir con [cuentas distintas](../pruebas-beta.md) sin incluir mensajes privados en el reporte.

Los avisos de la app abierta usan [Realtime](https://supabase.com/docs/guides/realtime). La entrega con la app cerrada sigue en la [etapa de push](../roadmap/etapa-4-notificaciones-push.md).
