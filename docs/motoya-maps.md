---
area: Mapa
clase: Guía
---
# MotoYa Maps

Los mapas propios de MotoYa: rutas en moto con Valhalla, calles en un archivo PMTiles, direcciones con Photon, seguimiento en vivo con Supabase y, más adelante, varias entregas con VROOM. Se arman **por etapas**. Las rutas propias tienen un interruptor y Stadia como respaldo; la pestaña Mapa ya consulta Photon directamente. Por qué está armado así: [decisión 0019](decisiones/0019-motoya-maps-por-etapas.md). Cómo se usa el mapa hoy: [mapa-y-ubicacion.md](mapa-y-ubicacion.md).

## Etapas

| Etapa | Qué | Estado |
| --- | --- | --- |
| 1 | Rutas en el Valhalla propio con Stadia de respaldo, y precio sugerido en los pedidos | Código listo y función publicada con el interruptor apagado (2026-12-08). Servidor de prueba instalado y medido solo (2026-12-08). Falta compararlo con Stadia, el servidor en la Unión Europea, las pruebas en la calle y prender el interruptor |
| 2 | Buscador de direcciones con Photon, también en la web | Implementado en Mapa; Photon instalado en la VPS y probado por HTTPS detrás de nginx. Queda validar el flujo en dispositivos y revisar los usos del geocodificador del teléfono |
| 3 | Calles propias en PMTiles | Pendiente |
| 4 | Pedidos en Supabase, con el origen y el destino en coordenadas | Pendiente |
| 5 | Seguimiento en vivo de quien lleva el pedido | Pendiente (necesita su propia decisión) |
| 6 | Asignar cada pedido por el tiempo de llegada | Pendiente |
| 7 | Varias entregas por conductor con VROOM | Pendiente (segunda etapa) |

## Cómo está armado

```mermaid
flowchart LR
  App["App MotoYa<br/>(Mapa y Viajes)"] -->|"sesión de Supabase"| Funcion["Función calcular-ruta<br/>(Supabase)"]
  Funcion -->|"PROVEEDOR_DE_RUTAS=propio<br/>token"| Caddy["Caddy<br/>(HTTPS y token)"]
  Caddy --> Valhalla["Valhalla propio<br/>(datos de la Argentina)"]
  Funcion -->|"respaldo, o el interruptor apagado"| Stadia["Stadia Maps<br/>(Valhalla, UE)"]
  App -->|"calles"| OpenFreeMap["OpenFreeMap<br/>(etapa 3: PMTiles propio)"]
  App -->|"sugerencias de Mapa por HTTPS"| Nginx["nginx<br/>motosargentina.com/direcciones"]
  Nginx --> Photon["Photon propio<br/>(datos de la Argentina)"]
  App -->|"búsqueda manual, nombre del punto y cotización"| Buscador["Geocodificador del teléfono"]
```

- **La app nunca habla con el Valhalla propio:** todo pasa por la función `calcular-ruta`, que tiene las claves y revisa la sesión. Así el servidor propio solo ve la dirección IP de Supabase.
- **El interruptor vive en los secretos de la función.** Cambiarlo no pide publicar otra versión de la app.

## Etapa 1: rutas propias y precio sugerido

### El interruptor

Son secretos de la función `calcular-ruta`, en el panel de Supabase, **Edge Functions → Secrets**:

| Secreto | Valor | Para qué |
| --- | --- | --- |
| `STADIA_MAPS_API_KEY` | La clave de Stadia | Stadia, solo o de respaldo. Ya estaba. |
| `PROVEEDOR_DE_RUTAS` | `stadia` (o nada) o `propio` | El interruptor. |
| `VALHALLA_URL` | `https://` y el dominio del servidor propio | Adónde pedir la ruta propia. |
| `VALHALLA_TOKEN` | El mismo token del `.env` del servidor | El permiso para pasar por Caddy. |

| Interruptor | Qué pasa |
| --- | --- |
| Sin `PROVEEDOR_DE_RUTAS`, o `stadia` | Todo va a Stadia, como antes de esta etapa. |
| `propio` | Primero el Valhalla propio. Si no contesta en 10 s o contesta con error, Stadia. Si dice que no hay camino, la app dice eso, sin preguntarle a Stadia. |
| `propio` sin `VALHALLA_URL` (con `https://`) o sin `VALHALLA_TOKEN`, o un valor que no existe | Sigue con Stadia y lo avisa en los registros de la función. |
| `propio` sin `STADIA_MAPS_API_KEY` | Solo el Valhalla propio, sin respaldo. |

