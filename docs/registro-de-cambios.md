---
area: Historial
clase: Índice
---
# Registro de cambios

## 2026-12-19 — Identidad de la comunidad motera

- La web usa «motera» y «moteros» en portada, guías, términos, metadatos e imagen para compartir. Se renovaron las referencias a los íconos y se agregó `favicon.ico`. Pasaron las 15 pruebas del sitio, lint y tipos.
- El ícono azul de ADMIN de desarrollo se publicó y se verificó por HTTPS contra el SVG de la landing.

## 2026-12-19 — Landing promocional publicada

- **Publicado en [motosargentina.com](https://motosargentina.com/):** [portada y guías](landing.md) con la identidad azul, fotografías locales, cinco vistas ilustrativas, preguntas y metadatos actualizados. Lanzamiento anunciado sin enlaces de descarga anticipados.
- [PR #72](https://github.com/SNLean/MotoYa/pull/72) fusionado en `0e75377` con [CI verde](https://github.com/SNLean/MotoYa/actions/runs/50518546018). Los 45 archivos servidos por HTTPS coincidieron con Git, incluida la respuesta 404. Redirección de `www` y portada verificadas.
- Verificación: 15 pruebas del generador, lint y tipos. En Chrome se comprobó el menú móvil, el cambio de foto y de función, y el ancho de ocho páginas a 320, 390, 768, 820, 1024 y 1440 px sin desborde horizontal.

Cada entrega suma una entrada arriba de todo: fecha, qué cambió y, si corresponde, qué documentos o decisiones se actualizaron.

## 2026-12-17 — Integración de la beta

- **[Rama de integración](https://github.com/SNLean/MotoYa/tree/beta/integracion-lanzamiento)** sobre `main` con Marketplace (#69). Pasaron lint, tipos, 450 pruebas Jest, 42 de infraestructura y panel, y la revisión de 117 notas. Pendientes CI y [validación móvil](pruebas-beta.md) antes de fusionar. Sin despliegue de producción.

## 2026-12-17 — Historias en desarrollo

- **Desplegado en VPS y configurado en EAS `development`:** [servicio de Historias](../infra/historias/README.md) separado para Frankfurt con [proxy HTTPS](../infra/historias/nginx-desarrollo.conf). Verificados conexión a la tabla, cuatro pruebas HTTP con FFmpeg, [SQL con reversión](../supabase/pruebas/historias.sql), acceso anónimo rechazado (401) en carga, lectura y miniatura, y panel disponible. Pendiente [prueba con cuentas reales](pruebas-beta.md).

## 2026-12-16 - Chats, Marketplace y MotoYa Ads

- **[Estaciones de servicio](mapa-y-ubicacion.md), local:** umbral ajustado de zoom 15 a 13 con datos de Energía hasta que OpenFreeMap muestra surtidores en 14. [Prueba del umbral](../src/lib/__tests__/estilo-del-mapa.test.ts). Pendiente revisión visual en celular.

- **[Buscador](../src/components/mapa/buscador-de-direcciones.tsx), local:** «Seleccionar en el mapa» queda junto a Hogar y Trabajo, antes de los avisos. Reutiliza el selector de puntos para origen, destino y paradas. Pendiente revisión en celular.

- **[Ajustes e inicio de ruta](decisiones/0052-acceso-al-trazado.md), local:** [zoom y arrastre](../src/components/mapa/captura-ruta.tsx) con guías de borrador sin crear paradas. Cálculo por calles solo al soltar, extremos fijos y deshacer. Salida original o acceso desde GPS sin recalcular el resto. Arrastre simulado en navegador y 39 pruebas relacionadas aprobadas. Pendientes gestos y GPS en teléfonos.

- **[Ruta](muro.md), local:** el editor abre directamente el [buscador](../src/components/mapa/buscador-de-direcciones.tsx) de destino y después el origen. Comparte [mapa y selección de puntos](../src/components/mapa/mapa.tsx) con la pestaña Mapa. [Revisá tu ruta](../src/components/mapa/crear-recorrido.tsx) muestra el recorrido antes de adjuntarlo y reutiliza el cálculo en el borrador. 109 pruebas relacionadas aprobadas. Pendiente [comparación en teléfono](pruebas-beta.md) al editar paradas.

- **[Ruta en el Muro](muro.md), app local y Frankfurt:** origen, destino, paradas, texto y vista aérea del recorrido en el formato de publicación. [Ruta o fotos](../supabase/migrations/20261216000500_ruta_o_fotos.sql) aplicada solo en desarrollo. [Prueba SQL](../supabase/pruebas/publicaciones.sql) aprobada antes y después con reversión. El componente DOM generó una imagen de 800 × 600 con un recorrido de prueba y ambos extremos en navegador. Paquetes iOS y Android del túnel verificados. Pendiente [prueba en el celular](pruebas-beta.md).

- **[Mapa](../src/app/%28app%29/%28tabs%29/mapa.tsx), local:** se retiraron «Planificar ruta» y «Grabar recorrido» de la hoja inicial. Pendiente [revisión visual en el celular](pruebas-beta.md).

- **[Tus rutas](../src/app/%28app%29/tus-rutas.tsx), local:** acceso en Configuración y actividad a los recorridos favoritos de Guardados, sin duplicar una ruta por sus reposts. Incluye mapa, paradas, distancia, duración e inicio de ruta. [Prueba de visibilidad y deduplicación](../src/lib/__tests__/ruta-compartida.test.ts). Pendiente verificación en el celular.

- **[Información personal](../src/app/%28app%29/informacion-personal.tsx), cambio local:** DNI, teléfono, correo y patente salen de Mi perfil. Se consultan desde [Configuración y actividad](../src/app/%28app%29/configuracion.tsx), separados de los controles de foto, moto y ciudad. Metro entregó ambos paquetes de desarrollo por túnel. Pendiente aprobación visual en celular.

- **[Chats y perfiles](decisiones/0051-chats-y-perfiles.md), app local y base de desarrollo:** [bandeja](../src/app/%28app%29/%28tabs%29/chats.tsx), [detalles](../src/components/detalles-chat.tsx), [multimedia](../src/components/multimedia-chat.tsx), zoom, fotos de perfil y publicaciones del [Muro](muro.md). Cuatro migraciones aplicadas solo en Frankfurt. Cuatro suites SQL con reversión aprobadas antes y después. Pasaron 441 pruebas Jest, lint, tipos y compatibilidad de dependencias. El túnel entregó ambos paquetes iOS y Android con Frankfurt (HTTP 200). [Privacidad](../sitio-fuente/paginas/privacidad.html) regenerada localmente. Pendientes [prueba entre teléfonos](pruebas-beta.md), aprobación visual y PR. Sin publicación de producción.

- **[Marketplace](market-y-fotos.md), [PR #69](https://github.com/SNLean/MotoYa/pull/69) fusionado en `main` (`c1db72b`) con aprobación visual:** nueva cabecera, categorías visuales, grilla con portadas cuadradas, favoritos locales por cuenta, publicaciones propias, filtros y estados vacíos. Pasaron 379 pruebas locales en la rama aislada, lint, tipos, GitGuardian y [CI](https://github.com/SNLean/MotoYa/actions/runs/49752323774). Metro entregó los paquetes iOS y Android de Frankfurt por túnel. Sin despliegue de producción.

- **[Anunciantes](../infra/admin/anunciantes.js) publicado en [ADMIN de desarrollo](https://admin.motosargentina.com/):** tabla con logo o iniciales, filtros combinables, ficha lateral con propietario, cobertura, rendimiento acumulado y publicaciones. Edición desde el Banco. Pasaron 26 pruebas web, lint y tipos. Chrome a 1264 y 390 px con datos simulados; 20 archivos HTTPS idénticos. Panel anterior en `/var/www/motoya-admin-release.kidPwwyS`.

- **[Banco de publicaciones](../infra/admin/banco.js) publicado en [ADMIN de desarrollo](https://admin.motosargentina.com/):** impresiones y clicks acumulados entre Título y Editar, con etiquetas en celular. Pasaron 12 pruebas del panel, lint y tipos. Verificados 18 archivos HTTPS. Versión anterior en `/var/www/motoya-admin-release.AaT7PAAd`.

- **[Moderación, avisos y resultados propios](decisiones/0050-moderacion-ads.md) publicados en [ADMIN](https://admin.motosargentina.com/) y Frankfurt:** rechazo con motivo, corrección con el mismo código y nueva revisión. [Mis solicitudes](https://admin.motosargentina.com/solicitar.html) muestra avisos y resultados propios de 30 días. [Migración](../supabase/migrations/20261215001000_moderacion_ads.sql) aplicada tras verificar reversión del primer intento por corte de conexión. Sin versiones pendientes. Pasaron ocho suites SQL con reversión, [moderación](../supabase/pruebas/moderacion_ads.sql) y permisos tras aplicar, 26 pruebas web, lint y tipos. Chrome a 375 px con datos simulados y 18 archivos HTTPS idénticos. Panel anterior en `/var/www/motoya-admin-release.r9Rw1zvV`. [Privacidad](../sitio-fuente/paginas/privacidad.html) regenerada localmente. Pendiente prueba entre cuentas reales.

## 2026-12-15 — Promociones, registro y rutas compartidas

- **[Seguimiento, pruebas A/B y rotación adaptativa](decisiones/0049-experimentos-ads.md), publicados en [ADMIN](https://admin.motosargentina.com/) y Frankfurt:** [portal](https://admin.motosargentina.com/solicitar.html) con actualización al volver a la pestaña, segunda variante desde la ficha y [comparación](../infra/admin/experimentos.js). Migración `20261215000900`, purga activa, una pieza activa y ninguna prueba real iniciada. Pasaron ocho suites SQL con rollback, experimentos y permisos tras aplicar, 23 pruebas web, lint y tipos. Chrome a 390 y 1280 px con datos simulados; 18 archivos HTTPS idénticos. Versión anterior en `/var/www/motoya-admin-release.bHzDeuJT`. [Privacidad](../sitio-fuente/paginas/privacidad.html) regenerada localmente. Falta contrastar con dos anuncios reales.

- **[Estadísticas, fatiga y optimización](decisiones/0048-estadisticas-ads.md), publicadas en [ADMIN](https://admin.motosargentina.com/) y Frankfurt:** migración `20261215000800`, purga activa, histórico desde el 15/12 y primera comparación posible el 29/12 si hay muestra. Pasaron 21 pruebas web, lint, tipos, [estadísticas SQL](../supabase/pruebas/estadisticas_ads.sql) y [permisos](../supabase/pruebas/permisos.sql) con rollback. Chrome a 390 px con datos simulados, 16 archivos verificados por HTTPS y módulos cargados en el dominio. Panel anterior en `/var/www/motoya-admin-release.crgMUaCv`. Privacidad regenerada localmente. Pendientes publicación legal y contraste con tráfico real.

- **[Emprendimientos, cobertura y distribución justa](decisiones/0047-emprendimientos-ads.md):** publicadas las migraciones `20261215000600` y `20261215000700` en Frankfurt y el formulario de cinco pasos en [ADMIN](https://admin.motosargentina.com/) y [Mis solicitudes](https://admin.motosargentina.com/solicitar.html). Verificados 13 archivos HTTPS; versión anterior en `/var/www/motoya-admin-release.fq6Ys5ie`. Se conservó `MTYA-ADS-000001` activo con cobertura local CABA y categoría inicial «Otros». Ensayo de seis pruebas SQL con rollback y prueba de distribución posterior. Pasaron 15 pruebas web, Chrome a 390 px, 420 pruebas Jest, lint, tipos y paquetes iOS/Android por túnel renovado. [Perfil](../src/components/ciudad-de-perfil.tsx), ocultamiento y legales actualizados localmente. Pendiente validación en teléfonos y publicación de legales.

- **[Banco de publicaciones](../infra/admin/index.html), publicado en [ADMIN](https://admin.motosargentina.com/) con Frankfurt:** «Crear publicación» junto a «Actualizar» abre el formulario guiado y reemplaza el desplegable. Conserva el borrador al cerrarlo. Pasaron 13 pruebas web, lint y tipos. Verificados 13 archivos por HTTPS. Panel anterior en `/var/www/motoya-admin-release.HnicGsgL`.

- **[Listado de Ads](../infra/admin/banco.js), publicado en [ADMIN](https://admin.motosargentina.com/) y Frankfurt:** [código único](../supabase/migrations/20261215000500_codigo_ads.sql) para publicaciones actuales y nuevas, marca como título, edición, interruptor e íconos SVG sólidos de ojo y papelera roja con confirmación. Pasaron 13 pruebas web, lint, tipos y [ensayo SQL](../supabase/pruebas/editar_anuncio.sql) con rollback previo. Comprobado en Chrome a 1264 y 390 px. Tras publicar se verificaron los 13 archivos por HTTPS y el código de la campaña existente. Panel anterior en `/var/www/motoya-admin-release.l9yr8tGt`.

- **[Edición de campañas](../infra/admin/banco.js), publicada en [ADMIN](https://admin.motosargentina.com/) y [Frankfurt](../supabase/migrations/20261215000400_editar_anuncio.sql):** interruptor verde/rojo y edición guiada con vista previa, conservación de pausa y métricas y control de versiones. En originales del Muro se edita la marca. Pasaron 12 pruebas web, lint, tipos y [SQL con rollback](../supabase/pruebas/editar_anuncio.sql). Verificados 13 archivos HTTPS y controles en Chrome a 390 px con datos simulados. Panel anterior en `/var/www/motoya-admin-release.Y77IKMWu`. Pendiente revisión en teléfono.

- **[Creación guiada de Ads](../infra/admin/banco.js), publicada en la VPS con Frankfurt:** cuatro pasos en [ADMIN](https://admin.motosargentina.com/) y [Mis solicitudes](https://admin.motosargentina.com/solicitar.html), con revisión interactiva antes de subir archivos. Pasaron 11 pruebas web, lint y tipos. Verificados nginx, 13 archivos HTTPS y vista previa con foto y Me gusta en Chrome sin enviar datos. Versión anterior en `/var/www/motoya-admin-release.Jx9RfZDd`. Pendiente revisión en teléfono.

- **[Publicidad del banco](../src/components/anuncio-del-banco.tsx), local:** cabecera con logo, foto 4:5, franja «Ver más» y descripción desplegable. Me gusta y referencias de marcas guardadas por cuenta en el dispositivo; consulta mediante el enlace comercial y compartir nativo. Sin contador social público. Pendiente revisión visual en Expo Go.

- **[Vista previa de Ads en Inicio](../src/hooks/use-promociones.ts), local:** en Expo Go con Frankfurt el último anuncio propio activo y vigente se muestra primero sin consumir cupo ni contar impresiones o clics. Verificados el anuncio y su archivo, diez pruebas de promociones, lint, tipos y Metro iOS/Android. Pendiente confirmación visual en teléfono.

- **[Banco híbrido de Ads](decisiones/0046-banco-ads.md), publicado en desarrollo:** [ADMIN](https://admin.motosargentina.com/) y [Mis solicitudes](https://admin.motosargentina.com/solicitar.html) en la VPS. Frankfurt con migración `20261215000300`, bucket `ads` privado, un administrador y cero anuncios. Pasaron [banco](../supabase/pruebas/banco_ads.sql), [promociones](../supabase/pruebas/promociones.sql) y [permisos](../supabase/pruebas/permisos.sql) con rollback, 11 pruebas web, lint y tipos. Verificados 13 archivos HTTPS, las cinco secciones con sesión restaurada y el acceso de solicitantes. Versión anterior en `/var/www/motoya-admin-release.icKQFUg5`. Muro y legales locales; 418 pruebas Jest y Metro iOS/Android aprobados. Pendientes [pruebas con medios reales](pruebas-beta.md).

- **ADMIN:** F5 con sesión real en navegador integrado mantuvo el acceso y el rol. Publicado [«Verificando sesión…»](../infra/admin/admin.js) durante la restauración. Pendiente reproducir el cierre reportado en Brave.

- **[ADMIN](https://admin.motosargentina.com), actualización publicada en la VPS con Frankfurt:** [barra izquierda](../infra/admin/index.html) y [sesión persistente](decisiones/0045-sesion-admin.md) con revalidación de código y rol en servidor. Cuatro pruebas simuladas, lint y tipos aprobados. Verificados el formulario en Chrome y los diez archivos por HTTPS. Versión anterior en `/var/www/motoya-admin-release.qNYlKwAu`. Pendiente probar el reinicio del navegador con sesión real.

- **[Administración web de Ads](decisiones/0044-admin-ads.md):** retirado el panel de Perfil localmente. [Panel de desarrollo](https://admin.motosargentina.com) publicado en la VPS de Hostinger con Frankfurt. Verificados DNS, redirección HTTPS, certificado, diez archivos idénticos al armado y formulario en Chrome. Pasaron lint, tipos y dos [pruebas simuladas](../infra/admin/pruebas.mjs). Pendientes ingreso real, validación visual y habilitación en producción.

- **[Publicaciones con foto](../src/components/post-card.tsx), cambio local:** cabecera independiente, galería a todo el ancho con altura limitada al 56 % de la ventana y acciones antes del texto desplegable. [Guía visual](identidad-visual.md) actualizada. Lint y tipos aprobados; pendiente revisión en celular antes de abrir PR.

- **[Promociones gratuitas](decisiones/0043-promociones.md):** panel privado, ciudad opcional, rotación y métricas en el cliente local. [Migración](../supabase/migrations/20261215000200_promociones.sql) aplicada solo en Frankfurt. Verificadas purga activa, [rotación](../supabase/pruebas/promociones.sql) y [permisos](../supabase/pruebas/permisos.sql) con rollback. Pasaron 412 pruebas Jest, lint, tipos y Metro iOS/Android. Legales actualizados localmente. Habilitado y verificado un único administrador en Frankfurt, sin promociones activas. Pendientes pruebas móviles y aprobación visual antes del PR.

- **[Stadia en Frankfurt](roadmap/etapa-3-mapa-y-ubicacion.md):** confirmados el secreto de desarrollo y `calcular-ruta` v3 activa con JWT. Pendiente comprobar que Stadia devuelve el trazado desde el celular.

- **[Registro en iPhone](../src/components/form-screen.tsx):** en el alta y al [completar el perfil](../src/app/completar-perfil.tsx), el teclado usa el ajuste nativo del área desplazable y los botones se desplazan con los campos. Lint y tipos aprobados; paquete iOS actualizado en el túnel de desarrollo. Pendiente comprobar el desplazamiento en el teléfono.

- **[Ingreso con Google](operacion/estado.md) en Frankfurt:** reproducido `validation_failed` (HTTP 400). Creado cliente web de desarrollo, habilitado Google en Supabase y autorizado el retorno del túnel actual. Verificados proveedor activo y HTTP 302 a Google con callback de Frankfurt. Pendiente completar el ingreso en iPhone. Sin cambios en producción.

- [Planificación, grabación GPS y publicación](decisiones/0042-rutas-compartidas.md) en el cliente local. [Migración](../supabase/migrations/20261215000100_rutas_compartidas.sql) y [prueba SQL](../supabase/pruebas/rutas_compartidas.sql) con rollback en Frankfurt. Actualizada la [política local](../sitio-fuente/paginas/privacidad.html). Pasaron 409 pruebas Jest, lint, tipos y compilación Metro de iOS y Android. Pendientes clave de Stadia de desarrollo, [pruebas físicas](pruebas-beta.md), revisión de privacidad y aprobación visual. Sin publicación en producción.

## 2026-12-13 — Preparación de la beta, organización del vault y navegación

- **[Pruebas móviles](pruebas-beta.md):** retorno LAN autorizado en Frankfurt. Metro entregó iOS y Android con HTTP 200 y referencia de desarrollo sin la de producción. Lint y tipos aprobados. Pendientes las pruebas físicas y retirar el retorno temporal.

- **[Automatización local](roadmap/plan-pro-entornos-y-backups.md):** ensayo en memoria con 38 tablas, dos titulares y ocho objetos conciliados; sin sesiones restauradas. [Programador](../infra/respaldos/programar.ps1) instalado primero con `-SoloConSesion`. Tras cambiar a `Password` con privilegios limitados, ambas tareas devolvieron 0 y se verificaron las copias `13-12-2026-19-14-44` y `13-12-2026-20-28-48`. Lint y tipos aprobados. Pendientes prueba tras reinicio sin sesión, protección de volúmenes y ensayo de servicios completos.

- **Producción, 13/12:** [gestión de cuentas](../supabase/functions/gestion-cuenta/) v1 desplegada, `project_url` verificada en Vault y [plantilla de recuperación](../supabase/templates/recovery.html) aplicada. Turno inexistente rechazado con 403. Cuatro ejecuciones de purga sin bajas. Primer [respaldo integral](roadmap/plan-pro-entornos-y-backups.md) cifrado y verificado dos veces en `E:\MotoYa\Backups\13-12-2026-19-09-33`. Corrección local de [espera SSH](../infra/respaldos/respaldo.mjs) para Windows; siete pruebas, lint y tipos aprobados. Pendientes restauración integral, automatización, recepción del código y baja con archivos de prueba.

- **[Actualización de producción](operacion/estado.md):** tras cotejar 658/658 firmas con el ensayo local, se repararon nueve entradas sin repetir SQL y se aplicaron las siete [migraciones](../supabase/migrations/) del 13/12. `db push --dry-run` sin pendientes; 809/809 [firmas](../supabase/comparar-esquema.sql) coinciden con Frankfurt. Dos accesos simulados por SQL en lectura, dos perfiles, dos sesiones y ocho objetos. Índice cifrado de bajas inicializado y verificado. Ensayo local: 18 archivos SQL aprobados. Pendientes `project_url`, función de gestión, prueba móvil y respaldo integral.

- **[Copia previa de producción](../infra/respaldos/README.md#copia-puntual-de-base-previa-a-migrar):** a las 18:45:05 de Argentina se guardó únicamente PostgreSQL en `E:\MotoYa\PreMigracion\scjyqfnercafrgpzcsom\13-12-2026-18-45-05`. AES-256-GCM y SHA-256 verificados. `pg_restore --list` leyó 1.071 entradas, incluidas las 21 tablas públicas, Auth y migraciones. Siete pruebas, lint y tipos aprobados. Sin restauración ni migración de producción; retiro manual el 12/01/2027.

- **[Registro de bajas](decisiones/0041-registro-de-bajas.md):** migración 00900 aplicada en Frankfurt, índice cifrado creado y verificado en la PC. Pasaron cinco archivos SQL, siete pruebas locales y un ensayo PostgreSQL que rechazó una baja y un archivo ajeno. Programación de cinco minutos comprobada en vista previa. Sin cambios en producción ni tareas activadas.

- **[Storage incremental](decisiones/0040-storage-incremental.md) local:** reutilización de objetos cifrados sin cambios y restauración por fecha. Seis pruebas aprobadas y ensayo en E: con datos ficticios. [Credencial administrativa](../infra/respaldos/clave.ps1) vigente protegida con DPAPI; las claves heredadas siguen deshabilitadas. Se leyeron en memoria 8/8 objetos de producción y coincidieron los tamaños y el inventario. Pendiente primera copia real.

- **[Clave de respaldos local](decisiones/0039-clave-local.md):** generada y protegida con DPAPI en el perfil de Windows. Verificados permisos y recuperación de datos ficticios entre procesos. Pasaron cuatro pruebas de respaldo, lint y tipos. Sin duplicado externo; aún falta la primera copia real.
- **[VPS de respaldos](../infra/respaldos/README.md):** instalado el [comando forzado](../infra/respaldos/lectura.sh) con clave exclusiva y configuración SSH local separada. Se verificaron las dos lecturas permitidas, dos rechazos, cuatro pruebas locales, lint y tipos. No se guardaron los TAR reales. Faltan Storage y activación.

- **[Respaldo local integral](roadmap/plan-pro-entornos-y-backups.md), sin activar:** se prepararon las carpetas privadas de Windows y se verificaron las rutas de nginx e Historias. El [script](../infra/respaldos/respaldo.mjs) admite el pool de sesión IPv4 con TLS verificado. Pasaron 4 pruebas y un ensayo local de restauración PostgreSQL 17 con datos ficticios, incluido el rechazo de una cuenta sin conciliar. En producción se comprobó el certificado, la conexión y `pg_dump` sin guardar la salida. Sin copias de producción.

- **[Auditoría en Frankfurt](roadmap/seguridad-por-fila-rls.md):** [00800](../supabase/migrations/20261213000800_permisos_internos.sql) desplegada solo en desarrollo. Dos funciones internas retiradas de la API y RLS en 35/35 tablas de la app. El asesor pasó de 21 a 20 advertencias. Pasaron 18 pruebas SQL, 4 del servicio de Historias, lint y TypeScript. Pendientes controles del gateway, permisos de `net`, medios y Realtime entre dispositivos.

- **[Eliminación definitiva](roadmap/borrar-la-cuenta.md) en desarrollo:** después de la prueba, las consultas de solo lectura en Frankfurt confirmaron cero cuentas, perfiles, sesiones, nacimientos, consentimientos y bajas pendientes. Falta ensayar con archivos y una segunda cuenta.

- **[Reactivación de cuenta](roadmap/borrar-la-cuenta.md) en desarrollo web:** tras desactivar se cerraron las sesiones y quedaron 360 días para recuperar la cuenta. El usuario confirmó el nuevo ingreso. Supabase confirmó cuenta activa, sesión verificada, perfil conservado y sin eliminación pendiente.

- **Recuperación de contraseña:** [0038](decisiones/0038-recuperacion-multidispositivo.md) reemplaza el enlace vinculado al dispositivo por un código. Plantilla verificada en Supabase de desarrollo, formulario comprobado en Brave y evento de recuperación validado con dos clientes aislados y respuesta simulada. Pendiente prueba real entre dispositivos y publicación en producción.

- **Correo en [desarrollo](operacion/estado.md#integraciones-pendientes-en-desarrollo):** alta confirmada. Corregido el 502 de envío por rechazo SMTP 535: [ingreso](../supabase/functions/mandar-codigo/index.ts) y [gestión de cuenta](../supabase/functions/gestion-cuenta/index.ts) quitan espacios exteriores del secreto. Ambas v3 desplegadas en Frankfurt. Pasaron 9 pruebas. El usuario confirmó el ingreso por código y se verificaron la sesión y el perfil en la base.

- **Desplegado en [desarrollo, Frankfurt](operacion/estado.md#orden-de-integración-del-1312):** 29 migraciones nuevas, tres funciones v1, retornos de Auth y tareas de purga. Pasaron 17 pruebas SQL con rollback. Sin usuarios ni archivos al terminar. El [formulario local](../sitio/gestion-cuenta.js) usa desarrollo. Pendientes proveedor de rutas, OAuth, Historias aisladas y pruebas en teléfonos.

- **Lanzamiento local:** [baja y recuperación](decisiones/0034-baja-y-recuperacion.md), chats, [edad y consentimiento](decisiones/0035-edad-y-aceptacion.md), avisos legales, [respaldos](decisiones/0036-entornos-y-recuperacion.md), web, [canales de actualización](decisiones/0037-distribucion-argentina.md) y [CI](../.github/workflows/ci.yml). Borrador corregido: Supabase real está en EE. UU. Los controles nuevos requieren backend actualizado antes de probar la app conectada.
- **Configuración remota comprobada:** [proyecto EAS](operacion/estado.md) y variables públicas de tres entornos. Se recuperaron dos migraciones iniciales. Solo lectura y simulación en Supabase de producción; nueve versiones por contrastar. No se publicaron la web ni las apps.
- **Verificación local:** Expo Doctor 20/20, 403 pruebas Jest, 16 archivos SQL con PostgreSQL 17 y servicios de Supabase simulados, 5 pruebas de avisos y 3 de respaldos. Pendientes: integración real aislada, restauración completa, revisión legal, [teléfonos y tiendas](beta.md).

- **Documentación local:** se preparó la [ficha para la AAIP](roadmap/inscribir-la-base-de-datos.md) con las fuentes oficiales y los puntos por verificar. Inscripción pendiente antes del lanzamiento.

- **Hostinger:** el dueño confirmó la recepción del correo de prueba en el [alias de privacidad](landing.md#páginas-legales). Se mantiene sin contratar otra casilla.
- **Soporte:** se creó y verificó en Hostinger el [alias de soporte](beta.md) sobre `no-reply@motosargentina.com`. Pendiente probar envío y recepción.

- **Beta local:** [borrador de privacidad](../sitio-fuente/paginas/privacidad.html) actualizado con Historias y conservación de medios; se regeneró la [página](../sitio/privacidad/index.html) para corregir el desfase detectado por Jest. Pendientes [aprobación y publicación](roadmap/politica-de-privacidad-y-consentimiento.md). El control local de variables pasó; falta [vincular EAS](beta.md) y verificar `preview`.
- **Comprobaciones HTTPS:** `/direcciones` devolvió Rosario (200) y la lectura de un medio de Historias sin sesión respondió 401.

- **Documentación local:** [inicio](README.md), [catálogo por área](catalogo.base), [mapa del código](codigo/indice.md) y [estado de despliegues](operacion/estado.md). Se conservaron las 78 entradas anteriores, distribuidas en siete notas diarias. [Criterio de organización](decisiones/0033-estructura-del-vault.md).
- **Navegación local:** [Hogar y Trabajo](mapa-y-ubicacion.md) inician el recorrido. La [vista del conductor](../src/components/mapa/mapa-de-paradas.tsx) muestra la moto desde la vista previa y cambia al seguimiento al obtener una [proyección válida](../src/lib/indicaciones.ts). Falta validar esa transición en teléfonos.
- **Agentes:** [AGENTS.md](../AGENTS.md) incorpora las reglas para registrar decisiones y cambios. Las skills están instaladas en el entorno local.

## Historial por fecha

Las entradas describen el estado de cada día. Para saber qué funciona hoy en producción, consultá [Operación](operacion/estado.md). Para identificar cambios integrados, consultá el [historial de main](https://github.com/SNLean/MotoYa/commits/main/).

| Día | Temas | Entradas |
| --- | --- | ---: |
| [2026-12-12](historial/2026-12-12.md) | Perspectiva, avisos viales y comunidad | 1 |
| [2026-12-11](historial/2026-12-11.md) | Beta, muro, autenticación y persistencia compartida | 12 |
| [2026-12-10](historial/2026-12-10.md) | Seguridad, consentimiento y decisiones de datos | 14 |
| [2026-12-09](historial/2026-12-09.md) | Android, Market, landing y web de prueba | 16 |
| [2026-12-08](historial/2026-12-08.md) | Mapa, proveedores de rutas y Valhalla | 11 |
| [2026-12-06](historial/2026-12-06.md) | Identidad, cuentas, dominio y herramientas | 15 |
| [2026-12-05](historial/2026-12-05.md) | Base de la app, sesiones y revisión automática | 9 |
