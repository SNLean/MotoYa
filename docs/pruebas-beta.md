---
area: Operación
clase: Pruebas
title: Beta de MotoYa — despliegue y pruebas entre teléfonos
tags: beta
---
# Beta de MotoYa: despliegue y pruebas entre teléfonos

## Chats y perfil público

En Frankfurt, con dos cuentas reales y permiso de sus titulares:

1. Probar Chats, Grupos y Amigos; búsqueda y contadores, gesto a derecha para archivar y recuperar, izquierda para cancelar o confirmar el borrado local. Comprobar que un mensaje nuevo reaparece sin el historial oculto. Cambiar de cuenta en el teléfono.
2. Enviar foto de cámara y galería, video y audio; cancelar, denegar permisos, interrumpir grabación y probar 0,5×, 1×, 1,5× y 2×. Abrir fotos con pinza, doble toque y arrastre, también desde la galería después de un minuto. Comprobar límites de tamaño y reproducción cruzada iOS/Android.
3. Editar el avatar propio. Desde nombre y flecha, probar apodo, silencio, buscador, perfil, cantidad de amigos y acciones del Muro. Usar solo cuentas de prueba para reportes, bloqueo y baja. Comprobar que no se emiten enlaces nuevos tras perder acceso y que las fotos y los adjuntos se purgan.

## Promociones gratuitas

### Banco híbrido

En Anunciantes, buscar por nombre o código y combinar categoría, provincia y estado. Abrir la ficha con el ojo, contrastar el alcance acumulado y el CTR con sus publicaciones. Confirmar que los homónimos se mantengan separados. Previsualizar una pieza y probar el lápiz de edición en una publicación aprobada.

