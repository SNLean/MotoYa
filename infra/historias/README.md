# Medios privados de historias

Servicio HTTP para Linux, Node.js 24 LTS y FFmpeg/FFprobe con `libwebp`, `libx264` y AAC. No requiere `npm install`. Node escucha en `127.0.0.1:8060`; el cliente entra por un proxy HTTPS. El directorio de medios es privado y persistente: no debe quedar bajo el document root del proxy.

## Contrato HTTP

Todas las rutas requieren `Authorization: Bearer <JWT de usuario de Supabase>`. El JWT viaja en la cabecera, nunca en la URL. Las respuestas llevan `Cache-Control: private, no-store, max-age=0`.

| Método y ruta | Resultado |
| --- | --- |
| `POST /historias` | Cuerpo con los bytes crudos y el `Content-Type` del medio, hasta **150 MiB** inclusive (157 286 400 bytes). `201` con JSON `{"id":"<uuid>"}`. No usa `multipart/form-data`. |
| `GET /historias/:id` | `200` con el medio o `206` con un único rango (`bytes=inicio-fin`, `bytes=inicio-` o `bytes=-n`). |
| `GET /historias/:id/miniatura` | Igual que el medio; siempre `image/webp`. |
| `DELETE /historias/:id` | `204` sin cuerpo si el autor pudo eliminar la fila. |

Un rango inválido, múltiple o insatisfacible devuelve `416` con `Content-Range: bytes */<tamaño>`. Sin validadores de caché, una petición `If-Range` autorizada recibe el archivo completo. Errores de aplicación en JSON `{"error":"<código>"}`: `400` carga vacía, `401` credencial ausente o rechazada, `403` sesión no verificada, `404` historia no disponible (incluye acceso denegado), `405` método inválido, `413` exceso de bytes, `415` tipo no admitido, `422` medio inválido o video de más de 60 s, `502` error de Supabase y `503` cola llena (con `Retry-After: 10`).

## Formatos

| Medio | `Content-Type` de entrada admitido | Salida |
| --- | --- | --- |
| Foto | `image/jpeg`, `image/png`, `image/webp` | `medio.webp`, WebP estático con pérdida, calidad 84, hasta 1600 × 1600 px, conserva la transparencia si existe y no incluye EXIF. |
| Video | `video/mp4`, `video/quicktime`, `video/webm` | `medio.mp4`, MP4 con `faststart`, H.264 (`yuv420p`, 30 fps), hasta 1280 × 720 px horizontal o 720 × 1280 px vertical, según aspecto. Audio opcional: primera pista, AAC estéreo a 48 kHz y 128 kbit/s nominales. Sin subtítulos ni pistas adicionales. |
| Miniatura | Generada del medio comprimido | `miniatura.webp`, WebP estático con pérdida, calidad 78, hasta 360 × 360 px y sin EXIF. Para video se usa el primer fotograma. |

Se conserva la orientación y el aspecto (con redondeo a píxeles enteros y dimensiones pares para H.264), sin ampliar la altura de origen. FFprobe verifica contenedor, pistas y cronología antes de comprimir: se admiten videos de hasta **60 segundos inclusive**, según la duración que declara el contenedor y las marcas de tiempo de las pistas de salida seleccionadas en el original. También se valida la duración resultante antes de publicar. Los originales no se conservan.

## Supabase y almacenamiento

- `POST` consulta `/auth/v1/user` y la RPC autenticada `historias_ocultos({})` antes de escribir la carga o comprimir. La RPC debe responder `403` si la sesión no está verificada; una lista vacía sirve como respuesta exitosa para usuarios sin exclusiones.
- Ambas lecturas consultan `historias_permitida({historia})` con el JWT en **cada** solicitud, incluso con `Range`. El borrado consulta `historias_borrar({historia})` con el JWT antes de retirar los archivos.
- Después de comprimir, se renombra el directorio temporal y se publica con `historias_publicar({historia, medio, propietario})` usando `service_role`; la RPC devuelve el UUID. `medio` es `foto` o `video`, y `propietario` sale de `/auth/v1/user`. Si la RPC falla sin un resultado concluyente, los archivos quedan disponibles para el caso en que la transacción sí se haya confirmado.
- Se admiten como máximo cuatro publicaciones simultáneas (incluye recepción y autenticación), de las cuales hasta dos comprimen en paralelo. Los bytes van a disco por streaming. Los procesos tienen límites de tiempo y no heredan las claves.
- Un único proceso debe administrar cada directorio de medios. Al arrancar y cada hora se revisan directorios de más de una hora: las cargas incompletas se eliminan; para un UUID definitivo solo se borran archivos si una consulta completa a `public.historias` con `service_role` confirma que no existe la fila. Si la historia venció pero su fila sigue existiendo, el archivo sigue disponible para su autor según la RPC. Incluí esta ruta en los respaldos; los respaldos de Supabase no contienen estos archivos.

