---
area: Proyecto
clase: Índice
---
# Registro de decisiones

Cada decisión técnica importante queda escrita acá: qué se decidió, por qué y qué consecuencias tiene. Así, más adelante, se entiende por qué el proyecto es como es.

## Cómo agregar una decisión

1. Copiar [0000-plantilla.md](0000-plantilla.md) con el número siguiente y un nombre corto. Asignar el `area` correspondiente y cambiar `clase` a `Decisión`.
2. Completarla, con la fecha y el estado en las propiedades del principio (`estado` y `fecha`; `tipo: decision` se deja como está), y sumarla a la tabla de abajo.
3. Una decisión no se borra: si se cambia, se escribe una nueva y la vieja pasa a `estado: Reemplazada por 00XX`.

En Obsidian, [decisiones.base](decisiones.base) arma esta misma tabla sola a partir de las propiedades.

## Decisiones

| N.º | Decisión | Estado |
| --- | --- | --- |
| [0001](0001-expo-y-expo-router.md) | Expo y Expo Router para Android, iOS y web | Aceptada |
| [0002](0002-estado-local-con-zustand.md) | Estado local con Zustand y AsyncStorage hasta tener servidor | Aceptada |
| [0003](0003-codigo-en-espanol.md) | Código y textos en español | Aceptada |
| [0004](0004-datos-privados-fuera-del-perfil-publico.md) | DNI y patente fuera del perfil público | Aceptada |
| [0005](0005-overrides-de-dependencias-por-seguridad.md) | Forzar versiones parcheadas de `glob` y `minimatch` | Aceptada |
| [0006](0006-cuentas-con-supabase-auth.md) | Cuentas con Supabase Auth, Google por el navegador y modo de prueba | Aceptada |
| [0007](0007-recuperar-la-contrasena.md) | Recuperar la contraseña con un enlace del mail, sin revelar cuentas | Reemplazada por 0038 |
| [0008](0008-perfil-en-almacenamiento-seguro.md) | Perfil y sesión en el almacenamiento seguro, y DNI fuera de la cuenta | Aceptada |
| [0009](0009-test-exclude-7-sin-glob-7.md) | Forzar `test-exclude` 7 para dejar de usar `glob` 7 | Aceptada |
| [0010](0010-cumplir-iso-27001-y-27701.md) | Toda la app cumple ISO/IEC 27001 y 27701 para poder certificar | Aceptada |
| [0011](0011-identidad-visual-el-saludo.md) | Identidad visual «El saludo»: Archivo, verde taller y lima | Aceptada |
| [0012](0012-webcrypto-con-expo-crypto-para-pkce.md) | WebCrypto mínima con `expo-crypto` para el PKCE en el teléfono | Aceptada |
| [0013](0013-dominio-motosargentina-com.md) | Dominio `motosargentina.com`, con el correo en Hostinger | Aceptada |
| [0014](0014-isla-dinamica-con-expo-widgets.md) | Isla dinámica con una Live Activity de `expo-widgets` | Aceptada |
| [0015](0015-mapa-con-google-maps.md) | Mapa con Google Maps, ruta por una función de Supabase y ubicación solo en memoria | Reemplazada por 0016 |
| [0016](0016-mapa-propio-con-maplibre.md) | Mapa propio con MapLibre y datos abiertos, ruta en moto con Valhalla | Aceptada |
| [0017](0017-mapa-con-aspecto-de-navegacion.md) | El mapa con el aspecto de las apps de navegación | Aceptada |
| [0018](0018-hoja-de-abajo-y-un-solo-destino.md) | La hoja «¿Adónde vas?», un solo destino y los créditos plegables | Aceptada |
| [0019](0019-motoya-maps-por-etapas.md) | MotoYa Maps: mapas propios por etapas, con interruptor y precio sugerido | Aceptada |
| [0020](0020-servidor-de-prueba-se-actualiza-solo.md) | El servidor de rutas de prueba se actualiza solo desde `main` | Aceptada |
| [0021](0021-app-web-de-prueba-en-la-vps.md) | La versión web de prueba corre en la VPS, solo para el dueño | Aceptada |
| [0022](0022-landing-estatica-en-sitio.md) | Landing promocional estática en `sitio/`, con las insignias oficiales de las tiendas | Aceptada |
| [0023](0023-landing-publicada-en-la-vps.md) | La landing se publica en motosargentina.com desde la VPS de prueba | Aceptada |
| [0024](0024-landing-armada-con-un-generador.md) | Las páginas de la landing se arman con un generador chico, y lo armado se sube | Aceptada |
| [0025](0025-fotos-de-articulos-en-el-telefono.md) | Fotos de los artículos: primero en el teléfono, sin EXIF | Aceptada |
| [0026](0026-paginas-legales-en-la-landing.md) | Política de privacidad y términos en la landing, sin indexar hasta completar los datos | Aceptada |
| [0027](0027-consentimiento-con-version-y-fecha.md) | Consentimiento a la política y los términos, con versión y fecha en `perfiles` | Aceptada |
| [0028](0028-datos-de-la-comunidad-en-supabase.md) | Datos de la comunidad en Supabase, con el store como caché | Aceptada |
| [0029](0029-codigo-por-mail-con-la-base-como-guardia.md) | Código por mail al ingresar, con la base como guardia | Aceptada |
| [0030](0030-moderacion-del-muro.md) | Bloqueo bilateral y reportes privados en el muro | Aceptada |
| [0031](0031-hogar-y-trabajo.md) | Hogar y Trabajo privados por cuenta | Aceptada |
| [0032](0032-avisos-viales.md) | Avisos viales temporales en el mapa | Aceptada |
| [0033](0033-estructura-del-vault.md) | Un vault con rutas estables y vistas por área | Aceptada |
| [0034](0034-baja-y-recuperacion.md) | Desactivación recuperable y baja irreversible | Aceptada |
| [0035](0035-edad-y-aceptacion.md) | Edad mínima, consentimiento y avisos por versión | Aceptada |
| [0036](0036-entornos-y-recuperacion.md) | Separación de entornos y respaldos en Windows | Aceptada |
| [0037](0037-distribucion-argentina.md) | Lanzamiento por tienda y actualizaciones compatibles | Aceptada |
| [0038](0038-recuperacion-multidispositivo.md) | Cambiar la contraseña desde otro dispositivo | Aceptada |
| [0039](0039-clave-local.md) | Custodia de la clave de respaldos solo en la PC | Aceptada |
| [0040](0040-storage-incremental.md) | Respaldo incremental de Supabase Storage | Aceptada |
| [0041](0041-registro-de-bajas.md) | Registro independiente de bajas para restauraciones | Aceptada |
| [0042](0042-rutas-compartidas.md) | Compartir el recorrido como parte de la publicación | Aceptada |
| [0043](0043-promociones.md) | Promociones gratuitas en Inicio | Aceptada |
| [0044](0044-admin-ads.md) | Administración web de Ads | Aceptada |
| [0045](0045-sesion-admin.md) | Persistencia de sesión de ADMIN | Aceptada |
| [0046](0046-banco-ads.md) | Banco híbrido de MotoYa Ads | Aceptada |
| [0047](0047-emprendimientos-ads.md) | Difusión gratuita de emprendimientos motociclistas | Aceptada |
| [0048](0048-estadisticas-ads.md) | Alcance único y recomendaciones de MotoYa Ads | Aceptada |
| [0049](0049-experimentos-ads.md) | Comparar anuncios sin aumentar el cupo del emprendimiento | Aceptada |
| [0050](0050-moderacion-ads.md) | Moderación, avisos y resultados propios de MotoYa Ads | Aceptada |
| [0051](0051-chats-y-perfiles.md) | Archivos privados de chat y perfiles de la comunidad | Aceptada |
| [0052](0052-acceso-al-trazado.md) | Ajustar el camino y sumarse sin recalcular la ruta publicada | Aceptada |
