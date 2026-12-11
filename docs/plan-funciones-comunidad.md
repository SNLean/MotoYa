# Plan de implementación: comunidad, mapa y viajes

Este documento distingue lo que ya está implementado en el cliente de lo que falta desplegar o construir. La etapa 1 (Guardados y enlaces privados a publicaciones) está implementada en la app; su habilitación completa en producción depende de aplicar y verificar la migración. Las etapas 2–5 son propuestas, no funciones disponibles.

## 1. Guardados privados y compartir por chat — implementado, despliegue pendiente

- **Guardados:** desde `⋯ → Guardar` se agrega la publicación a la lista personal; la opción cambia a **Quitar de guardados**. La lista está en **Mi perfil → ⚙ Configuración → Guardados** y ordena por fecha de guardado más reciente. La pantalla muestra el detalle asociado. En modo local la lista se conserva en el dispositivo; con Supabase se carga desde el servidor.
- **Privacidad e integridad:** cada cuenta solo puede leer y modificar sus filas. No se duplica el contenido de la publicación. Si desaparece o deja de ser visible por bloqueo, no se muestra en la lista. La migración añade la tabla, políticas de acceso y limpieza por bloqueo/eliminación. Ver [migración de Guardados](../supabase/migrations/20261211001200_guardados.sql).
- **Enlaces privados:** la flecha junto a **Repostear** permite elegir una persona o grupo y enviar por chat un mensaje con enlace, no una copia. El destinatario ve «Ver publicación compartida»; al tocarlo, se abre el detalle y, si hace falta, se carga la publicación. Publicaciones bloqueadas, borradas o no disponibles no deben exponerse.
- **Navegación:** la pestaña central **Parejas** se presenta como próximamente y no es interactiva. El acceso anterior a **Mapa** deja de estar en la barra de pestañas; esto no implica que el plan de mapa o viajes esté terminado.
- **Pruebas pendientes:** ejecutar `npx expo lint`, `npx tsc --noEmit` y las pruebas del store. En Supabase, con dos cuentas verificadas: guardar dos publicaciones, repetir el guardado sin duplicar, quitar una, reabrir tras reiniciar, confirmar que el autor no lee la lista ajena, probar bloqueo iniciado por cualquiera de las dos cuentas y borrar el original. Probar compartir por chat directo y grupo, recepción del enlace, apertura con publicación previamente cargada y carga faltante, además de publicación borrada/bloqueada. Comprobar que cambiar de cuenta durante la carga no mezcla datos.
- **Despliegue:** aplicar la migración solo después de confirmar que la política de moderación bilateral ya está activa. Sin la tabla, la app conectada oculta la opción Guardar. Antes de habilitar en producción, verificar políticas RLS y los casos anteriores. Ver [guía del Muro](muro.md).
- **Señal de utilidad:** entre quienes guardaron algo, proporción que vuelve a abrir un guardado en siete días.

## 2. Salidas en grupo — propuesta

- **Experiencia:** publicar una salida con lugar, hora y cupo; permitir confirmar asistencia y compartir el plan.
- **Dependencias:** definir moderación, cancelación, visibilidad, ubicación y tratamiento de cambios antes de implementar.
- **Pruebas y despliegue:** todavía sin implementación ni migración. Diseñar pruebas de cupo concurrente, cancelación y bloqueo; desplegar solo tras acordar reglas y validar permisos.
- **Señal de utilidad:** porcentaje de salidas con al menos un confirmado distinto del organizador.

## 3. Avisos viales — piloto en una zona, propuesta

- Definir alcance geográfico, categorías, expiración, moderación y reporte de abuso antes de construir.
- No publicar ubicación precisa ni mantener seguimiento en segundo plano.
- Probar avisos vencidos, duplicados, reportes y límites de consulta; lanzar primero en una zona con operación de moderación definida.

## 4. Compartir estado del viaje — enlace sin GPS, propuesta

- **Armado:** agregar fecha de cambio de estado si falta. Emitir un enlace con token aleatorio, guardar su huella y asociarlo a pedido, emisor y vencimiento. Un acceso público de solo lectura valida el token en cada consulta y devuelve únicamente los campos permitidos. No abrir la tabla de pedidos al público.
- Avisar que cualquiera con el enlace puede verlo; permitir revocar. Evitar caché pública, indexación y tokens en registros. Definir cuánto dura el enlace y cuándo caduca tras el cierre.
- **Aceptación:** probar en navegador sin sesión, desde iPhone y Android. El enlace refleja cambios sin instalar la app; otro usuario no puede emitirlo para un pedido ajeno. Revocado o vencido, deja de dar datos incluso al refrescar una página ya abierta. Medir aperturas exitosas, sin guardar identidad del destinatario. El [seguimiento en vivo](motoya-maps.md) continúa como proyecto aparte.
- **Despliegue:** piloto solo con política de acceso revisada, revocación/expiración probadas y textos de privacidad aprobados.

## 5. Contacto de confianza — propuesta sobre la etapa 4

- Primera versión con un nombre y número ingresados a mano, privados en el dispositivo y separados por cuenta.
- Reutilizar el enlace de la etapa 4 y abrir un borrador de SMS dirigido a ese número: la persona revisa y envía. Si no hay SMS disponible, ofrecer copiar el enlace. No subir la agenda ni montar un servicio de mensajería.
- **Aceptación:** cancelar el borrador no envía nada; cambiar de cuenta no revela el contacto anterior. Quitar el contacto impide reutilizarlo, sin confundirlo con revocar un enlace anterior. Comparar tiempo y cantidad de toques frente a elegir el destinatario manualmente; no interpretar «abrir borrador» como «mensaje entregado».

## Cómo entregar cada etapa

1. Acordar experiencia, privacidad, permisos y aceptación antes del desarrollo.
2. Implementar cliente y servidor/migración juntos cuando corresponda; no presentar la implementación local como despliegue en producción.
3. Ejecutar lint, typecheck, pruebas unitarias y recorridos de aceptación en dos cuentas/dispositivos según aplique.
4. Revisar políticas de acceso y aplicar migraciones de forma controlada; validar en un entorno de prueba antes de producción.
5. Desplegar solo cuando las verificaciones estén completas y observar la señal de utilidad acordada.

## Referencias

- [Producto](producto.md)
- [Muro](muro.md)
- [Migración de Guardados](../supabase/migrations/20261211001200_guardados.sql)
- [Mapa y ubicación](mapa-y-ubicacion.md)
- [Seguimiento en vivo / MotoYa Maps](motoya-maps.md)