## Instalación en la VPS

En desarrollo, `motoya-historias-dev.service` reutiliza el código de `/opt/motoya-historias`, con usuario, grupo y `StateDirectory` propios (`motoya-historias-dev`). Usa `/etc/motoya-historias-dev.env` (root, 0600), `PORT=8061` y claves de Frankfurt. La raíz `/var/lib/motoya-historias-dev` (0700) debe ser exclusiva de esta instancia: la limpieza comprueba los archivos contra su propia base.

El host HTTPS de ADMIN de desarrollo incluye [nginx-desarrollo.conf](nginx-desarrollo.conf) como `/etc/nginx/snippets/motoya-historias-dev.conf`. En EAS `development`, `EXPO_PUBLIC_HISTORIAS_URL=https://admin.motosargentina.com`. Para retirar el servicio, quitar primero la variable y el include, validar y recargar nginx, y deshabilitar la unidad de desarrollo sin borrar los medios.

Aplicá primero el esquema del repositorio que define `public.historias` y las RPC de historias, incluida la versión de `historias_ocultos` que rechaza sesiones no verificadas. Instalá Node.js 24 LTS en `/usr/bin/node` y FFmpeg/FFprobe en el `PATH` de systemd. En Debian/Ubuntu el paquete `ffmpeg` provee los binarios; comprobá los codecs con `ffmpeg -hide_banner -encoders`.

Desde `infra/historias/`:

```sh
sudo useradd --system --user-group --no-create-home --shell /usr/sbin/nologin motoya-historias
sudo install -d -m 0755 /opt/motoya-historias
# Binario de Node 24 verificado contra el SHA256 oficial, independiente del Node del sistema.
sudo install -m 0755 /ruta/a/node-v24/bin/node /opt/motoya-historias/node
sudo install -m 0644 servidor.mjs medios.mjs /opt/motoya-historias/
sudo install -m 0600 .env.example /etc/motoya-historias.env
sudoedit /etc/motoya-historias.env
sudo install -m 0644 motoya-historias.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now motoya-historias
sudo journalctl -u motoya-historias -n 50
```

`SUPABASE_ANON_KEY` usa la clave publicable y `SUPABASE_SERVICE_ROLE_KEY` la clave secreta moderna de Supabase en `apikey`. No copies esa clave al cliente. Systemd crea `/var/lib/motoya-historias` con modo `0700`. Reservá espacio para las cargas temporales (hasta cuatro cuerpos de 150 MiB más la compresión en curso) y los medios retenidos.

Ejemplo de sitio para Caddy; no agregues `file_server`, compresión de respuestas ni caché en estas rutas. Configurá el proxy con un límite de cuerpo de al menos 150 MiB si ya aplica un límite global, y conservá `Authorization` y `Range`. Evitá registrar cabeceras de autenticación.

```caddyfile
historias.ejemplo.com {
	# Para el cliente web, reemplazar por el origen exacto de la app.
	@web header Origin https://app.ejemplo.com
	header @web {
		Access-Control-Allow-Origin https://app.ejemplo.com
		Access-Control-Allow-Methods "GET, POST, DELETE, OPTIONS"
		Access-Control-Allow-Headers "Authorization, Content-Type, Range"
		+Vary Origin
	}
	@preflight method OPTIONS
	respond @preflight 204
	reverse_proxy 127.0.0.1:8060
}
```

## Pruebas locales

Desde la raíz del repositorio, con Node.js 24, `ffmpeg` y `ffprobe`:

```sh
node --test infra/historias/pruebas.mjs
```

Las pruebas generan sus propios archivos, ejercitan el servidor por HTTP y comprimen con los binarios reales. Usan un Supabase simulado y un directorio temporal; no requieren claves ni una VPS.