**Para volver atrás** alcanza con borrar `PROVEEDOR_DE_RUTAS` o ponerlo en `stadia`: la función lo lee en cada pedido.

### Servidor de rutas propio

Está descrito en `infra/valhalla/`: `compose.yaml` (Valhalla y Caddy), `Caddyfile` y `.env.example`.

**Lo que hace falta:**

- **Un servidor Linux en la Unión Europea** con Docker y Docker Compose. La app avisa que la ruta se calcula en la Unión Europea (Ley 25.326), así que tiene que estar ahí.
  - **Tamaño:** 4 núcleos, 8 GB de RAM y 40 GB de disco alcanzan con margen. En el [servidor de prueba](#servidor-de-prueba), con un tope de 2 núcleos y 4 GB, armó las calles de la Argentina sin cortarse, y todo ocupa unos 3 GB de disco: 2 GB de datos (el extracto pesa 437 MB) y las dos imágenes. Contestando rutas usa unos 135 MB de memoria.
  - **Acceso:** solo con llave SSH, sin contraseña ni ingreso como `root`, y con el cortafuegos abierto solo en los puertos 22, 80 y 443.
- **Un dominio** que apunte a la IP del servidor, por ejemplo `rutas.motosargentina.com` ([decisión 0013](decisiones/0013-dominio-motosargentina-com.md)).

**Instalación:**

1. Copiar la carpeta `infra/valhalla/` al servidor.
2. Crear el `.env` desde la plantilla, con el dominio y un token al azar:

   ```sh
   cp .env.example .env
   openssl rand -hex 32
   ```

   El token va en `VALHALLA_TOKEN` del `.env` y en el secreto `VALHALLA_TOKEN` de Supabase, nunca en el repositorio.
3. Arrancar:

   ```sh
   docker compose up -d
   ```

   La primera vez, Valhalla baja el extracto de la Argentina de Geofabrik, arma los límites y los husos horarios y después las calles (`docker compose logs -f valhalla`). En el servidor de prueba tardó unos 15 minutos: 4 para bajar el extracto y 10 para armar. Caddy saca solo el certificado HTTPS.
4. Probar desde la PC:
   - **Sin token tiene que dar 401:** `curl -i https://DOMINIO/route`.
   - **Con token, una ruta:** con `curl -X POST` y el encabezado `Authorization: Bearer TOKEN`, el mismo cuerpo que arma `pedidoParaValhalla` en `supabase/functions/calcular-ruta/ruta.ts`. Lo más simple es `npm run rutas:comparar` (ver [Pruebas](#pruebas)).
5. **Revisar los registros de Valhalla:** `docker compose logs valhalla` no tiene que mostrar coordenadas. Si las muestra (por ejemplo, de los pedidos lentos), hay que subir el umbral de `long_request` en `datos/valhalla.json` o apagar ese registro, y anotarlo acá. En el servidor de prueba, después de 14 pedidos, no había ninguna. El `valhalla.json` que arma la imagen 3.9.3 no trae los umbrales de `long_request`, así que en producción hay que volver a mirar después de una semana de uso.
6. Cargar `VALHALLA_URL` y `VALHALLA_TOKEN` en los secretos de Supabase y, recién después, `PROVEEDOR_DE_RUTAS=propio`: primero en el proyecto de desarrollo.

### Servidor de prueba

Desde el 2026-12-08 hay un Valhalla de prueba en una VPS del dueño **en Brasil**, que ya tiene otros proyectos en producción detrás de nginx. Sirve **solo para medir** el Valhalla propio contra Stadia con los recorridos fijos de `npm run rutas:comparar`: puntos elegidos a mano, que no son de nadie.

> [!CAUTION]
> **Nunca va en los secretos de Supabase.** Brasil no es un destino adecuado para la Ley 25.326 ([informe](informe-normas-iso.md#una-base-en-são-paulo-o-en-virginia-es-una-transferencia-internacional)): si la función le mandara el origen y el destino de los pedidos, sería una transferencia internacional sin las cláusulas ni el consentimiento que pide la ley. Para la app real sigue haciendo falta el servidor en la Unión Europea. Lo que falta cerrar de este servidor está en [Servidor de rutas de prueba compartido](roadmap/servidor-de-rutas-de-prueba.md).

**Cómo está armado:** `infra/valhalla/compose.prueba.yaml` se suma a `compose.yaml` y cambia dos cosas.

- **No publica nada hacia Internet.** Caddy escucha solo dentro del servidor, en `127.0.0.1:8443`, con `DOMINIO=localhost` y un certificado de su propia autoridad. nginx y los otros sitios no se tocan, y no hace falta un registro en el DNS.
- **Valhalla tiene topes**, 4 GB de memoria y 2 núcleos, para no frenar a los otros sitios mientras arma las calles.

**Acceso:** por SSH como `root`, que es como se entra a esa VPS. Claude, el agente que lo administra, tiene su propia clave:

- desde el 2026-12-09 es `claude-motoya-vps` (huella `SHA256:kq2/Bv8EEK7VSJiH8RRDLm13wes8yUYeF6pBhIrG2GQ`), guardada en la PC del dueño como `~/.ssh/motoya_vps_claude`, sin contraseña para que el agente la use sin pedirla;
- para sacarle el acceso, alcanza con borrar su línea de `/root/.ssh/authorized_keys`; la clave del dueño y las de los otros proyectos siguen igual;
- en el registro de accesos (`journalctl -u ssh`), cada ingreso aparece con la huella de la clave que se usó, así que se distingue lo que hizo el agente;
- la clave anterior, `claude-motoya-valhalla`, sigue en `authorized_keys`, pero su parte privada no está en la PC del dueño: conviene borrarla ([pendiente](roadmap/servidor-de-rutas-de-prueba.md)).

**La ubicación se comprobó el 2026-12-09:** desde Buenos Aires, la ruta de red sale del país en el salto 8 (3 ms) y entra a un equipo de São Paulo (`sap1`, 31 ms) antes de llegar a la VPS (32 ms).

Lo que todavía no separa está en el [pendiente del roadmap](roadmap/servidor-de-rutas-de-prueba.md).

**Instalación:** los archivos de `infra/valhalla/` van en `/opt/motoya-valhalla`, con un `.env` que solo lee `root`:

```sh
DOMINIO=localhost
VALHALLA_TOKEN=          # openssl rand -hex 32, distinto del de producción
COMPOSE_FILE=compose.yaml:compose.prueba.yaml
```

Con `COMPOSE_FILE`, los comandos de siempre (`docker compose up -d`, `logs`, `down`) ya usan los dos archivos.

**Medir desde la PC:**

1. Abrir el túnel en una terminal aparte, y dejarla abierta mientras se mide:

   ```powershell
   ssh -N -L 8443:127.0.0.1:8443 root@IP-DE-LA-VPS
   ```

2. Traer el certificado raíz de Caddy, una sola vez, a una carpeta fuera del repositorio:

   ```powershell
   ssh root@IP-DE-LA-VPS "cd /opt/motoya-valhalla && docker compose exec -T caddy cat /data/caddy/pki/authorities/local/root.crt" | Set-Content -Encoding ascii "$env:USERPROFILE\caddy-prueba-motoya.crt"
   ```

   Con `Set-Content -Encoding ascii` y no con `>`, que en Windows PowerShell 5.1 lo guarda en UTF-16 y Node no lo puede leer.

3. En la terminal donde se mide, confiar en ese certificado y apuntar al túnel. El token se lee en el servidor, con `grep VALHALLA_TOKEN /opt/motoya-valhalla/.env`:

   ```powershell
   $env:NODE_EXTRA_CA_CERTS = "$env:USERPROFILE\caddy-prueba-motoya.crt"
   ```

   ```powershell
   $env:VALHALLA_URL = 'https://localhost:8443'
   ```

   ```powershell
   $env:VALHALLA_TOKEN = Read-Host 'Token del servidor de prueba'
   ```

4. Con la clave de Stadia también, como en la [comparación con Stadia](#comparación-con-stadia), correr `npm run rutas:comparar`.

Los tiempos de respuesta pasan por el túnel y por la distancia a Brasil: no sirven para comparar con los de producción. Lo que vale de esta medición son las rutas, en distancia y en tiempo.

#### Se actualiza solo

Desde el 2026-12-08, el servidor de prueba toma solo lo que se mezcla en `main` ([decisión 0020](decisiones/0020-servidor-de-prueba-se-actualiza-solo.md)). Cada hora, el temporizador `motoya-valhalla-actualizar.timer` corre `infra/valhalla/actualizar.sh`:

1. Baja `main` a `/opt/motoya-valhalla/fuente`, una copia del repositorio (que es público) de la que solo usa `infra/valhalla/`. Si `compose.yaml`, `compose.prueba.yaml` y el `Caddyfile` son iguales a los del servidor, no hace nada más.
2. Si alguno cambió, copia los tres, revisa que sean válidos con `docker compose config` y los aplica con `docker compose up -d`. Si cambió el `Caddyfile`, también reinicia Caddy, que lo lee solo al arrancar.
3. Pide una ruta fija por el centro de CABA: con el token tiene que dar 200, y sin token, 401. Espera hasta 30 minutos, por si una versión nueva de Valhalla arma las calles de cero.
4. Si los archivos no son válidos o la ruta no contesta como debe, vuelve a los de antes. Además anota la firma de esos archivos en `.fallidos` y no los vuelve a probar hasta que cambien otra vez en `main`. Mientras tanto, cada pasada termina con error.

Nunca toca el `.env` ni las calles ya armadas, y no anota coordenadas. Lo que hace queda en el registro del sistema.

> [!IMPORTANT]
> **Quien puede mezclar en `main` puede hacer correr cualquier cosa como `root` en esa VPS:** un `compose.yaml` puede montar cualquier carpeta del servidor, también las de los otros proyectos. Los cambios de `infra/valhalla/` se revisan como cambios del servidor ([pendiente del roadmap](roadmap/servidor-de-rutas-de-prueba.md)).

**Instalarlo**, una vez, en la VPS:

```sh
cd /opt/motoya-valhalla
git clone --depth 1 --filter=blob:none --sparse https://github.com/SNLean/MotoYa.git fuente
git -C fuente sparse-checkout set infra/valhalla
install -m 700 fuente/infra/valhalla/actualizar.sh actualizar.sh
install -m 644 fuente/infra/valhalla/motoya-valhalla-actualizar.* /etc/systemd/system/
systemctl daemon-reload && systemctl enable --now motoya-valhalla-actualizar.timer
```

El script y el temporizador no se actualizan solos. Si cambian en `main`, se repiten las tres últimas líneas: la copia de `fuente` ya queda al día con la siguiente pasada.

**Mirarlo:**

```sh
systemctl list-timers motoya-valhalla-actualizar.timer   # cuándo corre la próxima vez
journalctl -u motoya-valhalla-actualizar --since today    # qué hizo
systemctl start motoya-valhalla-actualizar.service        # correrlo ahora
systemctl disable --now motoya-valhalla-actualizar.timer  # pausarlo
```

Si una pasada falló por algo del servidor y no por los archivos, por ejemplo porque Docker estaba caído, hay que borrar `/opt/motoya-valhalla/.fallidos` para que los vuelva a probar.

**Probado el 2026-12-08** en el servidor:

- sin cambios, no hizo nada;
- con `compose.prueba.yaml` y el `Caddyfile` cambiados a mano, los volvió a dejar como en `main` y reinició Caddy, en 18 segundos;
- con la ruta sin contestar (un puerto equivocado a propósito), volvió a los archivos de antes y en la pasada siguiente no los volvió a probar;
- con archivos no válidos, no aplicó nada.

**Apagarlo**, cuando esté el servidor en la Unión Europea:

```sh
systemctl disable --now motoya-valhalla-actualizar.timer && rm /etc/systemd/system/motoya-valhalla-actualizar.* && systemctl daemon-reload
cd /opt/motoya-valhalla && docker compose down -v --rmi all && cd / && rm -rf /opt/motoya-valhalla
```

### Operación

- **Actualizar los datos de OpenStreetMap, una vez por semana:**
  1. `docker compose down`;
  2. borrar la carpeta `datos/`;
  3. `docker compose up -d`.

  Valhalla vuelve a bajar el extracto y a armar las calles. Mientras tanto, la función usa Stadia de respaldo, así que la app no se corta. Sin el respaldo de Stadia, hacerlo en un horario de poco uso.
- **Actualizar las versiones de Valhalla y Caddy:**
  - cambiar la etiqueta en `compose.yaml` en un PR, con su entrada en el registro de cambios;
  - probar en el servidor de desarrollo;
  - después, `docker compose pull` y `docker compose up -d`.

  Mirar las novedades de seguridad de las dos una vez por mes, junto con los parches del sistema (control 8.8).
- **Mirar si anda:**
  - **Supabase:** en los registros de la función, cada pedido deja una línea como `calcular-ruta: ruta (propio 200 en 230 ms)`. Muchos `propio sin respuesta` o `propio 5xx` seguidos de `stadia 200` quieren decir que el servidor propio está caído y el respaldo lo está cubriendo.
  - **El servidor:** Caddy anota cada pedido (fecha, estado, tiempo), sin los cuerpos y con el encabezado `Authorization` tapado. Docker guarda como mucho 3 archivos de 10 MB por servicio.
- **Si algo sale mal:** `PROVEEDOR_DE_RUTAS=stadia` vuelve todo a como estaba, sin tocar la app. Después se sigue el [procedimiento de incidentes](roadmap/procedimiento-de-incidentes.md).
- **Copias de seguridad:** no hacen falta para los datos, que se vuelven a armar desde OpenStreetMap. Sí se guardan `compose.yaml`, `Caddyfile` (en el repositorio) y el token (en los secretos de Supabase y en el gestor de contraseñas del dueño).

### Cotización

El precio sugerido lo calcula la función `calcular-ruta` con la distancia y el tiempo de la ruta de Valhalla (`supabase/functions/calcular-ruta/cotizacion.ts`):

```text
precio = bajada + kilómetros × precio por km + minutos × precio por minuto
```

Se redondea hacia arriba a la centena y nunca baja del mínimo. Cuenta los minutos además de los kilómetros: a igual distancia, una ruta lenta ocupa más tiempo de quien maneja.

| Parte de la tarifa | Valor inicial |
| --- | --- |
| Bajada | $ 1.500 |
| Por kilómetro | $ 450 |
| Por minuto | $ 60 |
| Mínimo | $ 2.500 |
| Redondeo | a $ 100 |

> [!IMPORTANT]
> **Son valores para probar, no precios de mercado.** El dueño los fija antes de abrir la app y los revisa cuando cambian los precios. Se cambian en `TARIFA`, con la prueba de `__tests__/cotizacion.test.ts`, y se vuelve a publicar la función. La app no cambia.

**En la app:**

- en **Viajes → Pedir**, *Calcular precio sugerido* busca el «Desde» y el «Hasta» con el buscador del teléfono, pide la ruta y pone el precio en «¿Cuánto ofrecés?»;
- abajo dice de dónde sale: «Sugerido: $ 4.800, por 12,3 km y 25 min en moto. Podés ofrecer otro precio.»;
- el botón se apaga mientras falte el origen o el destino;
- si se edita el origen o el destino, el aviso del precio se va y una respuesta que estaba en camino ya no cambia el precio;
- antes de tocarlo, el aviso dice adónde van el origen y el destino.

No aparece en la web porque la cotización sigue usando el geocodificador del teléfono, ni en modo de prueba porque ahí no hay ruta por las calles. Lo hacen `src/lib/precio-sugerido.ts` y `src/components/sugerir-precio.tsx`.

## Pruebas

### Automáticas

Corren con `npm test` y en la revisión automática (CI):

- `supabase/functions/calcular-ruta/__tests__/ruta.test.ts`:
  - el interruptor, con todas sus combinaciones;
  - el Valhalla propio solo por HTTPS y con token;
  - el respaldo cuando el propio falla o no contesta;
  - que «no hay camino» no le pregunta a nadie más;
  - la respuesta con el proveedor y el precio;
  - la línea de registro sin coordenadas.
- `supabase/functions/calcular-ruta/__tests__/cotizacion.test.ts`: la cuenta del precio, el redondeo y el mínimo.
- `src/lib/__tests__/precio-sugerido.test.ts`: las direcciones que no se encuentran, el buscador sin conexión, «no hay camino» y la función de antes sin precio.
- `src/lib/__tests__/ruta.test.ts`: a quién nombra la hoja como autor de la ruta.
- `scripts/__tests__/comparar-rutas.test.ts`: los recorridos (en CABA y el GBA), los percentiles y el informe.

### Comparación con Stadia

`npm run rutas:comparar` (`scripts/comparar-rutas.ts`) pide los 12 recorridos fijos a cada proveedor configurado, de a uno, con el mismo código de la función. Da una tabla en Markdown, con la distancia, el tiempo y cuánto tardó cada respuesta, y un resumen:

- tiempos de respuesta (p50 y p95) y fallas por proveedor;
- cuánto se aleja la ruta propia de la de Stadia, en distancia y en tiempo (mediana y máxima).

Las claves van solo en la sesión de la terminal, nunca en un archivo. `Read-Host` no queda en el historial de PowerShell:

```powershell
$env:STADIA_MAPS_API_KEY = Read-Host 'Clave de Stadia'
```

```powershell
$env:VALHALLA_URL = 'https://rutas.motosargentina.com'
```

```powershell
$env:VALHALLA_TOKEN = Read-Host 'Token del servidor de rutas'
```

```powershell
npm run rutas:comparar
```

Con una sola de las dos configuraciones, mide solo ese proveedor. Pegar el informe en el [registro de mediciones](#registro-de-mediciones), con la fecha. Los tiempos se miden desde la PC; los de la app real salen de los registros de la función.

**Prueba hecha el 2026-12-08** contra el Valhalla público de FOSSGIS (`valhalla1.openstreetmap.de`), solo para confirmar que el pedido y la lectura de la respuesta andan con un Valhalla común: los 12 recorridos dieron ruta en moto, con p50 de 272 ms y p95 de 1346 ms desde la PC. Ese servidor no es para usar en la app.

### Pruebas en la calle (CABA y GBA)

> [!WARNING]
> **Nunca tocar el teléfono manejando.** Las anota quien va de acompañante, o quien maneja con el teléfono en el soporte y solo al llegar.

**Cómo se hacen:**

- Se usan los 12 recorridos de `scripts/comparar-rutas.ts`, en dos horarios: hora pico (8 a 10 o 17 a 20) y hora tranquila.
- En cada viaje, se anota:
  - el tiempo y la distancia que da la app al tocar *Ir hacia*;
  - el precio sugerido de ese recorrido;
  - el tiempo real de puerta a puerta;
  - la distancia real (del cuentakilómetros o de una app que grabe el recorrido).
- Se anota también si la ruta mandó por un lugar donde la moto no puede ir (por ejemplo, un carril exclusivo o un camino cerrado) o si dio una vuelta innecesaria.

**Métricas y objetivos.** Los objetivos son propuestas para revisar con las primeras mediciones.

| Métrica | Cómo se mide | Objetivo |
| --- | --- | --- |
| Error del tiempo de llegada | \|tiempo real − tiempo de la app\| ÷ tiempo real, promedio (MAPE) | Hasta 20 % en hora tranquila. En hora pico se anota aparte, porque Valhalla no mira el tráfico. |
| Error de la distancia | \|distancia real − distancia de la app\| ÷ distancia real | Hasta 10 % |
| Rutas imposibles en moto | Tramos prohibidos o cerrados en los 24 viajes | Ninguno |
| Parecido con Stadia | `npm run rutas:comparar`: diferencia de tiempo y de distancia | Mediana hasta 10 %, ninguna por encima de 25 % |
| Tiempo de respuesta | Registros de la función (`calcular-ruta: ruta (propio 200 en … ms)`) durante una semana | p95 del propio menor o igual que el de Stadia |
| Respaldo | Pedidos que terminaron en Stadia ÷ pedidos con `propio` | Menos del 1 % fuera de las actualizaciones |
| Consumo del Mapa | Datos móviles del teléfono en 10 minutos de mapa | Se anota; se compara con la etapa 3 (calles propias) |
| Consumo del seguimiento | Batería y datos por hora con el seguimiento prendido | Se mide en la etapa 5 |

**El interruptor pasa a `propio` en producción** cuando la comparación y las pruebas en la calle cumplen los objetivos de la tabla, y el servidor propio estuvo una semana prendido en desarrollo sin caerse.

### Registro de mediciones

Cada medición suma una fila, con la fecha y un enlace al informe completo si hace falta.

| Fecha | Qué | Resultado |
| --- | --- | --- |
| 2026-12-08 | Comparación contra el Valhalla público de FOSSGIS (solo para probar el formato) | 12 de 12 rutas en moto; p50 272 ms, p95 1346 ms desde la PC |
| 2026-12-08 | [Servidor de prueba](#servidor-de-prueba) (VPS en Brasil, por un túnel SSH), solo el propio, sin Stadia | 12 de 12 rutas en moto; p50 77 ms, p95 295 ms desde la PC (no se comparan con producción). Sin token, 401; con token, solo contesta `/route`. |

## Licencias y créditos

| Pieza | Licencia | Qué pide | Cómo se cumple |
| --- | --- | --- | --- |
| Datos de OpenStreetMap (calles, rutas y direcciones) | ODbL 1.0 | Nombrar a OpenStreetMap donde se muestran. Si se publica una base modificada, compartirla con la misma licencia. | «© OpenStreetMap» en los créditos del mapa ([decisión 0018](decisiones/0018-hoja-de-abajo-y-un-solo-destino.md), con su [desvío pendiente](roadmap/creditos-del-mapa.md)) y en las sugerencias de Photon. Las rutas y las calles dibujadas son obras hechas con los datos: alcanza con el crédito. No se modifican los datos. |
| Extractos de Geofabrik | ODbL 1.0 (los mismos datos) | Lo mismo que OpenStreetMap | Lo mismo |
| Esquema OpenMapTiles (calles de OpenFreeMap y, en la etapa 3, de Planetiler) | CC BY 4.0 | Nombrar a OpenMapTiles | «© OpenMapTiles» en los créditos del mapa |
| Valhalla | MIT | Mantener su aviso en las copias del programa | Se usa la imagen oficial, sin modificarla ni distribuirla |
| Caddy | Apache 2.0 | Mantener su aviso y su licencia si se distribuye | Imagen oficial, sin distribuirla |
| MapLibre GL JS | BSD 3 | Mostrar su aviso en la app publicada | Pendiente: [avisos de licencias](roadmap/avisos-de-licencias.md) |
| Letras del mapa (Noto Sans, de OpenFreeMap) | OFL 1.1 | Nada mientras no se vendan las letras solas | — |
| Stadia Maps | Condiciones comerciales de Stadia | Las de su plan | [Proveedores del mapa](roadmap/proveedores-del-mapa.md) |
| Etapas 2, 3 y 7: Photon, Planetiler, `pmtiles` y VROOM | Apache 2.0, Apache 2.0, BSD 3 y BSD 2 | Avisos de licencia; `pmtiles` va dentro de la app | Se revisa en el PR de cada etapa y se suma a los [avisos de licencias](roadmap/avisos-de-licencias.md) |

Las rutas y las sugerencias de Mapa no usan las API de Google Maps. Queda revisar las [condiciones del buscador](roadmap/condiciones-del-buscador.md) para los usos que todavía dependen del geocodificador del sistema.

## Etapa 2: buscador con Photon

- **Servidor:** Photon 1.3.0 (Apache 2.0) con el índice de OpenStreetMap de la Argentina, instalado como servicio `motoya-photon` en la VPS. Escucha en `127.0.0.1:2322`; nginx publica `GET /direcciones` por HTTPS, con cinco pedidos por segundo por IP, sin registro de acceso ni caché. Ver [instalación, renovación del índice y reversión](../infra/photon/README.md).
- **Prueba del servidor:** la consulta pública [Obelisco](https://motosargentina.com/direcciones?q=Obelisco) devolvió GeoJSON de Argentina. [Con la zona aproximada de Buenos Aires](https://motosargentina.com/direcciones?q=Obelisco&lat=-34.6&lon=-58.4), nginx respondió HTTP 200 con seis resultados, el de Buenos Aires primero, CORS habilitado y `Cache-Control: no-store`.
- **En la app:** [las sugerencias](../src/lib/sugerencias-mapa.ts) usan esa URL en iOS, Android y la web. Con GPS se envía una zona redondeada a un decimal y se ordena por distancia en el dispositivo; escribir la localidad después de una coma desactiva el sesgo local. La lista acredita a OpenStreetMap y avisa qué recibe el servidor.
- **Respaldo:** si faltan sugerencias o falla la consulta, **Buscar** en el teléfono puede usar el geocodificador del sistema; en la web se puede elegir un punto del mapa. El geocodificador del teléfono sigue poniendo nombre a los puntos elegidos y buscando direcciones para la cotización de viajes y envíos. Photon no habilita la cotización en la web.
- **Pendiente:** comprobar el flujo completo en el teléfono y la web ([qué probar](mapa-y-ubicacion.md#pendiente)) y revisar las [condiciones del geocodificador del teléfono](roadmap/condiciones-del-buscador.md).

## Próximas etapas

### Etapa 3: calles propias en PMTiles

- **El archivo:** Planetiler arma un archivo PMTiles de la Argentina con el esquema OpenMapTiles, y se sirve desde un almacenamiento con HTTPS, por ejemplo Supabase Storage o el mismo Caddy.
- **En la app:** `estiloDelMapa` recibe la dirección del archivo y la de las letras. El componente DOM registra el protocolo `pmtiles` (con la librería `pmtiles`, BSD 3, que se instala con `npx expo install`). Sin la variable, sigue OpenFreeMap.
- **Lo que hay que medir:** los datos del teléfono y el tiempo hasta ver las calles, contra OpenFreeMap.

### Etapa 4: pedidos en Supabase

- **Las tablas:** `pedidos` con el origen y el destino en coordenadas, además del texto, y el precio sugerido que calculó el servidor. Lleva seguridad por fila: quien pide ve su pedido y los conductores ven los que están `buscando`.
- **Antes:** la [región de Supabase](roadmap/region-de-supabase.md) y la [seguridad por fila](roadmap/seguridad-por-fila-rls.md).
- **En el formulario:** el origen y el destino se eligen en el mapa o con el buscador, y el precio sugerido se vuelve a calcular en el servidor al crear el pedido.

### Etapa 5: seguimiento en vivo

- **Necesita su propia decisión** (cambia la 0016). La propuesta:
  - **Cómo viaja la posición:** quien lleva un pedido `aceptado` manda su posición por un canal privado de Realtime de ese pedido (*Broadcast*, que Supabase no guarda), cada 5 a 10 s.
  - **Quién la ve:** solo quien pidió, mientras el pedido está en curso.
  - **Seguridad:** las reglas de `realtime.messages` dejan entrar al canal solo a quien pide y a quien lleva el pedido.
  - **Lo que se guarda:** nada del recorrido.
- **Lo que pide:**
  - el permiso de ubicación «siempre» (o una notificación fija en Android) para seguir con la app en segundo plano, con la app de prueba propia;
  - consentimiento explícito;
  - la política de privacidad;
  - la región de Supabase resuelta antes de usarlo con datos reales.
- **Lo que hay que medir:** batería y datos por hora.

### Etapa 6: asignar por tiempo de llegada

- **Qué:** cuando se crea un pedido, la función calcula con la matriz de Valhalla (`sources_to_targets`, perfil de moto) cuánto tarda cada conductor disponible cerca en llegar al origen.
- **El orden:** el pedido se ofrece primero a los que llegan antes, de a pocos y por un rato. Si nadie lo toma, se abre a todos, como hoy.
- **Lo que pide:**
  - que quien quiera llevar pedidos comparta su posición mientras está «disponible»: aproximada y sin historial, con su propia regla de privacidad (va en la decisión de la etapa 5);
  - la versión de la matriz de Valhalla: las nuevas devuelven `sources_to_targets` como una lista plana por fila, no como una tabla.

### Etapa 7: varias entregas con VROOM (segunda etapa)

- **Qué:** VROOM (BSD 2), con Valhalla como motor de rutas, en el mismo servidor. Reparte varios paquetes entre los conductores disponibles y ordena las paradas de cada uno, con ventanas horarias.
- **Lo que pide:** las paradas intermedias en la app ([mapa-y-ubicacion.md](mapa-y-ubicacion.md#pendiente)) y un pedido con varias entregas.
