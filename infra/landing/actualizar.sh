#!/usr/bin/env bash
# Publica la LANDING de MotoYa (sitio/) desde `main` en motosargentina.com
# (docs/landing.md#publicada-en-motosargentinacom, decisión docs/decisiones/0023).
#
# Lo corre cada 10 minutos motoya-landing-actualizar.timer. Si `main` tiene un commit nuevo:
#   1. baja de GitHub solo la carpeta sitio/ de ese commit (el repositorio es público: no hace
#      falta clave). No se arma nada: la landing es HTML, CSS y JavaScript tal cual;
#   2. comprueba que trae su index.html;
#   3. la publica cambiando el enlace `actual` de una sola vez; si algo falla, sigue la versión de
#      antes y no reintenta ese mismo commit.
# Guarda las últimas versiones publicadas para volver atrás a mano.
#
# Este script y el temporizador no se actualizan solos: si cambian en `main`, se vuelven a
# instalar a mano (docs/landing.md#publicada-en-motosargentinacom).

set -euo pipefail

DIR=${DIR:-/opt/motoya-landing}
SITIO=${SITIO:-/var/www/motoya-landing}
REPO=${REPO:-SNLean/MotoYa}
CONSERVAR=${CONSERVAR:-3}   # versiones publicadas que se guardan
PUBLICADO="$DIR/.publicado" # el commit que está publicado
FALLIDO="$DIR/.fallido"     # el último commit que no se pudo publicar

mkdir -p "$DIR"
cd "$DIR"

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
  echo "main ($corto) ya no se pudo publicar: sigue la versión de antes" >&2
  exit 1
fi

bajada=$(mktemp -d)
trap 'rm -rf "$bajada"' EXIT

fallar() {
  echo "$1: sigue publicada la versión de antes" >&2
  echo "$commit" >"$FALLIDO"
  exit 1
}

echo "main cambió: publico $corto"
# Del archivo de GitHub (MotoYa-<commit>/...) se saca solo sitio/.
curl -fsSL --max-time 300 "https://codeload.github.com/$REPO/tar.gz/$commit" |
  tar -xz --no-same-owner --strip-components=1 -C "$bajada" --wildcards '*/sitio/*' ||
  fallar "no pude bajar sitio/ de $corto"

nuevo="$bajada/sitio"
if [[ ! -s $nuevo/index.html ]] || ! grep -q '<title>MotoYa' "$nuevo/index.html"; then
  fallar "sitio/ de $corto no trae una landing válida"
fi

# Publica de una sola vez: nginx sirve lo que apunta el enlace `actual`.
mkdir -p "$SITIO/versiones"
destino="$SITIO/versiones/$corto"
rm -rf "$destino"
cp -r "$nuevo" "$destino"
chown -R root:root "$destino"
chmod -R u=rwX,go=rX "$destino"
ln -sfn "versiones/$corto" "$SITIO/actual.nuevo"
mv -T "$SITIO/actual.nuevo" "$SITIO/actual"

echo "$commit" >"$PUBLICADO"
rm -f "$FALLIDO"

# Borra las versiones viejas; la publicada es la más nueva, así que nunca se borra.
find "$SITIO/versiones" -mindepth 1 -maxdepth 1 -type d -printf '%T@ %p\n' |
  sort -rn | tail -n +$((CONSERVAR + 1)) | cut -d' ' -f2- | xargs -r rm -rf

echo "publicada main ($corto)"
