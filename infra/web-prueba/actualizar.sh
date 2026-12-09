#!/usr/bin/env bash
# Arma y publica la versión WEB DE PRUEBA de MotoYa desde `main`
# (docs/desarrollo.md#app-web-de-prueba-en-la-vps, decisión docs/decisiones/0021).
#
# Lo corre cada 10 minutos motoya-web-actualizar.timer. Si `main` tiene un commit nuevo:
#   1. baja el código de ese commit desde GitHub (el repositorio es público: no hace falta clave);
#   2. lo arma con `npx expo export -p web` dentro de un contenedor de Node 24, como usuario sin
#      privilegios, sin capacidades y montando solo la carpeta de armado y la caché de npm;
#   3. si salió bien, lo publica cambiando el enlace `actual` de una sola vez; si no, sigue la
#      versión de antes y no reintenta ese mismo commit.
# Nunca toca el `.env`. Guarda las últimas versiones publicadas para volver atrás a mano.
#
# Este script y el temporizador no se actualizan solos: si cambian en `main`, se vuelven a
# instalar a mano (docs/desarrollo.md#app-web-de-prueba-en-la-vps).

set -euo pipefail
exec </dev/null # no lee nada de la entrada: así docker no se come la de quien lo llama

DIR=${DIR:-/opt/motoya-web}
SITIO=${SITIO:-/var/www/motoya-prueba}
REPO=${REPO:-SNLean/MotoYa}
IMAGEN=${IMAGEN:-node:24-slim} # Node 24 con npm 11, como pide el package-lock (docs/desarrollo.md)
CONSERVAR=${CONSERVAR:-3}       # versiones publicadas que se guardan
USUARIO=1000:1000               # el usuario `node` de la imagen, sin privilegios
CONTENEDOR=motoya-web-armado
ARMADO="$DIR/armado"
CACHE="$DIR/cache-npm"
PUBLICADO="$DIR/.publicado" # el commit que está publicado
FALLIDO="$DIR/.fallido"     # el último commit que no se pudo armar

cd "$DIR"

# Una sola pasada a la vez: armar tarda unos minutos y el temporizador corre cada 10.
exec 9>"$DIR/.lock"
flock -n 9 || {
  echo "ya hay otra pasada en curso"
  exit 0
}

commit=$(git ls-remote "https://github.com/$REPO.git" refs/heads/main | cut -f1)
if [[ ! $commit =~ ^[0-9a-f]{40}$ ]]; then
  echo "no pude leer main en GitHub" >&2
  exit 1
fi
corto=${commit:0:7}

if [[ -f $PUBLICADO && $(<"$PUBLICADO") == "$commit" ]]; then
  echo "sin cambios en main ($corto)"
  exit 0
fi
if [[ -f $FALLIDO && $(<"$FALLIDO") == "$commit" ]]; then
  echo "main ($corto) ya no se pudo armar: sigue publicada la versión de antes" >&2
  exit 1
fi

fallar() {
  echo "$1: sigue publicada la versión de antes" >&2
  echo "$commit" >"$FALLIDO"
  docker rm -f "$CONTENEDOR" >/dev/null 2>&1 || true
  rm -rf "$ARMADO"
  exit 1
}

echo "main cambió: armo $corto"
rm -rf "$ARMADO"
mkdir -p "$ARMADO" "$CACHE"
curl -fsSL --max-time 300 "https://codeload.github.com/$REPO/tar.gz/$commit" |
  tar -xz --no-same-owner --strip-components=1 -C "$ARMADO" ||
  fallar "no pude bajar el código de $corto"
chown -R "$USUARIO" "$ARMADO" "$CACHE"

# Las variables EXPO_PUBLIC_* del .env quedan dentro de la página: son públicas por diseño
# (la URL de Supabase y la clave publicable). EXPO_NO_DOTENV evita que se lea otro .env.
docker rm -f "$CONTENEDOR" >/dev/null 2>&1 || true
timeout 25m docker run --rm --name "$CONTENEDOR" \
  --user "$USUARIO" --cap-drop ALL --security-opt no-new-privileges \
  --memory 3g --cpus 2 --pids-limit 1024 \
  --env-file "$DIR/.env" -e EXPO_NO_DOTENV=1 -e EXPO_NO_TELEMETRY=1 -e CI=1 \
  -e HOME=/tmp -e npm_config_cache=/cache \
  -v "$ARMADO:/app" -v "$CACHE:/cache" -w /app \
  "$IMAGEN" \
  sh -c 'npm ci --no-audit --no-fund && npx expo export -p web --output-dir /app/salida-web' ||
  fallar "no se pudo armar $corto"

salida="$ARMADO/salida-web"
if [[ ! -s $salida/index.html ]] || ! grep -q '<div id="root">' "$salida/index.html"; then
  fallar "el armado de $corto no dejó una página válida"
fi

# Publica de una sola vez: nginx sirve lo que apunta el enlace `actual`.
mkdir -p "$SITIO/versiones"
destino="$SITIO/versiones/$corto"
rm -rf "$destino"
cp -r "$salida" "$destino"
chown -R root:root "$destino"
chmod -R u=rwX,go=rX "$destino"
ln -sfn "versiones/$corto" "$SITIO/actual.nuevo"
mv -T "$SITIO/actual.nuevo" "$SITIO/actual"

echo "$commit" >"$PUBLICADO"
rm -f "$FALLIDO"
rm -rf "$ARMADO"

# Borra las versiones viejas; la publicada es la más nueva, así que nunca se borra.
find "$SITIO/versiones" -mindepth 1 -maxdepth 1 -type d -printf '%T@ %p\n' |
  sort -rn | tail -n +$((CONSERVAR + 1)) | cut -d' ' -f2- | xargs -r rm -rf

echo "publicado main ($corto)"
