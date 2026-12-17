---
area: Operación
clase: Lista de salida
---
# MotoYa: lista de salida para el lanzamiento gratuito en Argentina

**Acceso decidido:** desde los 18 años, sin invitación ni pago. La beta es la etapa de ensayo. El lanzamiento público será por [App Store y Google Play](roadmap/etapa-5-tiendas.md), por separado cuando estén habilitadas. Los chats, Guardados e Historias mantienen sus permisos.

**Objetivo técnico:** desde un enlace público, una persona instala MotoYa en su teléfono, entra con su propio correo y vuelve a encontrar sus publicaciones después de cerrar la app. Funciona sin Expo Go, sin túnel y con la PC del desarrollador apagada.

Las casillas son comprobaciones de salida, no un diagnóstico en vivo. Para cerrar cada una, anotar la fecha, el entorno, la versión probada y el resultado. Un PR fusionado no demuestra que una migración esté desplegada.

## 1. Cerrar el alcance y destrabar las cuentas

- [x] **Dueño:** lanzamiento gratuito en Argentina.
- [x] **Alcance decidido:** Comunidad, Historias, Market y Mapa estarán disponibles desde el primer día. Viajes y Parejas estarán ocultos en la beta, sin íconos ni etiquetas «Próximamente».
- [ ] **Equipo:** verificar la compilación del perfil `beta` de [EAS](../eas.json). Con `EXPO_PUBLIC_BETA=true`, [la barra](../src/app/%28app%29/%28tabs%29/_layout.tsx) muestra Inicio, Market, Mapa, Chats y Perfil, con el botón verde centrado. Verificar que Viajes y Parejas no se abran por enlace directo.
- [ ] **Próximo paso:** afinar el [mapa](mapa-y-ubicacion.md) y probar ubicación, búsqueda, cálculo de rutas y comportamiento sin permisos en ambos sistemas.
- [ ] **Equipo:** probar el circuito del [Market](market-y-fotos.md) con dos cuentas: una publica un artículo con foto, la otra lo encuentra y contacta al vendedor.
- [x] **Soporte:** `soporte@motosargentina.com`, alias creado en Hostinger el 13/12/2026. Comparte bandeja con el [contacto de privacidad](landing.md#páginas-legales).
- [ ] Probar recepción desde una cuenta externa y respuesta desde el alias de soporte antes de publicarlo.
- [ ] **Dueño:** confirmar que Apple Developer está activa y que se puede entrar a App Store Connect, al proyecto de Expo/EAS y a Play Console. La espera de Apple no impide probar Android.
- [x] **Historias es requisito de lanzamiento:** fotos y videos, solo para amigos confirmados, con vigencia de 24 horas. La beta no se abre con la fila oculta.

## 2. Preparar un backend que persista sin la PC

Ver [despliegue comprobado y pruebas entre teléfonos](pruebas-beta.md). El registro ya está abierto en producción con confirmación de correo.

- [x] Vincular EAS y configurar las variables públicas en [los entornos](operacion/estado.md). `preview` y `production` usan datos reales; `development` apunta a Frankfurt con las migraciones y las tres funciones desplegadas. Faltan [integraciones](operacion/estado.md#integraciones-pendientes-en-desarrollo).
- [ ] Verificar el destino desde la compilación instalada. No usar el backend real para pruebas de eliminación ni recopilar nuevos datos antes de aprobar la política.
- [ ] Comparar el historial remoto con [las migraciones del repositorio](../supabase/migrations/). Resolver las versiones remotas ausentes localmente, preparar respaldo y probar restauración antes de aplicar cambios. Revisar una simulación; no hacer un envío indiscriminado de migraciones.
- [x] Migraciones de moderación, reportes y Guardados aplicadas en producción.
- [ ] Probar con dos cuentas verificadas: reporte invisible para el denunciado, bloqueo bilateral en muro y mensajes, Guardados solo visibles para su titular. Borrar el original debe retirarlo de la lista.
- [ ] Probar SMTP del dominio desde un correo externo: registro, código válido, vencimiento, reenvío y recuperación. Comprobar remitente y entrega real; un envío aceptado por el servidor no garantiza recepción. Ver [cuentas y login](cuentas-y-login.md).
- [ ] Verificar dominio, HTTPS, renovación de certificado, espacio libre, reinicio de servicios y respaldo en la VPS. Probar el recorrido completo con datos móviles y con la PC apagada.

## 3. Resolver los medios y sus permisos

- [ ] **Fotos nuevas:** implementar el destino acordado, **WebP privado en la VPS**; Supabase guarda referencias y permisos. Hoy el flujo usa JPEG en Supabase Storage. Probar conversión sin coordenadas, lectura autorizada, reintento de subida, borrado y lectura de publicaciones anteriores. Si se quiere abrir la beta antes de ese cambio, acordar expresamente el uso temporal del almacenamiento actual.
- [x] **Formato decidido:** fotos WebP y videos de hasta **60 segundos inclusive**, comprimidos a **720p**, en almacenamiento privado de la VPS.
- [x] **Historias — almacenamiento:** registros y permisos aplicados en Supabase y [servicio privado](../infra/historias/README.md) activo en la VPS.
- [ ] **Historias — compilación:** configurar el entorno `preview` de EAS con `EXPO_PUBLIC_HISTORIAS_URL=https://motosargentina.com` y las dos variables públicas de Supabase. Verificar el [cliente](../src/lib/historias.ts) desde la app instalada.
- [ ] **Video:** comprobar que se acepten 60 s y se rechacen duraciones mayores, sin recortar. Comprimir conservando proporciones, orientación y audio. Probar 720 × 1280 vertical y 1280 × 720 horizontal, con un límite de subida de 150 MiB.
- [ ] **Visualizaciones:** conservar el historial de espectadores en el archivo privado del autor después de las 24 horas. Contar una vez por cuenta al mostrar la foto o reproducir el primer cuadro del video. Verificar que otro usuario no pueda consultar esa lista.
- [ ] **Visor del autor:** mostrar el progreso, «Tu historia», el tiempo transcurrido y el cierre arriba. Al deslizar hacia arriba o tocar **Actividad**, pausar la historia y abrir su panel privado. Mantener la miniatura seleccionada arriba y mostrar **Vista por** debajo, con un corazón junto a quienes reaccionaron. Si nadie la vio, mostrar «Aún no hay visualizaciones». Cambiar de miniatura actualiza la lista; al cerrar el panel se retoma la historia seleccionada. Probar el gesto y el botón con foto y video.
- [ ] **Respuestas privadas:** verificar que el mensaje llegue una sola vez, que la miniatura acompañe la respuesta y que el interlocutor vea «Historia no disponible» al perder acceso. El mensaje no da acceso al archivo privado.
- [ ] **Corazón:** solo el autor puede consultar quién reaccionó. Probar que un segundo amigo no pueda consultar esas identidades. Evitar duplicados por reintentos y comprobar que el bloqueo impide nuevas respuestas y reacciones.
- [ ] **Historias — privacidad:** verificar amistades y bloqueo bilateral antes de servir cada archivo. Probar con autor, amigo y tercero; repetir tras quitar la amistad, bloquear y borrar la historia. Comprobar tanto el listado como el acceso directo al archivo.
- [ ] **Ocultar mis historias a…:** guardar las exclusiones privadas por autor en Supabase. Aplicarlas en servidor al listado, archivos, miniaturas del chat y nuevas interacciones, incluso para historias ya publicadas. Probar con dos amigos: excluir a uno, comprobar que solo el otro conserva acceso, reiniciar y revertir desde la tuerca. Verificar que la amistad y el chat sigan funcionando.
- [ ] **Archivo privado:** a las 24 horas retirar la historia de la fila y revocar el acceso de amigos, incluso por enlace directo. Conservar el original en la VPS para que solo el autor pueda consultarlo con su historial. Distinguir archivar de eliminar: la limpieza de archivos huérfanos no debe borrar contenido archivado. Estimar el espacio necesario para conservar fotos y videos.
- [ ] **Historias — teléfonos:** probar cámara y galería en iOS y Android con fotos y videos, reabrir la app, actualizar desde otro dispositivo y verificar reproducción, avance y eliminación. Ver [guía del muro](muro.md#historias).

**Para después de la beta:** evaluar texto superpuesto, menciones, música y stickers. No condicionan el lanzamiento.

## 4. Instalar una candidata y probar de punta a punta

**13/12/2026:** perfil de publicación `production`. El [control de compilación](../scripts/verificar-beta.mjs) exige `EXPO_PUBLIC_BETA=true` para mantener ocultas las funciones excluidas. Para compilar esta revisión se necesitan las nuevas RPC de cuenta y privacidad en el backend de destino.

- [ ] Ejecutar lint, TypeScript, pruebas, verificación de docs y CI del commit elegido. Registrar commit y número de compilación. Verificar identificadores, permisos y credenciales de firma en la configuración efectiva de EAS.
- [ ] **Android:** probar en emulador y Android físico y completar la [prueba cerrada obligatoria](roadmap/etapa-5-tiendas.md) antes de solicitar acceso a producción.
- [ ] **iOS:** con la membresía activa, generar con EAS una compilación firmada para App Store Connect y distribuirla por TestFlight. El perfil `preview` de [eas.json](../eas.json) es de distribución interna, no de TestFlight. Para testers externos, prever la revisión beta de Apple.
- [ ] En dos teléfonos/cuentas: instalar desde cero, verificar correo, publicar foto, comentar, compartir por privado y guardar. Cerrar y reabrir la app: el autor conserva el post y el otro usuario lo ve según sus permisos. Repetir con red interrumpida y permiso de cámara denegado. Probar también la actualización desde la candidata anterior cuando exista.

## 5. Publicar el acceso y mantener la beta corriendo

- [ ] Antes de invitar personas externas, revisar privacidad, términos, consentimiento, eliminación de cuenta y canal de soporte según el [roadmap legal](roadmap.md). Completar con el dueño los datos del responsable. Verificar que cada permiso solicitado corresponda a una función disponible.
- [ ] Designar quién recibe fallos y reportes de moderación. Activar avisos por caída de servicios, falta de espacio o fallos de correo; probar que lleguen. No registrar códigos de acceso, enlaces privados ni contenido personal en los diagnósticos.
- [ ] Preparar instrucciones cortas: enlace de instalación, qué probar, limitaciones conocidas y dónde informar un problema indicando plataforma y versión.
- [ ] Publicar en la landing los enlaces oficiales de las tiendas habilitadas. Verificar desde una cuenta que nunca fue invitada que puede instalar y registrarse. Si aparece exposición de datos, pérdida de publicaciones o imposibilidad de entrar, pausar las nuevas altas o la función afectada hasta verificar la corrección.