En [Mis solicitudes](https://admin.motosargentina.com/solicitar.html), enviar la primera pieza con una cuenta de prueba, comprobar la ficha en revisión y dejar otro borrador abierto. Aprobar en ADMIN y volver a la pestaña: debe cambiar el resumen sin perder el borrador. Cerrar sesión y verificar que desaparezcan la ficha y los recuentos.

En **Pruebas A/B**, usar «Crear segunda variante» con una sola pieza apta. Comprobar que se reutilice la ficha sin publicar nada todavía. Con dos anuncios de prueba vigentes y con enlace, iniciar una comparación y verificar en dos dispositivos de la misma cuenta que no se crucen variantes. Finalizar y comprobar que ambas piezas sigan habilitadas. En otra prueba, pausar una pieza y verificar la interrupción. No contar previsualizaciones como entregas.

En Estadísticas comparar Hoy, Últimos 7 días y Personalizado. Un lector que vuelve dos días cuenta una vez en el período y una vez cada día. Verificar que previsualizar no sume y que al editar queden separadas las versiones. Probar cambio de sesión con el informe abierto. En Optimización verificar falta de muestra, enlaces y medios; contrastar [umbrales de fatiga](decisiones/0048-estadisticas-ads.md) sin cambiar el estado de ninguna campaña.

Crear una ficha de taller desde Anunciantes o Mis solicitudes. Completar **Ficha → Contenido → Archivos → Campaña → Revisión**. Reutilizar la ficha en otra pieza y confirmar que cada solicitud exige aprobación. Editar desde ADMIN y comprobar que la cobertura cambia para toda la ficha. Solo ADMIN accede al tablero global.

Rechazar con motivo, leer el aviso desde la cuenta solicitante, corregir y reenviar sin cambiar el código. Desde una pestaña vieja intentar aprobar la versión anterior: debe exigir actualizar. Aprobar la nueva y verificar el aviso y los resultados propios de 30 días. Comprobar el vencimiento en fecha argentina, una sola notificación y el estado de lectura tras iniciar sesión en otro dispositivo. Verificar que otra cuenta no acceda a datos de la primera.

Con ocho publicaciones normales y un lector distinto, probar Rosario, Santa Fe frente a Rosario, Córdoba, dos provincias en cobertura regional y un lector sin ciudad con cobertura nacional. Comprobar que ocultar una pieza la excluye en otro teléfono al actualizar. No usar la vista previa del autor para medir entregas.

En ADMIN → Banco de publicaciones, tocar «Crear publicación» junto a «Actualizar». Cerrar y volver a abrir con el mismo botón: debe conservar el borrador y el paso elegido.

Con dos anuncios de igual marca, comprobar que los códigos `MTYA-ADS-XXXXXX` sean distintos y se mantengan después de editar. Abrir el ojo, verificar la pieza, cancelar el borrado y comprobar que ambas filas siguen presentes. Confirmar solo con una pieza de prueba y verificar que desaparezca únicamente ese código.

En Banco y Campañas, apagar con el interruptor (rojo), editar una campaña pausada y revisar los medios antes de guardar. Comprobar que conserva la pausa y las estadísticas. Encender (verde) y verificar la vigencia. En originales del Muro, editar solo el nombre comercial.

Antes de publicar desde ADMIN o enviar una solicitud, probar el carrusel, el toque doble, la ampliación, el video, «Ver más», el menú y las acciones. Volver a editar y verificar que se mantengan texto y archivos. La vista previa no sube medios ni genera métricas; solo el último botón confirma la operación.

En Expo Go con Frankfurt, actualizar Inicio desde la cuenta que creó el anuncio. El último propio vigente aparece primero como «Publicidad» y se identifica como vista previa en el menú, incluso sin ocho publicaciones. No suma métricas ni aparece al filtrar por hashtag. Para probar la rotación real usar otro lector.

1. Tras habilitar la [migración](../supabase/migrations/20261215000300_banco_ads.sql) en desarrollo, ejecutar `npm run admin`. Entrar en `/solicitar.html` como usuario común, enviar material propio y verificar el estado pendiente. Otro usuario no debe ver la solicitud.
2. En ADMIN → MOTOYA ADS → Banco de publicaciones, revisar el contenido y aprobar o rechazar. Probar también alta directa y promoción de un original. Revisar programadas y finalizadas en Campañas.
3. En el celular de un lector distinto, alternar piezas de dos marcas, abrir el enlace HTTPS y confirmar métricas agregadas. Probar bloqueo, pausa, vencimiento, baja, video y fotos. Ver [pruebas de servidor](../supabase/pruebas/banco_ads.sql).

Recargar antes de verificar el código: debe seguir pidiéndolo. Después de verificar, recargar y reiniciar el navegador: debe volver a ADMIN si la sesión sigue válida. Cerrar sesión y recargar: debe pedir el ingreso.

En ADMIN, verificar que aparezca el nombre del perfil aunque no tenga publicaciones. En celular, abrir el menú lateral y tocar MOTOYA ADS para volver a Promociones. Al cerrar sesión desde el pie, deben desaparecer el nombre y las promociones.

En Frankfurt, ingresar al [panel web](decisiones/0044-admin-ads.md) con contraseña y código. Elegir una publicación original en «Nueva promoción». Probar con ocho publicaciones normales y un lector distinto. Actualizar Inicio y comprobar que el aviso rotulado aparece una vez al llegar al octavo contenido, que el enlace abre el perfil y que se actualizan los contadores. Repetir con dos marcas, dos teléfonos del mismo lector, una cuenta bloqueada y una promoción pausada. Sin permiso, el panel debe rechazar el ingreso. Ver [pruebas SQL](../supabase/pruebas/promociones.sql).

## Rutas compartidas · 15/12/2026

Probar en iOS y Android, estando detenido: pinza, desplazamiento del fondo, arrastre de la línea y de una guía blanca, extremos fijos, deshacer y publicar. Verificar que el mapa conserve el zoom y no aparezcan paradas. En otra cuenta abrir desde Muro y Tus rutas. Cancelar, probar salida original y sumarse con GPS desde fuera del recorrido. Comparar cada desvío posterior a la unión con el original. Probar GPS denegado, sin señal y error de acceso. Confirmar que el acceso privado no aparece en el post.

En Inicio, escribir un texto y tocar **Ruta**. Comparar «¿Adónde vas?» con Mapa: Hogar, Trabajo y Seleccionar en el mapa. Buscar destino, marcar el origen con pulsación larga y arrastrar el trazado. Revisar que la vista aérea incluya los desvíos, editar y quitar la ruta sin perder el texto. Probar ambas exclusiones: una foto oculta Ruta, una ruta oculta Fotos y Cámara. Publicar y comprobar la vista previa en el Muro, perfil y Tus rutas. Confirmar que se puede citar con texto y que al iniciar se conserva el trazado.

En Frankfurt, comprobar que debajo de «¿Adónde vas?» no aparecen los botones de planificación y grabación. Elegir un destino público y compartir el recorrido desde su detalle. Abrir desde el perfil y enviar por chat. Desde la segunda cuenta, guardar e iniciar desde Tus rutas; comprobar que se sigue la misma línea.

## Entorno de pruebas

**Corte: 13 de diciembre de 2026.** La app se prueba por Expo Go. La [distribución instalable](beta.md) sigue pendiente. El QR depende de la PC; los servicios de producción funcionan por separado.

**Prueba móvil en Frankfurt:** PC y teléfonos en la misma red. Metro por LAN en `exp://192.168.0.80:8081`, retorno exacto `exp://192.168.0.80:8081/--/auth-callback` autorizado solo en desarrollo. Retirar al terminar la prueba o cambiar la IP. Paquetes iOS y Android verificados en la PC; falta abrir en ambos equipos. Hay una cuenta confirmada sin perfil. Probar primero ingreso y completar perfil, luego recuperación entre dispositivos. Usar un correo distinto para probar un alta nueva.

## Qué está desplegado

| Servicio | Evidencia registrada | Pendiente |
| --- | --- | --- |
| [Supabase](modelo-de-datos.md) | Registro abierto con confirmación de correo; migraciones de comunidad, Historias, notificaciones, amistades, lugares y avisos aplicadas hasta [02000](../supabase/migrations/20261211002000_alertas_viales.sql). | Dos versiones recuperadas; [nueve pendientes de reconciliar](operacion/estado.md#orden-de-integración-del-1312). Comprobar restauración. |
| [Historias](../infra/historias/README.md) | `motoya-historias` en la VPS de Brasil, detrás de `/historias`. Se verificaron conexión a Supabase, rechazo sin autorización y cuatro pruebas HTTP con FFmpeg en Linux. | Verificar archivo, eliminación, capacidad y respaldo de los medios además de la base. |
| [Photon](../infra/photon/README.md) | `motoya-photon`, índice argentino y [proxy HTTPS](../infra/landing/nginx.conf) en `/direcciones`. Consultas reales en Buenos Aires, Rosario y Córdoba. | Probar direcciones ambiguas y conectividad móvil en ambos sistemas. |
| [Avisos viales](decisiones/0032-avisos-viales.md) | Realtime y purga cada 15 minutos activos. [Pruebas SQL aisladas](../supabase/pruebas/alertas_viales.sql) y proyección sobre calles reales de Buenos Aires y Rosario. | Validar posición, agrupación y retiro entre teléfonos. |

## Preparar la prueba

Para probar altas, privacidad y bajas, usar **solo desarrollo**. En una terminal nueva de PowerShell, descargar las variables públicas de EAS y evitar que Expo complete valores desde el `.env` de producción:

```powershell
npx eas-cli@latest env:pull --environment development --path .env.desarrollo.local --non-interactive
$env:EXPO_NO_DOTENV = '1'
node --env-file=.env.desarrollo.local node_modules/expo/bin/cli start --go --tunnel --clear
```

Comprobar `https://dymrcirmlvkwwowwixls.supabase.co` y `EXPO_PUBLIC_HISTORIAS_URL=https://admin.motosargentina.com`. En Inicio → Tu historia, publicar foto y video, comprobar desde una amistad confirmada y una cuenta excluida, borrar y verificar el retiro. Revisar [integraciones pendientes](operacion/estado.md#integraciones-pendientes-en-desarrollo) antes de probar el ingreso. En la web local, `npm run sitio` sirve `/eliminar-cuenta/` contra desarrollo.

### Prueba con servicios reales, solo después de actualizar producción

1. Revisar las [variables locales](desarrollo.md#variables-de-entorno). Usar cuentas propias verificadas y distintas en iPhone y Android. Los datos locales de demostración no se transfieren a Supabase.
2. En PowerShell, desde la raíz, iniciar la beta con los valores locales de Supabase:

   ```powershell
   Remove-Item Env:EXPO_NO_DOTENV -ErrorAction SilentlyContinue
   $env:EXPO_PUBLIC_BETA = 'true'
   $env:EXPO_PUBLIC_HISTORIAS_URL = 'https://motosargentina.com'
   node --env-file=.env scripts/verificar-beta.mjs
   if ($LASTEXITCODE -eq 0) { npm run telefono -- --clear }
   ```

   Este ejemplo usa `.env`; si configuraste `.env.local`, indicá ese archivo al ejecutar Node. El [control](../scripts/verificar-beta.mjs) comprueba el formato y la presencia de variables, no la identidad del proyecto ni la conexión. Escanear el QR actual en ambos teléfonos.
3. Confirmar Inicio, Market, Mapa, Chats y Perfil. Los datos son reales: reservar los casos de avisos ficticios, vencimiento forzado y concurrencia para un entorno aislado.

## Recorrido pendiente de validación

| Acción | Resultado esperado |
| --- | --- |
| A envía solicitud; B acepta. B reacciona, comenta, cita y repostea. | Ambas cuentas se actualizan sin recargar. A ve la campana y la bandeja, B no recibe autoavisos. Al borrar la cita o el repost, el aviso permanece e indica que la publicación ya no está disponible. |
| A sube una foto y un video; B mira, deja un corazón y responde. | A ve actividad al deslizar hacia arriba; la respuesta llega por chat. Un tercero no amigo no puede acceder. Al vencer, solo A conserva acceso en el archivo y B pierde la miniatura. Repetir con exclusión y bloqueo. |
| A guarda una publicación y comparte otra por chat. B publica un artículo. | Guardados solo aparece para A. El enlace respeta los permisos y A puede contactar a B desde Market. |
| Buscar con y sin localidad, invertir la ruta, guardar y borrar Hogar o Trabajo. | Recalcula el trayecto. El lugar se sincroniza al entrar con la misma cuenta en otro teléfono y no aparece para la otra cuenta. |
| Girar el mapa, tocar la brújula y abrir **!** y el detalle de un aviso. | Vuelve el norte arriba. El [panel](../src/components/mapa/reporte-vial.tsx) sube con el velocímetro en [300 ms](../src/constants/movimiento.ts), sin salto ni duplicación. Repetir con «Reducir movimiento»: entrada inmediata. Sin permiso no aparece la velocidad. |
| Publicar un aviso y retirarlo desde la cuenta autora. | B ve el ícono sobre la calle, autor y antigüedad, sin opción de retirarlo. Desaparece para ambos. Si no se verifica una calle dentro de 150 m, no se publica. |

Registrar fecha, sistema, versión o commit, entorno, resultado y fallos. Repetir con una compilación firmada, datos móviles y la PC apagada antes de marcar la [lista de salida](beta.md).
