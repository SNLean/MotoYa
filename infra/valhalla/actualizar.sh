#!/usr/bin/env bash
# Actualiza el servidor de rutas de PRUEBA con los archivos de `main`
# (docs/motoya-maps.md#se-actualiza-solo, decisión docs/decisiones/0020).
#
# Lo corre cada hora motoya-valhalla-actualizar.timer. Si en `main` cambió
# compose.yaml, compose.prueba.yaml o el Caddyfile:
#   1. revisa que los archivos nuevos sean válidos (`docker compose config`);
#   2. los aplica (`docker compose up -d`, y reinicia Caddy si cambió el Caddyfile);
#   3. pide una ruta de prueba: con el token tiene que dar 200, y sin token, 401;
#   4. si algo falla, vuelve a los archivos de antes y no reintenta esos mismos
#      archivos hasta que cambien otra vez en `main`.
# Nunca toca el `.env` ni las calles ya armadas (`datos/`). No anota coordenadas.
#
# Este script y el temporizador no se actualizan solos: si cambian en `main`, se
# vuelven a instalar a mano (docs/motoya-maps.md#se-actualiza-solo).

set -euo pipefail
exec </dev/null # no lee nada de la entrada: así docker no se come la de quien lo llama

DIR=${DIR:-/opt/motoya-valhalla}
URL=${URL:-https://localhost:8443} # Caddy, como lo publica compose.prueba.yaml
ESPERA_MAXIMA=${ESPERA_MAXIMA:-1800} # segundos: armar las calles de cero tarda unos 15 minutos
FUENTE="$DIR/fuente" # copia de `main`, de la que solo se usa infra/valhalla
ANTERIOR="$DIR/.anterior" # los archivos de antes de aplicar, para volver atrás
FALLIDOS="$DIR/.fallidos" # la firma de los últimos archivos de `main` que no anduvieron
ARCHIVOS=(compose.yaml compose.prueba.yaml Caddyfile)

# Un recorrido fijo por el centro de CABA, que no es de nadie.
RUTA='{"locations":[{"lat":-34.6037,"lon":-58.3816},{"lat":-34.5875,"lon":-58.4206}],"costing":"motorcycle"}'

cd "$DIR"

copiar() { # $1: carpeta de la que se copian los archivos
  local f
  for f in "${ARCHIVOS[@]}"; do cp "$1/$f" "$DIR/$f"; done
}

levantar() {
  docker compose up -d --remove-orphans
  # El Caddyfile está montado como archivo: Caddy lo vuelve a leer solo al reiniciar.
  if [[ " ${cambiados[*]} " == *" Caddyfile "* ]]; then docker compose restart caddy; fi
}

estado() { # $1: con o sin token. Imprime el código HTTP (000 si no contesta).
  local token
  if [[ $1 == con ]]; then
    token=$(sed -n 's/^VALHALLA_TOKEN=//p' .env)
    # El token va por un descriptor y no como argumento, para que no se vea en `ps`.
    curl -sk -o /dev/null -w '%{http_code}' -m 20 -H @<(printf 'Authorization: Bearer %s\n' "$token") \
      -H 'Content-Type: application/json' -d "$RUTA" "$URL/route" || true
  else
    curl -sk -o /dev/null -w '%{http_code}' -m 20 \
      -H 'Content-Type: application/json' -d "$RUTA" "$URL/route" || true
  fi
}

contesta() { # Espera hasta ESPERA_MAXIMA segundos a que la ruta conteste como debe.
  local fin=$((SECONDS + ESPERA_MAXIMA)) con=000 sin=000
  while :; do
    con=$(estado con)
    sin=$(estado sin)
    if [[ $con == 200 && $sin == 401 ]]; then
      echo "la ruta de prueba contesta: con token $con, sin token $sin"
      return 0
    fi
    ((SECONDS < fin)) || break
    sleep 15
  done
  echo "la ruta de prueba no contesta como debe: con token $con, sin token $sin" >&2
  return 1
}

git -C "$FUENTE" fetch --quiet --depth 1 origin main
git -C "$FUENTE" reset --quiet --hard FETCH_HEAD
commit=$(git -C "$FUENTE" rev-parse --short HEAD)
nuevos="$FUENTE/infra/valhalla"

cambiados=()
for f in "${ARCHIVOS[@]}"; do
  cmp -s "$nuevos/$f" "$f" || cambiados+=("$f")
done
if ((${#cambiados[@]} == 0)); then
  rm -f "$FALLIDOS"
  echo "sin cambios en main ($commit)"
  exit 0
fi

firma=$(cd "$nuevos" && { cat -- "${ARCHIVOS[@]}" 2>/dev/null || true; } | sha256sum | cut -c1-16)
if [[ -f $FALLIDOS && $(<"$FALLIDOS") == "$firma" ]]; then
  echo "main ($commit) trae los mismos archivos que ya fallaron: sigo con los de antes" >&2
  exit 1
fi

echo "main ($commit) cambió: ${cambiados[*]}"
for f in "${ARCHIVOS[@]}"; do
  if [[ ! -f $nuevos/$f ]]; then
    echo "falta $f en main ($commit): no aplico nada" >&2
    echo "$firma" >"$FALLIDOS"
    exit 1
  fi
done

rm -rf "$ANTERIOR"
mkdir "$ANTERIOR"
for f in "${ARCHIVOS[@]}"; do cp -p "$DIR/$f" "$ANTERIOR/$f"; done
copiar "$nuevos"

if ! docker compose config --quiet; then
  echo "los archivos de main ($commit) no son válidos: vuelvo a los de antes" >&2
  copiar "$ANTERIOR"
  echo "$firma" >"$FALLIDOS"
  exit 1
fi

levantar
if contesta; then
  rm -f "$FALLIDOS"
  echo "actualizado a main ($commit)"
  exit 0
fi

echo "main ($commit) no anduvo: vuelvo a los archivos de antes" >&2
copiar "$ANTERIOR"
echo "$firma" >"$FALLIDOS"
levantar
if contesta; then
  echo "volvió a andar con los archivos de antes" >&2
else
  echo "con los archivos de antes tampoco contesta: hay que mirarlo a mano" >&2
fi
exit 1
