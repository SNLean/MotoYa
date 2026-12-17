# Sugerencias de direcciones

[Photon](https://github.com/komoot/photon/releases/tag/1.3.0) (Apache 2.0) usa el [extracto argentino de GraphHopper](https://download1.graphhopper.com/public/south-america/argentina/index.html), con datos de [OpenStreetMap](https://www.openstreetmap.org/copyright). La app no consulta el servidor de demostración.

1. En Linux crear `motoya-photon` sin inicio de sesión, con directorio `/var/lib/motoya-photon` de su propiedad y modo 0700. Instalar Java 21 o posterior. Copiar `photon-1.3.0.jar` como `/opt/motoya-photon/photon.jar`, propiedad de root. SHA-256 publicado: `a89707c0045e4807b2a1180e132e68e108d998709f48b6c94b98a6e281f571a5`.
2. Descomprimir `photon-db-argentina-1.0-latest.tar.bz2` como ese usuario en `/var/lib/motoya-photon/`. Debe quedar `photon_data/`. Para renovar, extraer aparte y cambiar de directorio con el servicio detenido. Conservar el índice anterior hasta validar el nuevo.
3. Instalar [la unidad](motoya-photon.service) en `/etc/systemd/system`, ejecutar `systemctl daemon-reload` y `systemctl enable --now motoya-photon`. Verificar `http://127.0.0.1:2322/api?q=Obelisco`.
4. Aplicar [nginx](../landing/nginx.conf) tras `nginx -t`. Solo se publica `GET /direcciones?q=...`, limitado a cinco pedidos por segundo por IP, sin registro de acceso ni caché. Probar `https://motosargentina.com/direcciones?q=Obelisco`. Para revertir, restaurar la configuración anterior, validar y recargar nginx y desactivar la unidad sin eliminar el índice.
