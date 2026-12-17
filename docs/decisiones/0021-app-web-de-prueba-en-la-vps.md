---
area: Operación
clase: Decisión
tipo: decision
estado: Aceptada
fecha: 2026-12-09
---
# 0021 — La versión web de prueba corre en la VPS, solo para el dueño

## Contexto

El dueño quiere usar la app como si estuviera publicada, sin depender de que la PC tenga Expo prendido, para ir probando los cambios. Solo la va a usar él. Hay que tener en cuenta:

- la única máquina disponible es la VPS del [servidor de rutas de prueba](../motoya-maps.md#servidor-de-prueba): está en Brasil y la comparte con proyectos de terceros ([pendiente](../roadmap/servidor-de-rutas-de-prueba.md));
- la app del teléfono no corre en un servidor: lo que sí puede ir en la VPS es la versión web, que son archivos fijos;
- hay dos proyectos de Supabase: «MotoYa» (EE.UU.), para probar con datos inventados, y «MotoYa Producción» (Unión Europea), para los usuarios reales;
- en la VPS ya hay un nginx con los sitios de los otros proyectos, dueño de los puertos 80 y 443.

## Decisión

La versión web se arma desde `main` y se publica en la VPS cada vez que `main` cambia, en `https://` + el nombre del servidor que da Hostinger, con contraseña y apuntando al proyecto de Supabase **de prueba**. Cómo está armada y cómo se instala: [App web de prueba en la VPS](../desarrollo.md#app-web-de-prueba-en-la-vps).

- **Se arma en un contenedor** de Node 24 (`node:24-slim`), como usuario sin privilegios, sin capacidades, con topes de memoria y procesador, y montando solo la carpeta de armado y la caché de npm. Así lo que trae `main` (incluidos los scripts de instalación de las dependencias) no corre como `root` en una máquina compartida.
- **La VPS busca los cambios sola**, cada 10 minutos, como en la [decisión 0020](0020-servidor-de-prueba-se-actualiza-solo.md): GitHub no guarda ninguna clave para entrar.
- **Se publica de una sola vez** (un enlace que se cambia) y se guardan las 3 últimas versiones. Si el armado falla, sigue la versión de antes.
- **La sirve el nginx que ya estaba**, con un sitio nuevo que no toca los otros: contraseña (`auth_basic`), `noindex` para los buscadores y un certificado de Let's Encrypt.
- **«MotoYa Producción» no se toca**: ni esta web ni ningún servidor de prueba apuntan a él.

Alternativas descartadas:

- **Dejar `npx expo start` corriendo en la VPS.** Es la versión de desarrollo: más lenta, más pesada, y su dirección es pública sin contraseña.
- **Instalar Supabase completo en la VPS.** Es pesado para una máquina compartida y metería datos personales en Brasil.
- **Usar el proyecto «MotoYa Producción».** Mezclaría pruebas con datos reales (controles 8.31 y 8.33).
- **Que GitHub Actions arme y suba por SSH.** Obliga a guardar en GitHub una clave con acceso a la máquina compartida, igual que en la 0020.

## Consecuencias

- Lo que se mezcla en `main` llega a la web de prueba en unos 10 minutos más lo que tarda en armarse, sin entrar a la VPS.
- **Quien puede mezclar en `main` puede hacer correr código en la VPS**, aunque dentro de un contenedor sin privilegios y sin acceso a los archivos de los otros proyectos. Sí tiene red: la necesita para bajar las dependencias, y desde ahí llega a Internet y a los servicios del servidor que escuchan en todas sus direcciones (el firewall deja pasar lo que viene de los contenedores). Es menos que en la 0020, que corre como `root`, pero suma al [pendiente de la máquina compartida](../roadmap/servidor-de-rutas-de-prueba.md) (8.31 y 8.32).
- La página lleva la URL del proyecto de prueba y su clave publicable, que son públicas por diseño. La protección real de los datos sigue siendo la seguridad por fila de Supabase.
- Los datos que cargue el dueño van al proyecto de prueba, en EE.UU. Son solo los suyos: por eso hay que cerrar el registro de cuentas nuevas en ese proyecto, para que nadie más cargue datos ahí.
- nginx anota la IP del dueño en `/var/log/nginx/motoya-prueba.access.log`, que se borra sola a los 14 días con los otros registros.
- La dirección es el nombre que Hostinger le da al servidor, que no se anota en el repositorio porque el repositorio es público. Cuando haya un subdominio propio, se cambia el sitio de nginx y se saca un certificado nuevo.
- Las rutas de esta web las sigue calculando la función del proyecto de prueba con Stadia. Usar el Valhalla de la VPS para esta web pide abrirlo a Internet y mandar a Brasil la ubicación del dueño: queda para otra decisión.
- Para entrar con Google o con el mail de confirmación, la dirección nueva tiene que estar entre las permitidas de Supabase (*Authentication → URL Configuration*).
