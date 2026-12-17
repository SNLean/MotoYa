#!/bin/sh
# Comando forzado de la clave de respaldo. Nunca ejecutar la entrada del cliente.
set -eu
case "${SSH_ORIGINAL_COMMAND:-}" in
  historias)
    exec /usr/bin/env -i /usr/bin/tar -C /var/lib/motoya-historias \
      --one-file-system --exclude='.carga-*' -cf - .
    ;;
  configuracion)
    exec /usr/bin/env -i /usr/bin/tar -C / -cf - \
      etc/motoya-historias.env etc/systemd/system/motoya-historias.service \
      etc/nginx/sites-available/motoya-landing.conf \
      opt/motoya-historias/servidor.mjs opt/motoya-historias/medios.mjs
    ;;
  *) exit 64 ;;
esac
