---
area: Producto
clase: Plan
---
# Plan de implementación: comunidad, mapa y viajes

Guardados, envío privado de publicaciones, Hogar/Trabajo y avisos viales están implementados en el cliente. Las migraciones de Guardados, lugares y avisos están aplicadas en producción; los enlaces privados usan los chats existentes. La validación de la candidata instalada sigue pendiente. Salidas en grupo, enlace de estado del viaje y contacto de confianza siguen como propuestas.

## 1. Guardados privados y compartir por chat — implementados

- **Guardados:** desde `⋯ → Guardar` se agrega la publicación a la lista personal; la opción cambia a **Quitar de guardados**. La lista está en **Mi perfil → ⚙ Configuración → Guardados** y ordena por fecha de guardado más reciente. La pantalla muestra el detalle asociado. En modo local la lista se conserva en el dispositivo; con Supabase se carga desde el servidor.
- **Privacidad e integridad:** cada cuenta solo puede leer y modificar sus filas. No se duplica el contenido de la publicación. Si desaparece o deja de ser visible por bloqueo, no se muestra en la lista. La migración añade la tabla, políticas de acceso y limpieza por bloqueo/eliminación. Ver [migración de Guardados](../supabase/migrations/20261211001200_guardados.sql).
- **Enlaces privados:** la flecha junto a **Repostear** permite elegir una persona o grupo y enviar por chat un mensaje con enlace, no una copia. El destinatario ve «Ver publicación compartida»; al tocarlo, se abre el detalle y, si hace falta, se carga la publicación. Publicaciones bloqueadas, borradas o no disponibles no deben exponerse.
- **Producción:** la migración de Guardados está aplicada después de la moderación bilateral. Ver la [pantalla Guardados](../src/app/%28app%29/guardados.tsx), [datos de publicaciones](../src/lib/datos/publicaciones.ts) y la [guía del muro](muro.md).
- **Validación pendiente en dos teléfonos con cuentas verificadas:** guardar dos publicaciones, repetir el guardado sin duplicar, quitar una, reabrir tras reiniciar y comprobar que el autor no lee la lista ajena. Probar la retirada por bloqueo en ambos sentidos y por eliminación del original. Compartir por chat directo y por grupo; abrir el enlace con y sin la publicación cargada, después de borrar o bloquear el original y al cambiar de cuenta mientras carga.
- **Señal de utilidad:** entre quienes guardaron algo, proporción que vuelve a abrir un guardado en siete días.

## 2. Salidas en grupo — propuesta

- **Experiencia:** publicar una salida con lugar, hora y cupo; permitir confirmar asistencia y compartir el plan.
- **Dependencias:** definir moderación, cancelación, visibilidad, ubicación y tratamiento de cambios antes de implementar.
- **Pruebas y despliegue:** todavía sin implementación ni migración. Diseñar pruebas de cupo concurrente, cancelación y bloqueo; desplegar solo tras acordar reglas y validar permisos.
- **Señal de utilidad:** porcentaje de salidas con al menos un confirmado distinto del organizador.

## 3. Avisos viales — implementados; piloto pendiente

- **Cliente:** [Mapa](../src/app/%28app%29/%28tabs%29/mapa.tsx) muestra controles, problemas de calle, robos, accidentes y cierres. [Publicar un aviso](../src/components/mapa/reporte-vial.tsx) usa una lectura GPS para ubicar la calle cercana y sube el punto de esa calle; no guarda el recorrido ni mantiene seguimiento en segundo plano.
- **Producción:** [02000](../supabase/migrations/20261211002000_alertas_viales.sql) está aplicada. Se muestran avisos vigentes a cuentas verificadas, con bloqueo bilateral; solo el autor retira el suyo. Robo vence a las 24 horas; los demás a las 6 horas. El límite es un aviso del mismo tipo por autor por minuto. El [hook](../src/hooks/use-alertas-viales.ts) actualiza Mapa con Realtime y recargas de respaldo.
- **Pruebas realizadas:** [SQL en PostgreSQL aislado](../supabase/pruebas/alertas_viales.sql) y proyección sobre calles reales de Buenos Aires y Rosario, según el [registro](pruebas-beta.md#qué-está-desplegado). **Pendiente en dos dispositivos:** publicación, visibilidad, borrado, bloqueo, límite, vencimiento y recuperación de conexión; también permiso de ubicación denegado y ausencia de una calle cercana.
- **Piloto:** queda definir zona, moderación y reporte de abuso. La migración activa no implica que se haya realizado el piloto.

### Hogar y Trabajo — implementados

- Desde [el buscador del mapa](../src/components/mapa/buscador-de-direcciones.tsx) una cuenta puede guardar, elegir, reemplazar o borrar su Hogar y su Trabajo. La [migración 01900](../supabase/migrations/20261211001900_lugares_privados.sql) está aplicada y limita el acceso a su titular con sesión verificada. La carga es asíncrona desde Supabase.
- Está disponible el [guion SQL de privacidad](../supabase/pruebas/lugares_privados.sql). Falta validar en candidatas instaladas que las direcciones reaparezcan al volver a entrar y en otro teléfono con la misma cuenta, y que cambiar de cuenta no muestre las del titular anterior.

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
- [Estado del backend y arquitectura](arquitectura.md#servicios-de-comunidad-y-mapa)
- [Despliegue y registro de pruebas de beta](pruebas-beta.md)
- [Migración de Guardados](../supabase/migrations/20261211001200_guardados.sql)
- [Mapa y ubicación](mapa-y-ubicacion.md)
- [Seguimiento en vivo / MotoYa Maps](motoya-maps.md)
