# Registro de cambios

Cada entrega suma una entrada arriba de todo: fecha, qué cambió y, si corresponde, qué documentos o decisiones se actualizaron.

## 2026-12-08 — Mapa: aspecto de app de navegación y sin la tarjeta vacía

El dueño pidió que el mapa se viera como el de Waze y mandó una captura de Caballito. Se midieron sus colores y se pasaron a nuestro estilo, sin copiar los dibujos de Waze (sus muñequitos, íconos, botones y logo). Lo de encima sigue con la identidad de MotoYa. Por qué y qué se eligió: [decisión 0017](decisiones/0017-mapa-con-aspecto-de-navegacion.md).

- **Colores del mapa** (`ColoresDelMapa` en `src/constants/theme.ts`):
  - tierra casi blanca, manzanas y edificios gris muy claro, parques y plazas verde menta, agua celeste suave;
  - calles gris claro y avenidas un gris apenas más oscuro, sin borde; autopistas gris oscuro con borde más claro;
  - nombres de calles gris oscuro, barrios gris azulado, plazas verdes y lugares gris;
  - sale `barrio` (la tierra es toda igual), salen `bordeDeCalle`, `bordeDeAvenida` y `nombreSuave`, y entran `flecha`, `nombreDeBarrio`, `nombreDeParque` y `nombreDeLugar`.
- **Estilo** (`src/lib/estilo-del-mapa.ts`):
  - solo las autopistas llevan borde;
  - las avenidas (`primary`, `secondary` y `tertiary`) van en su gris;
  - el pasto (`landcover` de clase `grass`), que es como vienen las plazas de la ciudad, va con el verde de los parques;
  - se dejó de pintar el uso del suelo de los barrios;
  - capas nuevas `flechas-de-mano-unica` (triángulos ▶ ◀ de la letra de los nombres, desde el zoom 15), `nombres-de-lugares` (solo nombre, sin ícono, de las clases de `LUGARES_CON_NOMBRE`, desde el zoom 15) y `nombres-de-parques` (en verde, desde el zoom 15);
  - los nombres de barrios crecen con el zoom;
  - el borde de la ruta usa el blanco del halo, porque las calles ya no son blancas;
  - `deClase` devuelve una expresión, para combinarla con `all`.
- **Sin la tarjeta vacía** (`src/app/(app)/(tabs)/mapa.tsx` y `src/components/mapa/panel-de-paradas.tsx`): el dueño pidió sacar el cartel «¿A dónde vas?» que se veía sin paradas, porque molestaba. La tarjeta aparece recién con la primera parada, y sin ella el mapa no reserva lugar abajo. El aviso de que la ubicación y las paradas pasan por Stadia Maps, que estaba en ese cartel, pasa a la tarjeta con paradas: se ve en cuanto sumás la primera, antes de que salga el pedido de la ruta.
- **Pruebas** (`src/lib/__tests__/estilo-del-mapa.test.ts`):
  - casos nuevos: colores de calles, avenidas y autopistas; solo las autopistas con borde; flechas de mano única; color de cada tipo de nombre; lugares sin ícono y sin comercios; plazas en verde, también como pasto;
  - el borde blanco de la ruta;
  - deja de pedir que no haya puntos de interés.
- **Comprobado** en la web, en modo de prueba, en Caballito y al mismo zoom que la captura de Waze. Se ven las flechas, las plazas en menta, la autopista gris oscuro, los nombres de lugares y plazas, y el mapa libre sin paradas. **Sin comprobar** en el teléfono.
- **Documentación:**
  - [decisión 0017](decisiones/0017-mapa-con-aspecto-de-navegacion.md) (nueva) y su línea en el [índice de decisiones](decisiones/README.md);
  - la [decisión 0016](decisiones/0016-mapa-propio-con-maplibre.md) enlaza a la 0017 donde habla de los colores;
  - [identidad-visual.md](identidad-visual.md#piezas): el mapa nuevo, dónde van los créditos sin paradas, y sale el ejemplo de tono «Mapa sin paradas»;
  - [mapa-y-ubicacion.md](mapa-y-ubicacion.md): la tarjeta aparece con la primera parada, el aviso de Stadia y la pieza del estilo; el botón Iniciar ya no reserva el número 0017;
  - [etapa 3](roadmap/etapa-3-mapa-y-ubicacion.md).

## 2026-12-06 — SGSI: alcance, política y tres registros

Primer PR de [Armar el SGSI](roadmap/armar-el-sgsi.md), hecho a partir de su spec. El punto pasa a `En curso`; la Declaración de Aplicabilidad queda para el segundo PR.

- **Carpeta nueva [sgsi/](sgsi/README.md):**
  - el índice, que explica cada propiedad y sus valores, cómo se evalúan los riesgos, cómo se mantienen los registros y qué falta aprobar;
  - el [alcance](sgsi/alcance.md) y la [política de seguridad](sgsi/politica-de-seguridad.md), con los roles, las reglas básicas y qué hacer ante un incidente. La política queda pendiente de aprobación por la persona responsable de seguridad.
- **Tres registros, con una nota por fila y una tabla de Obsidian (`.base`) cada uno:**
  - **proveedores:** Supabase, AWS, Google, Expo, Apple, GitHub y Anthropic, con sus certificaciones, su región, su contrato y sus cuentas. Los datos salen de las páginas oficiales de cada uno, citadas en cada nota;
  - **datos personales:** 19 datos, con dónde se guardan, quién los ve, para qué, cuánto se guardan y qué proveedores los reciben. Describe lo que la app hace hoy. El teléfono y la patente quedan con una pregunta, porque no tienen una finalidad clara;
  - **riesgos:** 12 amenazas, con probabilidad, impacto, tratamiento, controles del Anexo A y estado, cada una con el punto del roadmap que la trata. La tabla calcula el nivel.
- **`npm run docs:check`** suma la regla `sgsi`: los tipos `proveedor`, `dato-personal` y `riesgo` en su carpeta, sus propiedades y valores, las fechas, los niveles, los controles que existen en el Anexo A, los proveedores registrados y el índice. Está en `scripts/verificar-docs.ts`, con 8 pruebas nuevas en `scripts/__tests__/verificar-docs.test.ts`.
  - La validación de fechas, que ahora comparten las decisiones y los registros, ya no se rompe con un mes inexistente como `2026-13-01`.
  - Un comentario de `estadoEnIndice` que había quedado arriba de otra función vuelve a su lugar.
- **Títulos de las columnas en las tablas de Obsidian:** Obsidian solo usa el `displayName` de una propiedad de las notas si va con el prefijo `note.` (por ejemplo, `note.estado`). Sin él, las tablas de [decisiones](decisiones/decisiones.base) y del [roadmap](roadmap/roadmap.base) mostraban "estado" en vez de "Estado". Se corrigió en esas dos y se usa en las tres nuevas.
- **[Decisión 0018](decisiones/0018-registros-del-sgsi-en-docs.md):** los registros del SGSI son notas con tablas de Obsidian dentro de `docs/`, públicas, con los riesgos escritos al nivel del informe ISO y con roles en vez de personas.
- **`CLAUDE.md`:** pide mantener los registros al día en el mismo cambio y describe la regla nueva del chequeo.
- **Documentos actualizados:**
  - [README.md](README.md): el SGSI en el índice, la regla de mantener los registros y sus tres tablas en *Leerla en Obsidian*;
  - [desarrollo.md](desarrollo.md): qué revisa el chequeo y el cambio en `CLAUDE.md`;
  - [roadmap.md](roadmap.md) y la nota del punto: `En curso`, y la spec con el dato que se sumó al inventario (el id y la fecha de alta de la cuenta) y cómo se escriben los controles de un riesgo aceptado;
  - [Borrar la cuenta](roadmap/borrar-la-cuenta.md) y las etapas [3](roadmap/etapa-3-mapa-y-ubicacion.md) y [4](roadmap/etapa-4-notificaciones-push.md): enlazan los registros que antes solo nombraban.
- **Cómo se probó:** `npm run docs:check`, `npm run lint`, `npm run typecheck` y `npx jest --ci` sin problemas, y las tres tablas probadas en Obsidian con su CLI.

## 2026-12-06 — Spec de "Armar el SGSI"

- **[roadmap/armar-el-sgsi.md](roadmap/armar-el-sgsi.md)** tiene su spec, con `spec: Lista`. Es el primer punto del grupo *SGSI y certificación* con spec, y la primera spec `Lista`. Todavía no se implementa nada: la spec es el pedido.
- **Qué propone:**
  - una carpeta nueva, `docs/sgsi/`, con el alcance, la política de seguridad y un índice;
  - tres registros como tablas de Obsidian Bases, con una nota por fila y un `.base` por registro, como las decisiones y el roadmap:
    - proveedores: Supabase, AWS, Google, Expo, Apple, GitHub y Anthropic (controles 5.19 a 5.23);
    - datos personales: qué dato, dónde se guarda, quién lo ve, para qué, con qué base legal y por cuánto tiempo (ISO/IEC 27701 y control 5.34). También es la fuente de los formularios de privacidad de las tiendas;
    - riesgos: probabilidad, impacto, tratamiento, controles del Anexo A y estado, con un enlace al punto del roadmap que trata cada uno;
  - qué propiedades lleva cada registro y qué valores permite;
  - la Declaración de Aplicabilidad en un segundo PR, como un cuarto registro con los 93 controles;
  - una regla nueva, `sgsi`, en `npm run docs:check`, con sus pruebas: tipos de nota nuevos, valores permitidos, fechas, números de control que existen en el Anexo A y proveedores registrados.
- **Ya decidido:**
  - todo va en `docs/`, aunque el repositorio es público. Los riesgos se escriben al nivel del informe ISO, sin detalles que sirvan para atacar algo que todavía no se arregló;
  - una sola persona es la dirección y la responsable de seguridad: aprueba la política y el tratamiento de los riesgos, y es dueña de todos. Los documentos nombran solo el rol; quién lo ocupa queda fuera del repositorio;
  - el inventario de activos no es un registro aparte: cada nota de proveedor suma sus cuentas, las claves de firma van en la de Expo y la política cubre las computadoras del equipo;
  - las propiedades con varios valores (`datos`, `proveedores` y `controles`) son texto en un renglón, con el detalle en el cuerpo de la nota;
  - un riesgo de nivel 1 o 2 se puede aceptar; uno de 3 o 4 se trata, o se acepta con la razón escrita; uno de 6 o 9 se trata siempre;
  - la Declaración de Aplicabilidad es el cuarto registro, `docs/sgsi/controles/`, con 93 notas, en el segundo PR;
  - los datos personales llevan una propiedad `base-legal`, cuyo valor se decide con el abogado junto con la política de privacidad;
  - el registro incluye a los proveedores que no reciben datos de usuarios, como Anthropic por Claude Code, con `datos: Ninguno`.
- **Preguntas abiertas:** ninguna. Con todas respondidas, quien lleva el proyecto pasó la spec a `Lista`. Ya se puede pedir "implementá `roadmap/armar-el-sgsi.md`".
- **[roadmap.md](roadmap.md), *Specs*:** la lista de qué puntos tienen spec suma este, con la spec lista.
- **Cómo se probó:** lint, typecheck y `npm run docs:check` sin problemas.

## 2026-12-06 — Specs en las notas del roadmap

- **Cómo se trabaja ahora:** cada punto del roadmap puede llevar su spec en la misma nota. Cuando la spec está lista, alcanza con pedir "implementá `roadmap/<nota>.md`".
- **[roadmap.md](roadmap.md), sección nueva *Specs*:** cómo se escribe una spec, sus secciones y cuándo pasa de `Borrador` a `Lista`. Solo quien lleva el proyecto la pasa a `Lista`.
- **Propiedad nueva `spec`** en las notas del roadmap: `Borrador` o `Lista`. Sin la propiedad, el punto no tiene spec.
- **Plantilla nueva:** [plantillas/spec-del-roadmap.md](plantillas/spec-del-roadmap.md), con las siete secciones:
  - *Qué hace*;
  - *Casos*;
  - *Fuera de alcance*;
  - *Datos que toca*;
  - *Controles ISO y ley*;
  - *Cómo se prueba*;
  - *Preguntas abiertas*.
- **Specs en borrador** para los nueve puntos pendientes que terminan en cambios en la app:
  - [etapa 1](roadmap/etapa-1-supabase.md), con una propuesta de orden en seis pasos;
  - etapas [2](roadmap/etapa-2-fotos.md), [3](roadmap/etapa-3-mapa-y-ubicacion.md), [4](roadmap/etapa-4-notificaciones-push.md) y [5](roadmap/etapa-5-tiendas.md);
  - [seguridad por fila (RLS)](roadmap/seguridad-por-fila-rls.md);
  - [política de privacidad](roadmap/politica-de-privacidad-y-consentimiento.md);
  - [pedidos de acceso](roadmap/pedidos-de-acceso-rectificacion-y-supresion.md);
  - [borrar la cuenta](roadmap/borrar-la-cuenta.md).
- **Qué traen las specs:** salen del código, del [modelo de datos](modelo-de-datos.md) y del [informe ISO](informe-normas-iso.md). Lo que falta decidir quedó en *Preguntas abiertas*, a veces con una propuesta. Por ejemplo:
  - el perfil público en una tabla aparte o en una vista;
  - denunciar y bloquear, que piden las tiendas;
  - qué pasa con los mensajes de una cuenta borrada;
  - qué se hace con la patente en las fotos de motos;
  - la edad mínima.
- **[roadmap/roadmap.base](roadmap/roadmap.base):**
  - la columna *Spec* en la vista *Pendiente*;
  - una vista nueva, *Para implementar*, con los puntos que tienen la spec `Lista` y no están hechos.
- **[README.md](README.md), *Leerla en Obsidian*:**
  - las cuatro vistas de la tabla del roadmap;
  - cómo activar el complemento Plantillas para insertar la spec.
- **`CLAUDE.md`:** cómo implementar un punto a partir de su spec:
  - leerla antes de programar;
  - si no está `Lista`, hacer primero las preguntas abiertas;
  - hacer exactamente sus casos y nada de lo que está fuera de alcance;
  - escribir specs nuevas solo como `Borrador`.
- **`npm run docs:check` revisa las specs** (`scripts/verificar-docs.ts`, regla nueva `spec`):
  - `spec` va solo en las notas del roadmap y en la plantilla, y vale `Borrador` o `Lista`;
  - la spec tiene sus siete secciones (lista `SECCIONES_SPEC` al principio del script);
  - una spec `Lista` no tiene ítems en *Preguntas abiertas*.

  Suma 3 pruebas en `scripts/__tests__/verificar-docs.test.ts`. `CLAUDE.md` describe las reglas nuevas.
- **Cómo se probó:**
  - lint, typecheck, las pruebas y `npm run docs:check` sin problemas: las nueve specs y la plantilla cumplen las reglas;
  - con una spec pasada a `Lista` a propósito, el chequeo la frenó en el renglón de *Preguntas abiertas*;
  - la tabla del roadmap no se abrió en Obsidian, porque la CLI no ve los worktrees.
- **Specs y lo que ya avanzó en main:** en la [etapa 3](roadmap/etapa-3-mapa-y-ubicacion.md), la [etapa 4](roadmap/etapa-4-notificaciones-push.md) y la [política de privacidad](roadmap/politica-de-privacidad-y-consentimiento.md), la spec quedó debajo de lo hecho o anotado en main. La de la etapa 3 avisa que es anterior a la pestaña Mapa y que hay que ponerla al día con la [decisión 0016](decisiones/0016-mapa-propio-con-maplibre.md) antes de pasarla a `Lista`.
- **Documentos:** actualizados [desarrollo.md](desarrollo.md) (la fila de `CLAUDE.md` y qué revisa el chequeo) y [README.md](README.md) (*Cómo mantener esta carpeta*).

## 2026-12-06 — Mapa: arreglos de la revisión final

Los arreglos que encontró la revisión final de la pestaña Mapa, que el dueño pidió dejar para este cambio ([lista que había](mapa-y-ubicacion.md#pendiente)). Cada uno tiene su prueba. El botón **Iniciar** sigue en Pendiente, para un PR propio.

- **El toque en el teléfono** (`src/components/mapa/mapa-de-paradas.tsx`, `src/components/mapa/comun.ts`): un toque simple sumaba una parada y mantener apretado no hacía nada, porque el mapa decidía si estaba en el teléfono al cargar el archivo, antes de que Expo definiera `EXPO_DOM_HOST_OS`. Ahora lo pregunta `enElTelefono()` dentro del efecto.
- **La cámara en el teléfono**: Expo manda las propiedades de nuevo en cada render, con listas nuevas aunque sean iguales, y el mapa volvía a encuadrar la ruta cada vez que te movías y rehacía las paradas. Ahora las paradas, la ruta y tu ubicación pasan por `useMismoContenido`, que compara el contenido con `mismoContenido` (`comun.ts`).
- **El encuadre de la ruta**: el margen de la tarjeta y el encuadre iban en dos pasos, y la ruta quedaba cortada cuando la tarjeta crecía al llegar la ruta. Ahora `encuadrar` (`comun.ts`) pone el margen y encuadra en un solo paso, y vuelve a encuadrar si la tarjeta cambia de alto.
- **Los créditos de los datos**: van fijos en el estilo (`CREDITOS` en `src/lib/estilo-del-mapa.ts`: OpenFreeMap, © OpenMapTiles y © OpenStreetMap con el enlace a sus derechos) y en el control del mapa, así se ven también sin conexión, como pide la licencia ODbL. Van justo encima de la tarjeta, donde no los tapa ni ella ni el círculo de la barra. En el teléfono, tocar un enlace lo abre en el navegador del sistema (`onAbrirEnlace` en `comun.ts` y `mapa.tsx`, con `expo-web-browser`, solo páginas `https`): leyendo el código de la vista web de Expo, en el iPhone no pasaba nada y en Android la página se cargaba encima del mapa.
- **Menores:**
  - Dos pedidos de ruta ya no se cruzan cuando llega tu ubicación: `crearTurnos` (`src/lib/ruta.ts`) numera los pedidos y solo vale la respuesta del último (`src/app/(app)/(tabs)/mapa.tsx`).
  - En la web, el doble clic solo acerca el mapa: `crearClicSimple` (`src/lib/clic-simple.ts`, nuevo) espera 300 ms antes de sumar la parada de un clic.
  - La función `calcular-ruta` corta el pedido a Stadia si no termina de contestar en 10 s: `pedirAStadia` en `supabase/functions/calcular-ruta/ruta.ts`, que usa `index.ts`. En el registro de la función, «sin respuesta» en lugar de «sin conexión». Antes de tocarla se comparó la publicada con la del repositorio, con el conector de Supabase, y eran iguales. Con el OK del dueño, Claude la publicó con el conector (versión 6, `verify_jwt` prendido) antes de mezclar este cambio. Lo publicado es igual a estos dos archivos, y la función arranca: llamada sin sesión de usuario, contesta 401.
  - `babel-preset-expo` ~58.0.0 declarado en `devDependencies` de `package.json` (y `package-lock.json`, con npm 11), porque `babel.config.js` lo usa.
  - `src/components/mapa/numero-de-parada.tsx` usa `ThemedText`, deja la variante grande que nadie usaba (el círculo del mapa lo dibuja `mapa-de-paradas.tsx`) y tiene el comentario al día; `panel-de-paradas.tsx` ya no le pasa `chico`.
- **Herramientas:** `.claude/launch.json` suma `web-modo-de-prueba` (puerto 8083, `EXPO_NO_DOTENV=1`), para probar en el navegador de Claude sin una cuenta real.
- **Pruebas:** nuevas `src/components/mapa/__tests__/comun.test.ts` y `src/lib/__tests__/clic-simple.test.ts`; suman casos `estilo-del-mapa.test.ts` (créditos), `ruta.test.ts` (turnos), `supabase/functions/calcular-ruta/__tests__/ruta.test.ts` (pedido, error sin JSON, sin conexión y los dos cortes por tiempo) y `babel.test.ts` (el preset en `package.json`). En total, 19 archivos y 237 pruebas.
- **Comprobado** en la web, en modo de prueba: un clic suma una parada, el doble clic solo acerca, dos clics separados suman dos, los créditos se ven completos encima de la tarjeta y la siguen cuando crece, la lista muestra bien los números y la consola queda sin errores. **Sin comprobar:** todo lo del teléfono, el encuadre con una ruta por las calles y el corte de los 10 s con Stadia de verdad; la lista de qué mirar en el iPhone está en [mapa-y-ubicacion.md](mapa-y-ubicacion.md#pendiente).
- **Documentación:** [mapa-y-ubicacion.md](mapa-y-ubicacion.md) (cómo funciona, piezas, pruebas, publicar la función después de cada cambio, los dos errores arreglados y lo que queda pendiente), [etapa 3](roadmap/etapa-3-mapa-y-ubicacion.md), [desarrollo.md](desarrollo.md) (`babel-preset-expo`, `.claude/launch.json` y `CLAUDE.md`), [identidad-visual.md](identidad-visual.md#piezas) (dónde van los créditos) y `CLAUDE.md` (qué cuidar en el componente DOM y la configuración `web-modo-de-prueba`).

## 2026-12-06 — Pestaña Mapa: mapa propio, varias paradas y ruta en moto

La barra de pestañas suma **Mapa** en el medio, con un círculo más grande que sobresale. Muestra tu ubicación en un mapa propio y siempre claro, deja elegir una o varias paradas en orden (la última es el destino) y traza sola la ruta en moto por las calles. Es el primer paso de la [etapa 3](roadmap/etapa-3-mapa-y-ubicacion.md). Cómo funciona y cómo se configura: [mapa-y-ubicacion.md](mapa-y-ubicacion.md). Por qué así: [decisión 0016](decisiones/0016-mapa-propio-con-maplibre.md).

La primera versión de este cambio usaba Google Maps ([decisión 0015](decisiones/0015-mapa-con-google-maps.md), ahora «Reemplazada por 0016»). Antes de mezclarla se vio que Google no deja mostrar su ruta sobre un mapa que no sea de Google, y el dueño eligió un mapa propio con rutas abiertas, que además se ve en el iPhone con Expo Go. Nada de Google Maps llega a `main`: ni sus dependencias, ni un `app.config.ts`, ni sus variables, ni su secreto. En la primera prueba en el iPhone el mapa se veía muy oscuro, y el dueño pidió que fuera claro y que la ruta se viera por las calles al elegir las paradas: así quedó.

- **Barra de pestañas** (`src/app/(app)/(tabs)/_layout.tsx`): pestaña `mapa` entre Market y Viajes, con su propio botón, `BotonMapa` (`src/components/boton-mapa.tsx`, nuevo): círculo de 56 px con un aro de 4 px del color de la barra, verde y lima cuando estás en el mapa, que se achica al tocarlo.
- **Pantalla** (`src/app/(app)/(tabs)/mapa.tsx`, nueva): pide la ruta sola, 600 ms después del último cambio de paradas o cuando llega tu ubicación por primera vez, nunca porque te muevas, y ofrece *Probar de nuevo* si falla. En modo de prueba las paradas se unen con una línea punteada recta. Oculta con `LogBox.ignoreLogs` solo el aviso «Unable to find the 'DomWebView' view with tag…», un error conocido de Expo 58 ([expo/expo#52503](https://github.com/expo/expo/issues/52503) y [#54028](https://github.com/expo/expo/issues/54028)) que no afecta al mapa. Sus piezas, en `src/components/mapa/` (nuevas):
  - `mapa-de-paradas.tsx`: el mapa, un componente DOM de Expo con MapLibre. Es el mismo archivo en la web y, dentro de una vista web, en el teléfono, también en Expo Go. Se suma una parada manteniendo apretado medio segundo en el teléfono, o con un clic en la web. Los créditos de las calles quedan siempre a la vista.
  - `panel-de-paradas.tsx`: la tarjeta de abajo, con las paradas en orden (subir, bajar, quitar y *Borrar todo*), «Trazando la ruta por las calles…», la distancia y el tiempo, el aviso de que la ruta en moto de Stadia está en prueba y, antes de la primera parada, que la ubicación y las paradas pasan por Stadia Maps.
  - `buscador-de-direcciones.tsx`: buscar una dirección con el buscador del sistema, solo en el teléfono.
  - `numero-de-parada.tsx` y `comun.ts`: el círculo con el número de la lista y lo que comparten la pantalla y el mapa.
- **Estilo del mapa** (`src/lib/estilo-del-mapa.ts`, nuevo): el estilo de MapLibre hecho desde cero sobre las calles de OpenFreeMap (OpenMapTiles). Es siempre claro, aunque el teléfono esté en oscuro, con colores de mapa propios (`ColoresDelMapa` en `src/constants/theme.ts`: tierra clara, agua celeste, parques verdes, calles blancas, avenidas amarillas, autopistas naranjas y trenes) y nombres en castellano cuando OpenStreetMap los tiene. Lleva adentro la línea de la ruta (5 px sobre un borde blanco de 9 px) y tu ubicación.
- **Ubicación** (`src/hooks/use-ubicacion.ts`, nuevo): permiso «mientras usás la app» y seguimiento solo con la pestaña a la vista. Antes del cartel del sistema, la pantalla muestra **Usá tu ubicación** con para qué se usa y que no se guarda.
- **Lógica sin pantalla** (nueva, con pruebas):
  - `src/lib/paradas.ts`: sumar (hasta 10), quitar y mover paradas, y armar los tramos y el encuadre de la ruta (`encuadreDeLaRuta`).
  - `src/lib/direcciones.ts`: buscar una dirección (en la Argentina si no se dice el país) y nombrar un punto («Av. Colón 1234, Córdoba»).
  - `src/lib/ruta.ts`: pide la ruta a la función de Supabase y traduce sus errores. Distingue «no hay camino» de «la función no está publicada o no tiene la clave» por el código que manda la función. `hayRutaPorLasCalles` dice si hay Supabase.
  - `src/lib/toque-largo.ts`: reconoce el toque largo en el mapa del teléfono (medio segundo, con un dedo y sin moverse más de 10 px).
  - `src/lib/formato.ts`: `formatearDistancia` («850 m», «12,3 km»; 999,6 m ya es «1 km») y `formatearDuracion` («25 min», «1 h 20 min»).
- **Función de Supabase `calcular-ruta`** (`supabase/functions/calcular-ruta/`, nueva y publicada): solo atiende a quien tiene sesión, le pide la ruta a Stadia Maps (Valhalla, perfil `motorcycle`, servidores de la Unión Europea) con la clave del secreto `STADIA_MAPS_API_KEY` y devuelve el camino, la distancia y el tiempo. `ruta.ts` revisa el pedido y arma y lee lo de Stadia (la línea viene codificada con 6 decimales; cinco códigos de Valhalla quieren decir que no hay camino). `index.ts` corre en Deno.
- **Íconos** (`src/components/ui/icon.tsx`): `mapa`, `ruta`, `miUbicacion`, `subir` y `bajar`.
- **Dependencias** (con `npx expo install`, `package-lock.json` con npm 11): `maplibre-gl` ^5.24.1 (la 6 carga una parte desde un archivo aparte que el empaquetador de Expo no sirve) y `expo-location` ~58.0.24. La app no lleva ninguna clave del mapa.
- **Configuración:**
  - `app.json`: el complemento de `expo-location` con el texto del permiso, sin «siempre» ni movimiento.
  - `babel.config.js`, nuevo: el preset de Expo para todo, menos para el archivo de MapLibre. En los componentes DOM, el preset pasa también `node_modules` a JavaScript viejo y suma funciones auxiliares arriba de cada archivo. MapLibre arma sus hilos de trabajo copiando sus propias funciones como texto, sin esas auxiliares, y en el iPhone los hilos se caían («Can't find variable: _wrapNativeSuper», `DOM ERROR null` en la terminal) y no se dibujaban las calles. El patrón va como función y no como RegExp porque Expo carga la configuración sin nombre de archivo para armar su caché, y con una RegExp Metro no arrancaba.
  - `tsconfig.json` y `eslint.config.js`: dejan afuera los `index.ts` de `supabase/functions/`, que corren en Deno.
  - `src/types/tipos-de-expo.d.ts`, nuevo: trae los tipos globales de Expo, entre ellos los de los `import` de CSS como el de MapLibre. Sin él, `npm run typecheck` fallaba en CI, donde no está el `expo-env.d.ts` que genera `expo start`.
- **Privacidad** (Ley 25.326, ISO/IEC 27701 y control 5.34): la ubicación, las paradas y la ruta viven solo en memoria, no van al teléfono ni a la base de Supabase. Para la ruta, las coordenadas pasan por Stadia Maps, a través de la función, que no guarda nada y en sus registros solo escribe el código de respuesta; la tarjeta lo avisa antes de la primera parada. OpenFreeMap ve la zona del mapa que se mira. La clave de Stadia queda en el servidor (controles 8.24 y 5.23). La política de privacidad tiene que contarlo ([nota del roadmap](roadmap/politica-de-privacidad-y-consentimiento.md)).
- **Pruebas:** nuevas `src/lib/__tests__/paradas.test.ts`, `direcciones.test.ts`, `ruta.test.ts`, `estilo-del-mapa.test.ts` y `toque-largo.test.ts`, `src/components/mapa/__tests__/babel.test.ts` (la primera de `src/components/`) y `supabase/functions/calcular-ruta/__tests__/ruta.test.ts`; `formato.test.ts` suma distancia y duración. En total, con lo que ya estaba en `main`, 17 archivos y 219 pruebas.
- **Comprobado:** en la web, el círculo del medio que sobresale y pasa a lima, el mapa claro con calles y nombres, paradas con un clic, la ruta por las calles con la función publicada (10,6 km · 11 min), un solo pedido para tres paradas seguidas y, sin conexión, el fondo sin romperse. En el iPhone del dueño con Expo Go, el mapa con sus calles. **Sin comprobar:** en el iPhone, el toque largo, la ruta por las calles y la fluidez en un teléfono de gama media. **Mezclado con arreglos pendientes:** la revisión final de toda la rama encontró que en el teléfono un toque simple suma una parada (el toque largo nunca se activa), que la cámara vuelve a encuadrar la ruta cada vez que te movés y que los créditos pueden quedar tapados, más algunos menores. El dueño pidió mezclar así y hacerlos en el próximo cambio: la lista está en [mapa-y-ubicacion.md](mapa-y-ubicacion.md#pendiente).
- **Documentación:**
  - [mapa-y-ubicacion.md](mapa-y-ubicacion.md), nueva: cómo funciona, piezas, privacidad, los pasos para la cuenta de Stadia, la función de Supabase y Expo, los errores conocidos y, en Pendiente, los arreglos de la revisión final y el botón **Iniciar** que pidió el dueño (recorrido en tiempo real, con el mapa en perspectiva que gira con vos), con el camino acordado. Sumada al [índice](README.md).
  - [Decisión 0016](decisiones/0016-mapa-propio-con-maplibre.md), nueva y aceptada, y la [0015](decisiones/0015-mapa-con-google-maps.md), que queda como «Reemplazada por 0016» para que conste por qué se dejó Google; las dos en [decisiones/README.md](decisiones/README.md) (la 0013 y la 0014 ya estaban tomadas).
  - [validaciones.md](validaciones.md#formatos-de-presentación): la distancia y la duración de una ruta.
  - [producto.md](producto.md): la sección Mapa y la ubicación en Privacidad. [modelo-de-datos.md](modelo-de-datos.md#privacidad): las paradas no se guardan.
  - [arquitectura.md](arquitectura.md): tecnología (MapLibre, OpenFreeMap y Stadia Maps), carpetas, la función `calcular-ruta` y el botón de la barra.
  - [desarrollo.md](desarrollo.md): las dependencias nuevas, el secreto `STADIA_MAPS_API_KEY`, las pruebas de `src/components/mapa` y de `supabase/functions`, y `app.json`, `babel.config.js`, `tsconfig.json` y `eslint.config.js` en la tabla de configuración.
  - [identidad-visual.md](identidad-visual.md): piezas nuevas (botón del mapa, número de parada y mapa siempre claro), su movimiento y dos textos nuevos en el tono.
  - Roadmap: la [etapa 3](roadmap/etapa-3-mapa-y-ubicacion.md) pasa a **En curso**, con la función publicada, y suma los arreglos de la revisión y el botón **Iniciar**; notas nuevas [Proveedores del mapa](roadmap/proveedores-del-mapa.md) (Seguridad técnica, Pendiente: plan, alertas, un límite de pedidos por persona, inventario y respaldo) y [Condiciones del buscador de direcciones](roadmap/condiciones-del-buscador.md) (Ley y tiendas, Pendiente); la de [política de privacidad](roadmap/politica-de-privacidad-y-consentimiento.md) suma la ubicación y los proveedores del mapa. Actualizado [roadmap.md](roadmap.md).
  - `CLAUDE.md`: la pestaña Mapa (mapa propio, Stadia y `babel.config.js`) y las pruebas de `src/components/mapa` y de las funciones de Supabase. `README.md` de la raíz: la sección Mapa y la etapa 3.

## 2026-12-06 — Isla dinámica: el pedido que llevás, en el iPhone

Quien lleva un viaje o un paquete lo ve en la isla dinámica del iPhone y en la pantalla bloqueada, como una Live Activity ([decisión 0014](decisiones/0014-isla-dinamica-con-expo-widgets.md)). Los iPhone sin isla lo muestran solo en la pantalla bloqueada. Queda todo listo para compilar la app de prueba propia, que hace falta para verla: Expo Go no la trae.

- **Isla dinámica:**
  - `src/widgets/viaje-en-curso.tsx`, nuevo: el diseño de la Live Activity `ViajeEnCurso` con las piezas de SwiftUI de `@expo/ui`. Tiene la pantalla bloqueada, la isla cerrada, la compartida y la abierta, con la paleta oscura y el ícono en un círculo lima.
  - `src/lib/viaje-en-curso.ts`, nuevo:
    - `viajeEnCurso` elige el pedido que estás llevando;
    - `datosDeLaIsla` arma lo que se muestra: solo el primer nombre, el destino y el precio;
    - `islaDisponible` y `mostrarEnLaIsla` la prenden, la actualizan o la apagan. Cargan `expo-widgets` con `import()`, solo en iOS y solo si está el módulo nativo, así Expo Go, Android y la web no se caen.
  - `src/hooks/use-viaje-en-la-isla.ts`, nuevo, y el diseño raíz (`src/app/_layout.tsx`) lo llama. La isla aparece al aceptar un pedido y se apaga al terminarlo o al cerrar sesión. Espera a que carguen los datos guardados, para no apagar un viaje que sigue.
  - `src/lib/__tests__/viaje-en-curso.test.ts`, nuevo: seis pruebas, entre ellas una que verifica que el apellido no llega a la isla.
- **Pedidos terminados:**
  - El estado `terminado` (`src/types/models.ts`) y la acción `terminarPedido` (`src/store/app-store.ts`): solo quien lleva el pedido lo termina, y solo si estaba `aceptado`. Tiene prueba nueva en `src/store/__tests__/app-store.test.ts`.
  - En Viajes → Llevar (`src/app/(app)/(tabs)/viajes.tsx`), un pedido aceptado tiene «Abrir chat», ahora secundario, y «Llegamos» o «Lo entregué», que vibra.
  - La etiqueta de estado (`src/components/pedido-card.tsx`) dice «Llegó» o «Entregado».
- **Dependencia:** `expo-widgets` ~58.0.31, con `npx expo install` y npm 11. Sin vulnerabilidades. `expo-dev-client` se instala recién con la primera compilación, porque instalado hace que `npx expo start` deje de abrir Expo Go.
- **Configuración:**
  - `app.json`: el identificador `com.motosargentina.app` en iOS (`bundleIdentifier`) y en Android (`package`), elegido por el dueño a partir del dominio del proyecto ([decisión 0013](decisiones/0013-dominio-motosargentina-com.md)). También el complemento de `expo-widgets`.
  - `eas.json`, nuevo, con los perfiles `development`, `preview` y `production`.
- **Comprobado:**
  - En la web, a 390 px y en oscuro, aceptar un viaje en Viajes → Llevar muestra «Llegamos», y al tocarlo queda «Llegó».
  - La app carga con `expo-widgets` instalado.
  - `npx expo config` arma la extensión (`com.motosargentina.app.ExpoWidgetsTarget`) y `npx expo-doctor` pasa sus 20 revisiones.
  - Lint, tipos, 158 pruebas y `docs:check` pasan.
  - **Falta:** ver la isla en un iPhone, que pide la cuenta paga de Apple Developer para compilar la app de prueba propia.
  - No se guarda ni se manda ningún dato nuevo.
- **Documentación:**
  - [decisión 0014](decisiones/0014-isla-dinamica-con-expo-widgets.md), nueva, y su renglón en [decisiones/README.md](decisiones/README.md).
  - [desarrollo.md](desarrollo.md#app-de-prueba-propia-development-build): sección nueva «App de prueba propia», `expo-widgets` en las dependencias, `eas.json` y el identificador en los archivos de configuración, y el renglón de `CLAUDE.md`.
  - [arquitectura.md](arquitectura.md#interfaz): `expo-widgets`, las carpetas nuevas y cómo se prende la isla.
  - [identidad-visual.md](identidad-visual.md#isla-dinámica): pieza «Isla dinámica», la etiqueta «Llegó» o «Entregado» y la vibración al terminar.
  - [modelo-de-datos.md](modelo-de-datos.md): el estado `terminado` y su regla.
  - [producto.md](producto.md): terminar pedidos y la isla.
  - [Etapa 4](roadmap/etapa-4-notificaciones-push.md) pasa a «En curso», con lo hecho y lo que falta, también en [roadmap.md](roadmap.md).
  - `CLAUDE.md`: los comandos de la app de prueba propia, la regla de no importar `expo-widgets` directo y la regla de los pedidos terminados.

## 2026-12-06 — Dominio motosargentina.com

El proyecto tiene dominio propio. El porqué está en la [decisión 0013](decisiones/0013-dominio-motosargentina-com.md).

- **Dominio:** `motosargentina.com`, registrado el 2026-12-06 en Hostinger, por un año (vence el 2027-12-06).
  - Antes se consultaron 165 nombres `.com` en el registro de Verisign (RDAP).
  - `motoya.com` y `motoya.com.ar` están tomados.
- **Correo:** la casilla `no-reply@motosargentina.com`, en Hostinger, para mandar los mails de la app. Todavía no está cargada en Supabase.
- **Cómo quedó:** comprobado en el registro (RDAP) y en el DNS público:
  - el bloqueo de transferencia está activo;
  - DNSSEC está apagado;
  - el SPF termina en `~all`;
  - el DMARC está en `p=none`;
  - no se encontró DKIM.
- **ISO/IEC 27001 y 27701:** Hostinger es un proveedor nuevo, y el dominio y el correo son activos nuevos (controles 5.9 y 5.19 a 5.22).
  - Lo que falta para protegerlos está en una nota nueva del roadmap, [Dominio y correo protegidos](roadmap/dominio-y-correo-protegidos.md).
  - Este cambio no toca el código de la app.
- **Documentos:**
  - Nuevos: la decisión 0013 y la nota del roadmap.
  - Actualizados:
    - [roadmap.md](roadmap.md) y [decisiones/README.md](decisiones/README.md): los índices;
    - [cuentas-y-login.md](cuentas-y-login.md): la casilla para el SMTP de Supabase, en el paso 5 y en los pendientes.

## 2026-12-06 — Formularios del registro: «¿Tenés moto?» nuevo, animaciones y sugerencias de moto

Los formularios del registro se veían raros, sobre todo «¿Tenés moto?», que se contestaba con dos chips chicos. Ahora la pregunta tiene dos opciones grandes, los pasos y las respuestas se animan según la [identidad visual](identidad-visual.md#movimiento), la marca y el modelo se sugieren y se completan solos, y se arreglaron defectos que se vieron al recorrer el registro en la web.

- **Pieza nueva, Opción** (`src/components/ui/opcion.tsx`): tarjeta grande con ícono, título, una frase y un círculo para marcar. Elegida, el borde y el círculo pasan a verde y aparece el punto. Se achica al tocarla (`usePresion`) y se lee como «radio» en los lectores de pantalla. Ícono nuevo `aPie` (una persona caminando) en `src/components/ui/icon.tsx`.
- **«¿Tenés moto?»** (`src/components/pregunta-moto.tsx`): «Sí, tengo moto» y «Todavía no» como opciones, cada una con lo que pasa si la elegís; el texto de «¡No hay problema!…» pasó a la frase de «Todavía no», sin el signo de exclamación. Los datos de la moto aparecen con una animación y se van con otra. Si se quiere seguir sin contestar aparece «Elegí si tenés moto o todavía no.» (`validarTieneMoto`, nueva en `src/lib/validacion.ts`), en vez de dejar el botón apagado sin explicar por qué: en el registro («Siguiente») y en `completar-perfil` («Guardar y entrar»). `editar-moto`, que tenía la misma pregunta con chips, ahora usa esta pieza.
- **Marca y modelo** (`src/components/moto-form.tsx`): las marcas van en una sola fila que se desliza de costado y llega hasta los bordes de la pantalla; debajo del modelo aparece otra fila con los modelos de la marca elegida. Mientras escribís, las filas muestran lo que coincide y, si queda una sola opción, el campo se completa solo (desde 2 letras y nunca al borrar). La elegida va primera.
  - `src/data/motos.ts`, nuevo: 24 marcas con sus modelos, primero los más patentados según los rankings de ACARA publicados por [La Capital](https://www.lacapital.com.ar/motores/las-ventas-motos-siguen-creciendo-los-modelos-mas-vendidos-del-ano-n10205357.html/amp), [Parabrisas](https://parabrisas.perfil.com/noticias/novedades/la-gilera-smash-fue-la-moto-mas-vendida-de-argentina-en-2025.phtml) e [iProfesional](https://www.iprofesional.com/autos/422036-cuales-son-las-motos-mas-vendidas-en-argentina-2025). Reemplaza la lista `MARCAS_POPULARES`.
  - `src/lib/sugerencias.ts`, nuevo, y sus pruebas en `src/lib/__tests__/sugerencias.test.ts`: `normalizarBusqueda`, `coincide`, `modelosDe`, `sugerir` y `autocompletar`.
  - Los ejemplos de año y patente dicen «Ej.: 2021» y «Ej.: A123BCD», como los demás campos: antes parecían datos ya cargados.
- **Animaciones** (Reanimated, curva que frena al llegar):
  - `src/constants/movimiento.ts`, nuevo: la curva y las animaciones de entrada y salida.
  - Registro (`src/app/(auth)/registro.tsx`): cada paso entra desde la derecha al avanzar y desde la izquierda al volver; la barra del indicador se llena en 250 ms.
  - Los errores de los campos y de la pregunta aparecen con un fundido.
  - Las transiciones de estilo (opciones y barra) no se hacen si el teléfono pide reducir movimiento; las de entrada y salida ya lo respetaban.
- **Defectos arreglados:**
  - El error de un campo seguía en rojo después de corregirlo, hasta tocar el botón. Ahora se borra al editar el campo (`quitarErroresEditados`, nueva en `src/lib/validacion.ts`, con pruebas) en el registro, `completar-perfil`, `ingresar`, `recuperar-contrasena`, `nueva-contrasena` y `editar-moto`.
  - En la web, al enfocar un campo aparecía el contorno naranja del navegador encima del borde. Ahora el foco lo marca solo el borde del campo, que además engorda a 2 px (`src/components/ui/text-field.tsx`), así también se ve con un error.
  - Con un error, el aviso de privacidad del DNI y del teléfono desaparecía. Ahora el error se muestra arriba de la ayuda.
  - En modo oscuro las barras de los pasos pendientes casi no se veían: pasan de `backgroundSelected` a `borderStrong`.
- **Comprobado** en la web a 390 px, en claro y en oscuro: los cuatro pasos del registro, los errores que se borran, las animaciones (duración y curva medidas en el navegador), las sugerencias y el autocompletado («ya» → Yamaha, «xtz 2» → XTZ 250) y «Mi moto». Probado y aprobado por el dueño en un iPhone con Expo Go. No cambia qué datos personales se piden ni dónde se guardan.
- **Documentación:**
  - [identidad-visual.md](identidad-visual.md): piezas nuevas (opción, sugerencias, indicador de pasos), el campo de texto con error y ayuda y el foco de 2 px, el uso de `borderStrong` y `backgroundSelected`, y el movimiento de los pasos, las opciones, lo que aparece por una respuesta y los errores.
  - [validaciones.md](validaciones.md): «¿Tenés moto?», cuándo se borran los errores y una sección nueva sobre las sugerencias de marca y modelo.
  - [producto.md](producto.md) y [arquitectura.md](arquitectura.md): las sugerencias, los archivos nuevos y cómo se anima.
  - `CLAUDE.md` y [desarrollo.md](desarrollo.md#agentes-de-ia): la pieza `opcion`, cómo se anima con Reanimated, `quitarErroresEditados`, `PreguntaMoto` y las sugerencias.
  - [desarrollo.md](desarrollo.md#variables-de-entorno): para probar en el teléfono una rama de una carpeta de `.claude/worktrees/`, hay que copiarle el archivo de variables y arrancar Expo desde esa carpeta; si no, el teléfono sigue viendo `main`.

## 2026-12-06 — Primer proyecto real de Supabase

La app deja de depender solo del modo de prueba: hay un proyecto de Supabase con la tabla `perfiles`, y el `.env.local` de la computadora de desarrollo apunta a él. El detalle está en [cuentas-y-login.md](cuentas-y-login.md#proyecto-actual).

- **Proyecto `MotoYa`** (organización `MotoYa`, región `us-east-1`, plan gratis), configurado desde Claude con el conector de Supabase.
  - Migración `crear_perfiles`: el contenido de `supabase/schemas/perfiles.sql`.
  - Migración `ajustar_permisos`: el proyecto les daba a `anon` y `authenticated` todos los permisos sobre `perfiles`, también `DELETE` y `TRUNCATE`. Se sacaron y quedaron solo `SELECT`, `INSERT` y `UPDATE` para `authenticated`. Además se cerró la función `rls_auto_enable()`, que Supabase crea con RLS automático y que cualquiera podía llamar desde la API.
  - Comprobado con la publishable key y sin sesión: leer `perfiles` y llamar `rls_auto_enable()` responden «permission denied», RLS automático sigue andando y el Security Advisor no muestra avisos.
  - Las cuatro direcciones de regreso, cargadas por Claude en el navegador integrado (un primer intento a mano no había quedado guardado). La cuarta, `exps://*.on.expo.app/**`, porque el túnel de Expo con SDK 58 usa `exps://….on.expo.app` y no `exp://….exp.direct`. La confirmación de mail queda prendida.
  - Supabase Auth no acepta volver a una dirección con IP (salvo `127.0.0.1`), aunque esté en la lista: con Expo Go en la red local (`exp://192.168.…`), Google y los enlaces del mail terminan en `http://localhost:3000`. Para probarlos en Expo Go hay que usar `npx expo start --tunnel` (con SDK 58 no instala nada más); está explicado en el paso 2 de [cuentas-y-login.md](cuentas-y-login.md#2-direcciones-de-regreso).
- **Ingreso con Google:** proyecto `MotoYa` en Google Cloud (ID `motoya-516915`), con la pantalla de permisos en modo de prueba, un usuario de prueba y el cliente web «MotoYa Supabase». Claude lo armó en el navegador integrado y activó Google en Supabase con el Client ID; el Client secret lo pegó a mano el dueño de la cuenta. Comprobado que Supabase manda a Google con ese cliente. El primer ingreso desde el iPhone creó la cuenta pero no volvió a la app (la regla de las IP). Con el túnel y la cuarta dirección, el ingreso salió completo en el iPhone con Expo Go: volvió a la app, pidió completar el perfil y lo guardó en `perfiles` (comprobado en Supabase solo con conteos).
- **PKCE con `S256` en el teléfono** ([decisión 0012](decisiones/0012-webcrypto-con-expo-crypto-para-pkce.md)): en el teléfono no hay `crypto` global, así que supabase-js armaba el verificador del PKCE con `Math.random()` y lo mandaba sin hash (`plain`); se veía en los registros de Supabase.
  - `src/lib/cripto-web.ts`, nuevo: `completarCriptoWeb()` completa `crypto.getRandomValues` y `crypto.subtle.digest` (solo SHA) con `expo-crypto`, sin pisar lo que traiga la plataforma. Deja escrito que `getClaims()` no anda en el teléfono.
  - `src/lib/supabase.ts`: la llama antes de crear el cliente, y ya no pasa la opción `lock` (`processLock`), que supabase-js 2.120 da por vieja.
  - `src/lib/__tests__/cripto-web.test.ts`, nuevo: completa un `crypto` vacío sin pisar uno existente, `getRandomValues` llena el arreglo, el desafío `S256` del ejemplo del RFC 7636, SHA-256 de `abc`, y rechaza lo que no es SHA.
  - `jest.setup.js`: el `expo-crypto` de prueba suma `CryptoDigestAlgorithm`, `digest` y `getRandomValues` con el `crypto` de Node.
  - `CLAUDE.md`: explica `cripto-web.ts`, que en el teléfono no se usa `getClaims()`, y el `expo-crypto` de prueba nuevo.
  - Comprobado en un iPhone con Expo Go: el pedido de Google llega a Supabase con `code_challenge_method=s256` y el ingreso se completa.
- **`supabase/schemas/perfiles.sql`:** antes del `grant` saca todos los permisos de `anon` y `authenticated`, así el archivo deja los mismos permisos en cualquier proyecto. Se corrige el comentario que decía que las tablas nuevas no quedan expuestas solas.
- **Documentación:**
  - [cuentas-y-login.md](cuentas-y-login.md): el paso 1 avisa de la región y explica los permisos y `rls_auto_enable()`. El paso 3 (Google) explica la pantalla de permisos, el modo de prueba y qué hacer si se pierde el secreto. El paso 2 suma `exps://*.on.expo.app/**`, avisa que las direcciones de Expo Go no van en producción, explica el túnel de SDK 58 y ya no dice que hace falta `@expo/ngrok`. Sección nueva *Proyecto actual*, con lo hecho y comprobado. Avisa que cada túnel tiene una dirección nueva y que *Recently opened* de Expo Go guarda la vieja. En *Pendiente*: publicar la app de Google antes del lanzamiento. La tabla de piezas suma `cripto-web.ts`.
  - [arquitectura.md](arquitectura.md) y [desarrollo.md](desarrollo.md): `expo-crypto` también da lo que usa el PKCE, y el `expo-crypto` de prueba de `jest.setup.js` hace SHA y `getRandomValues`.
  - [Decisión 0012](decisiones/0012-webcrypto-con-expo-crypto-para-pkce.md), nueva, sumada a [decisiones/README.md](decisiones/README.md).
  - [desarrollo.md](desarrollo.md#agentes-de-ia): el conector de Supabase de la cuenta de Claude y sus permisos.
  - Roadmap: [Región de Supabase y transferencia internacional](roadmap/region-de-supabase.md) anota que el proyecto está en EE.UU. y los dos caminos antes de cargar datos reales; [Claves de Supabase y verificación en dos pasos](roadmap/claves-y-mfa.md) suma limitar o desconectar el conector. Los dos siguen pendientes. Nota nueva, hecha: [PKCE con S256 en el teléfono](roadmap/pkce-s256.md).

## 2026-12-06 — Identidad visual «El saludo»

MotoYa deja el ícono de ejemplo de Expo y el naranja genérico, y pasa a tener identidad propia: «es de acá, entre pares». Todo junto en una sola entrega, para que la app nunca quede mitad vieja y mitad nueva. El detalle está en [identidad-visual.md](identidad-visual.md) y el porqué en la [decisión 0011](decisiones/0011-identidad-visual-el-saludo.md).

- **Ícono:** la Y de MotoYa dada vuelta, que dibuja el saludo motoquero de dos dedos hacia abajo, en lima sobre verde taller.
  - `scripts/generar-iconos.ts`, nuevo, se corre con `npm run iconos`. Define el dibujo y genera `icon.png`, el frente y el monocromo de Android, la pantalla de carga, el favicon, el ícono de iOS (`assets/expo.icon/icon.json` y `Assets/saludo.svg`) y el SVG de `assets/marca/` (`icono.svg` y `simbolo.svg`).
  - Se borran las piezas del ícono de ejemplo: `assets/expo.icon/Assets/expo-symbol 2.svg`, `assets/expo.icon/Assets/grid.png` y `assets/images/android-icon-background.png`.
  - `app.json`: el fondo del ícono de Android y de la pantalla de carga pasa a verde `#0F6B45`, ya no usa `backgroundImage` y la Y de la pantalla de carga mide 120 en vez de 76.
- **Colores** (`src/constants/theme.ts`): papel de boleta y tinta en claro, asfalto y tiza en oscuro, verde taller para hacer y lima chaleco para mirar.
  - Claves nuevas: `accent`, `onAccent` y `borderStrong`.
  - Los campos de texto y el buscador del Market pasan a tener un borde de 3:1 o más (antes, 1,25:1).
- **Letra:** Archivo, de Omnibus-Type (Buenos Aires), en cinco cortes fijos en `assets/fonts/` con su licencia (`OFL.txt`).
  - Bajados de la descarga oficial de Google Fonts; sus huellas SHA-256 están en [desarrollo.md](desarrollo.md#íconos-y-fuentes).
  - La constante `Fuentes` nombra cada corte. `src/app/_layout.tsx` los carga con `useFonts` antes de sacar la pantalla de carga; si fallan, sigue con la letra del sistema. El tema de navegación usa los mismos cortes.
  - `ThemedText` tiene la escala nueva y un tipo nuevo, `price`, para los precios. Las piezas, las pestañas, los encabezados y los campos dejan `fontWeight` y usan `fontFamily`.
- **Logotipo:** `src/components/logotipo.tsx`, nuevo. «motoya» en minúscula, en Archivo semiexpandida; va en el encabezado del muro y en la bienvenida.
- **Pantallas y piezas:**
  - **Bienvenida:** rediseñada con el ícono, el logotipo grande, la frase, una línea por sección y los botones abajo.
  - **Pestañas:** la activa lleva el ícono sobre una píldora lima, y la barra es más alta para que entre.
  - **Botón:** 46 de alto, con 16 de margen a los costados, y se achica al tocarlo.
  - **Chip:** elegido, se invierte como un cartel pintado, y también se achica al tocarlo.
  - **Estado vacío:** el ícono va en un círculo y el título más grande.
  - **Avatares:** colores de la calle, todos con 6,5:1 o más.
  - **«Buscando moto»:** va en lima.
  - **Botón «Vender» del Market:** pierde la sombra y gana un borde del color del fondo.
- **Movimiento:** `src/hooks/use-presion.ts`, nuevo, es el achique de 120 ms al tocar. El corazón del «me gusta» late una vez al marcarlo. Con «reducir movimiento» activado no se anima.
- **Vibración:** `src/lib/vibracion.ts`, nuevo, con `expo-haptics`: un toque suave al marcar un «me gusta» y uno de éxito al aceptar un pedido. En la web no vibra.
- **Textos:**
  - «Publicar» pasa a «Subilo», en el muro y en el Market.
  - El muro vacío dice «Está tranqui el muro. Contá por dónde anduviste y arrancá la ronda.»
  - Aceptar un pedido dice «Te llevo» si es un viaje y «Lo llevo» si es un paquete.
- **Dependencias:** `expo-haptics` (módulo oficial de Expo, viene en Expo Go) y `@resvg/resvg-js` (solo de desarrollo, licencia MPL-2.0) en `package.json` y `package-lock.json`. El script nuevo `iconos` también va en `package.json`.
- **Pruebas:** 8 nuevas en `scripts/__tests__/generar-iconos.test.ts`.
- **Cómo se probó:** con la versión web en el navegador integrado, en claro y en oscuro:
  - se recorrieron la bienvenida, el registro completo, el muro (con un «me gusta»), el Market y los pedidos para llevar;
  - no hubo errores en la consola;
  - los contrastes se midieron con la fórmula de WCAG 2.1.

  No se probó en un teléfono: falta ver la vibración, la pantalla de carga y el ícono de Android y de iOS.
- **ISO/IEC 27001 y 27701:** las dependencias y las fuentes nuevas quedan registradas, con su origen, su licencia y la huella de cada fuente (control 8.30 y proveedores, 5.19–5.23). Este cambio no junta ni muestra datos personales nuevos.
- **Documentos:**
  - Nuevos: [identidad-visual.md](identidad-visual.md) y la [decisión 0011](decisiones/0011-identidad-visual-el-saludo.md).
  - Actualizados:
    - [arquitectura.md](arquitectura.md): tecnología, estructura de carpetas e interfaz;
    - [desarrollo.md](desarrollo.md): dependencias, la sección nueva *Íconos y fuentes*, `app.json` y `CLAUDE.md`;
    - [README.md](README.md) y [decisiones/README.md](decisiones/README.md): los índices.
  - `CLAUDE.md` suma el comando `npm run iconos`, la carga de fuentes del diseño raíz y las reglas de la identidad visual.

## 2026-12-06 — Diagramas del modelo de datos

- **[modelo-de-datos.md](modelo-de-datos.md), sección nueva *Cómo se relacionan*:** tres diagramas de entidad y relación en Mermaid, uno por área:
  - perfil y publicaciones;
  - amistades y chats;
  - market y pedidos.
- **Qué muestran:** cada entidad de `src/types/models.ts` con sus campos, qué campo guarda el id de otra (`FK`) y cuántos puede haber de cada lado de cada relación.
  - Marcan como **privado** el DNI, el teléfono, el mail y la patente, los datos que nunca pasan a `PerfilPublico`. Así el diagrama también ayuda a identificar los datos personales que guarda la app (control 5.34 de ISO/IEC 27001 y los de privacidad de ISO/IEC 27701).
  - Una tabla corta explica cómo leer las puntas de las líneas.
  - Una nota aclara qué va dentro de otra entidad y qué está hoy en Supabase.
- **Por qué tres diagramas y no uno:** con las nueve entidades juntas, Mermaid las pone en una sola fila de más de 2000 px. GitHub y Obsidian la achican hasta que no se lee. Partido, ninguno pasa de unos 1000 px de ancho.
- **Cómo se probó:** se dibujaron con Mermaid 10 y 11. Ninguno dio error, y no hay etiquetas encimadas entre sí ni sobre las cajas. También se comprobó que el texto del documento es idéntico al que se probó.
- **Documentos:** actualizado [README.md](README.md): el índice dice que `modelo-de-datos.md` tiene los diagramas.

## 2026-12-06 — Revisión automática de la documentación

- **`scripts/verificar-docs.ts`, nuevo**, se corre con `npm run docs:check`. Revisa `docs/` y avisa con archivo y renglón:
  - enlaces relativos rotos y anclas que no coinciden con ningún título (con el formato de GitHub);
  - sintaxis que solo entiende Obsidian fuera del código: `[[…]]`, `![[…]]`, `==…==` y `%%…%%`;
  - frontmatter que no es `clave: valor`, y tipos de nota desconocidos;
  - decisiones con `estado` o `fecha` inválidos, con el número repetido o que no figuran en `decisiones/README.md`;
  - notas del roadmap (`tipo: roadmap`) fuera de `roadmap/`, con propiedades inválidas, con el `orden` repetido o cuyo estado no coincide con el de `roadmap.md`. Se activa sola cuando existan esas notas.
- **Pruebas:** 18 nuevas, en `scripts/__tests__/verificar-docs.test.ts`. Usan documentos armados en memoria y cubren cada regla, en el caso bueno y en los que tienen que fallar.
- **Revisión automática (CI):** `.github/workflows/ci.yml` suma el paso `npm run docs:check`, dentro del mismo job *Lint, tipos y pruebas*. Ese job es el que exige la protección de `main`, así que el chequeo pasa a ser obligatorio sin tocar la protección.
- **`package.json`:**
  - script nuevo `docs:check`;
  - `npm run format` también formatea `scripts/`.
- **[README.md](README.md):** *Cómo mantener esta carpeta* suma el chequeo.
- **Se apoya en la entrega de la CLI de Obsidian.** Esa entrega corrige el único problema que encontró el chequeo en `docs/`: el **Usar `[[Wikilinks]]`** de `README.md`.
- **`CLAUDE.md`:**
  - suma el comando y lo pide cuando cambia `docs/`;
  - aclara que el job del CI no se renombra;
  - explica qué reglas impone el chequeo;
  - indica que las pruebas importan desde `@jest/globals`.
- **Cómo se probó:**
  - lint, typecheck, las 120 pruebas, Prettier y `npm run docs:check`, sin problemas;
  - el chequeo, sobre las ramas de las entregas del diagrama de sesión y del roadmap en notas: solo marca ese `[[Wikilinks]]` viejo. Las 22 notas del roadmap coinciden con su índice, y las anclas con tilde (`#navegación`, `#qué-pasa-al-entrar`) se resuelven;
  - en una copia del roadmap en notas, con un estado cambiado, un `orden` repetido y un enlace mal escrito a propósito, detectó los cuatro problemas y terminó con error.
- **Documentos:** actualizado [desarrollo.md](desarrollo.md): pasos del CI, pruebas, configuración y qué revisa el chequeo, en *Documentación*.

## 2026-12-06 — CLI de Obsidian para consultar la documentación

- **[README.md](README.md), sección *Leerla en Obsidian*:** explica cómo activar la CLI de Obsidian (*Configuración → General → Avanzado → Interfaz de línea de comandos*). Suma tres comandos para revisar la documentación: la tabla de una base, los enlaces rotos y las propiedades de una nota. También aclara el límite: la CLI solo ve la bóveda que Obsidian tiene abierta, no los worktrees de `.claude/`.
- **Enlace roto corregido:** en la misma sección, **Usar `[[Wikilinks]]`**, el nombre de la opción de Obsidian, pasa a ir entre comillas invertidas. Obsidian lo tomaba como enlace interno a una nota "Wikilinks" que no existe. Lo encontró `obsidian unresolved` y era el único enlace roto de `docs/`.
- **`CLAUDE.md`:** si la CLI está disponible, usarla para revisar la documentación como la ve Obsidian. Incluye el mismo límite de los worktrees.
- **Cómo se probó** (con Obsidian 1.15.1):
  - `obsidian version`, `bases`, `base:query` sobre `decisiones.base` (las dos vistas), `unresolved`, `properties` y `search`;
  - el comando anda en PowerShell y en Git Bash.
- **Documentos:** actualizado [desarrollo.md](desarrollo.md), en la sección *Documentación*.

## 2026-12-06 — El roadmap, una nota por punto y tabla en Obsidian

- **Carpeta nueva `docs/roadmap/` con 22 notas**, una por punto: las 6 etapas y los 16 puntos del camino hacia la certificación ISO.
  - Cada nota lleva las propiedades `tipo: roadmap`, `grupo`, `estado` y `orden`:
    - `grupo` puede ser `Etapas`, `Ley y tiendas`, `Seguridad técnica` o `SGSI y certificación`;
    - `estado` puede ser `Hecho`, `En curso` o `Pendiente`;
    - `orden` es la posición dentro del grupo.
  - El texto de cada nota es el que ya estaba en `roadmap.md`. Los puntos con varias partes quedan en una lista.
  - Los tres puntos ISO ya hechos pasan al grupo *Seguridad técnica*.
- **Nuevo [roadmap/roadmap.base](roadmap/roadmap.base)** (Obsidian Bases) con tres vistas: *Por grupo*, *Pendiente* y *Por estado*.
- **[roadmap.md](roadmap.md) pasa a ser el índice para GitHub:**
  - las etapas, en una tabla con enlace y estado;
  - los puntos ISO, en listas con casilla agrupadas como en la base;
  - arriba, cómo se mantiene: si un punto cambia de estado, se actualizan la nota y su renglón; un punto nuevo es una nota nueva.
- **`CLAUDE.md`:**
  - explica cómo se llevan las notas del roadmap y qué propiedades usan;
  - lo que un cambio no pueda cumplir de las normas ISO se anota como nota pendiente;
  - la lista de documentos a mantener al día suma `roadmap/`.
- **Cómo se probó:** un script revisó lo siguiente, sin problemas:
  - el YAML de la base y de las 22 notas;
  - que los valores de `grupo` y `estado` sean los permitidos y que no se repita un `orden` dentro de un grupo;
  - que cada nota aparezca una sola vez en `roadmap.md`, con el mismo estado;
  - los enlaces y las anclas.

  La base no se abrió en Obsidian. Usa la misma estructura que [decisiones.base](decisiones/decisiones.base).
- **Documentos:** actualizados [README.md](README.md) (índice, *Cómo mantener esta carpeta* y *Leerla en Obsidian*) y [desarrollo.md](desarrollo.md) (fila de `CLAUDE.md`).

## 2026-12-06 — Diagrama de los estados de la sesión

- En [arquitectura.md](arquitectura.md#navegación), el esquema de texto de *Navegación* pasa a ser un diagrama `mermaid`. Muestra:
  - los estados de `useSesion` (`src/lib/sesion.ts`);
  - las dos preguntas de `procesar()`: primero la sesión y el enlace de recuperación, después el perfil;
  - los botones que cierran la sesión.
- Se suma una tabla con lo que se ve en cada estado. El esquema anterior solo mostraba `(auth)` y `(app)`. Ahora aparecen también *Completá tu perfil*, *Elegí una contraseña nueva* y *No pudimos entrar*.
- [cuentas-y-login.md](cuentas-y-login.md#qué-pasa-al-entrar) enlaza al diagrama.
- El código no cambia.
- **Cómo se probó:** el diagrama se dibujó con mermaid 10 y 11, sin errores ni etiquetas encimadas.

## 2026-12-06 — Las ramas se borran al mergear el PR

- **Regla nueva:** cada vez que se mergea un PR, se borra su rama.
- **GitHub:** se activó la opción del repositorio *Automatically delete head branches*. Desde ahora GitHub borra sola la rama de cada PR mergeado, también cuando el merge se hace desde la web. Es una opción de GitHub, no un archivo del repositorio.
- **Ramas borradas a mano** (todas mergeadas, se pueden restaurar desde su PR):
  - `claude/happy-shamir-e7005c`, del PR #6;
  - `claude/sacar-glob-7`, del PR #7;
  - `claude/normas-iso`, del PR #8.

  Se borraron en GitHub y en la copia local.
- [desarrollo.md](desarrollo.md) suma la sección *Ramas y pull requests*, con la regla y cómo borrar la copia local.
- `CLAUDE.md` suma la regla, en la parte de comandos.

## 2026-12-06 — Regla principal: cumplir las normas ISO para poder certificar

- **Regla nueva del proyecto:** toda la app tiene que cumplir ISO/IEC 27001:2022 (con la Enmienda 1:2024) e ISO/IEC 27701:2025 para poder certificar. La Ley 25.326 sigue siendo el mínimo que obliga la ley. Cada cambio se revisa contra los controles que le aplican y nunca debilita uno que ya se cumple.
- **Nuevo [informe-normas-iso.md](informe-normas-iso.md):** la investigación del 5 de diciembre sobre las normas ISO de seguridad de la información y la Ley 25.326, que hasta ahora estaba fuera del repositorio.
  - Se sumó tal como se escribió, con un título nuevo y una nota arriba.
  - La nota aclara que su recomendación de dejar la certificación para más adelante ya no rige, y que las dos deudas del código que señala se corrigieron en la decisión 0008.
- **[roadmap.md](roadmap.md)** suma el *Camino hacia la certificación ISO*, con lo hecho y lo pendiente:
  - las obligaciones de la ley y de las tiendas;
  - los controles técnicos;
  - el sistema de gestión (SGSI) y la auditoría.
- `CLAUDE.md` suma la sección *ISO compliance*: la regla, los controles del Anexo A que más pesan para la app y qué hacer cuando un cambio no puede cumplir uno.
- **Documentos:**
  - Decisión nueva: [0010](decisiones/0010-cumplir-iso-27001-y-27701.md).
  - Actualizados [README.md](README.md), que suma la regla y el informe al índice, [decisiones/README.md](decisiones/README.md) y [desarrollo.md](desarrollo.md), en la fila de `CLAUDE.md`.

## 2026-12-06 — Sin `glob` 7: se cierra la alerta de Dependabot que quedaba

- GitHub (Dependabot) seguía marcando `glob` 7.2.3 (alerta 5, GHSA-c6wh-w8c3-cv3g). Llegaba a la cobertura de Jest por `babel-plugin-istanbul` 6.1.1 y `test-exclude` 6. La [decisión 0005](decisiones/0005-overrides-de-dependencias-por-seguridad.md) la había dejado abierta porque forzar `glob` 14 rompía esa herramienta.
- `package.json` suma un override: `test-exclude@<7.0.0` pasa a `^7.0.2`. `test-exclude` 7 se usa igual que la 6 y busca archivos con `glob` 10, que los `overrides` ya llevan a la 14.0.7.
- `package-lock.json`, regenerado con npm 11:
  - se van `glob` 7.2.3 y sus dependencias (`inflight`, `once`, `wrappy`, `fs.realpath`, `path-is-absolute` y dos copias de `minimatch` 3);
  - las copias de `test-exclude` 7.0.2 que traía Jest 30 quedan en una sola.
  - Todo es de desarrollo: la app instalada no cambia.
- **Cómo se probó:**
  - `npm audit` sin vulnerabilidades;
  - lint, typecheck, las pruebas y `npx jest --coverage`;
  - `expo-doctor` (20/20);
  - un archivo pasado directamente por `babel-plugin-istanbul` 6.1.1: instrumenta los de `src/` y deja afuera las pruebas.
- `CLAUDE.md` menciona el override nuevo y la decisión 0009.
- **Documentos:**
  - Decisión nueva: [0009](decisiones/0009-test-exclude-7-sin-glob-7.md).
  - Actualizados [desarrollo.md](desarrollo.md) y [decisiones/README.md](decisiones/README.md).
  - [decisiones/0005](decisiones/0005-overrides-de-dependencias-por-seguridad.md) suma una nota.

## 2026-12-05 — Datos privados y sesión protegidos en el teléfono, DNI fuera de la cuenta

- **El perfil propio ya no se guarda en AsyncStorage.** El DNI, el teléfono, el mail y la patente van al almacenamiento seguro del sistema: Keychain en iOS y Keystore en Android, fuera de las copias de seguridad.
  - En la web van a `sessionStorage`, que se borra al cerrar la pestaña.
  - El resto de los datos de la app sigue en AsyncStorage.
  - Archivo nuevo: `src/lib/almacenamiento.ts`. El store (`src/store/app-store.ts`) lo usa para guardar.
- **La sesión de Supabase se guarda cifrada en el teléfono.** El token de acceso, el de renovación y el verificador de PKCE se cifran con AES-256-GCM (`expo-crypto`) antes de ir a AsyncStorage. La clave se genera una vez y va al almacenamiento seguro.
  - Funciona como el ejemplo de Supabase para Expo, pero con el módulo oficial de Expo en lugar de `aes-js`.
  - Está en `almacenamientoDeSesion` (`src/lib/almacenamiento.ts`), y `src/lib/supabase.ts` lo usa en Android e iOS.
  - En la web la sesión sigue en `localStorage`: no hay almacenamiento seguro y los enlaces del mail se abren en otra pestaña.
  - Si la clave se pierde o lo cifrado está dañado, se borra la sesión y hay que volver a ingresar.
- **Lo guardado por la versión anterior se pasa solo al formato nuevo** al abrir la app: el perfil sale de AsyncStorage y la sesión se cifra, sin perder datos, sin cerrar la sesión y sin cambiar la versión del store.
- **Los datos del registro se borran de la cuenta.** Con el perfil ya creado en `perfiles`, la app borra el DNI, el teléfono y la moto que quedaban en los metadatos de la cuenta de Supabase (`user_metadata.registro`). Funciones: `borrarDatosDeRegistro` en `src/lib/cuenta.ts`, llamada desde `src/lib/sesion.ts`.
  - Para las cuentas viejas que no vuelvan a entrar hay una consulta de limpieza en [cuentas-y-login.md](cuentas-y-login.md).
- **Dependencias nuevas**, con `npx expo install`: `expo-secure-store` (~58.0.3) y `expo-crypto` (~58.0.9, sin complemento).
  - `app.json` suma su complemento con `faceIDPermission: false`, porque la app no usa Face ID.
  - Actualizados `package.json` y `package-lock.json` (npm 11).
- **Pruebas:**
  - `jest.setup.js` suma una versión en memoria de `expo-secure-store` y una de `expo-crypto` que cifra con AES-GCM de verdad (el `crypto` de Node).
  - Nuevo `src/lib/__tests__/almacenamiento.test.ts`: separar y volver a juntar el perfil, descartar uno de otra cuenta, migrar lo guardado antes y verificar que el DNI, el teléfono, el mail, la patente y los tokens no queden legibles en AsyncStorage. También prueba el paso de texto a UTF-8 y una sesión dañada.
  - Los tokens de esas pruebas son textos inventados sin forma de token real: uno con forma de JWT hizo que GitGuardian lo marcara como secreto en el PR.
  - Ese aviso (incidente 42766707 de GitGuardian, en el commit `1f12ff1`) se marcó en el panel de GitGuardian como falso positivo, porque no era un secreto real. No se reescribió la historia de la rama.
- **Cómo se probó:** pruebas automáticas, typecheck, lint y `expo-doctor`, más la versión web en modo de prueba. En la web se verificó que:
  - un perfil guardado con el formato anterior se pasa al nuevo (sale de `localStorage` y va a `sessionStorage`);
  - al recargar, *Mi perfil* muestra los datos privados;
  - al cerrar sesión se borran los dos.
- **Qué no se probó:** en un teléfono (Keychain, Keystore y el cifrado nativo de `expo-crypto`) ni contra un proyecto real de Supabase, que todavía no existe. El cifrado de la sesión solo corre en el teléfono, así que por ahora lo cubren únicamente las pruebas automáticas.
- `CLAUDE.md` describe cómo se guardan el perfil y la sesión, el borrado de los datos del registro y los nuevos mocks de las pruebas.
- **Documentos:**
  - Decisión nueva: [0008](decisiones/0008-perfil-en-almacenamiento-seguro.md).
  - Actualizados [arquitectura.md](arquitectura.md), [cuentas-y-login.md](cuentas-y-login.md), [modelo-de-datos.md](modelo-de-datos.md), [desarrollo.md](desarrollo.md), [decisiones/README.md](decisiones/README.md) y [decisiones/0006](decisiones/0006-cuentas-con-supabase-auth.md), que suma una nota.

## 2026-12-05 — ¿Olvidaste tu contraseña?

- *Ingresar* suma el enlace **¿Olvidaste tu contraseña?** (solo con Supabase configurado: en modo de prueba no hay contraseñas).
- Pantalla nueva `src/app/(auth)/recuperar-contrasena.tsx`: se escribe el mail y Supabase manda un enlace. Responde siempre *"si hay una cuenta con ese mail, te mandamos un enlace"*, exista o no la cuenta; el límite de Supabase por pedidos repetidos a una misma cuenta también se responde así, porque avisarlo revelaría que la cuenta existe. Los demás errores (demasiados pedidos, mail inválido, sin conexión) se muestran en español.
- Pantalla nueva `src/app/nueva-contrasena.tsx` (*Elegí una contraseña nueva*): aparece al volver desde el enlace y no deja entrar a la app hasta guardar la contraseña (8 a 72 caracteres, con letras y números, repetida). *Cancelar* cierra la sesión del enlace y deja la contraseña de antes.
- `src/app/auth-callback.tsx` reconoce el enlace de recuperación (`tipo=recuperar`) y, si no sirve (venció, ya se usó o se abrió en otro dispositivo), muestra *No pudimos abrir el enlace* con *Pedir otro enlace*. Los regresos desde Google y desde el mail de confirmación siguen igual.
- `src/lib/sesion.ts`: estado nuevo `nueva-contrasena`. El aviso `PASSWORD_RECOVERY` de Supabase se escucha desde que se carga el archivo (en la web llega antes de que la app empiece a seguir la sesión) y, hasta elegir la contraseña, la sesión del enlace no carga el perfil ni entra a la app. Nueva `elegirContrasenaNueva`.
- `src/lib/cuenta.ts`: nuevas `pedirRecuperacion`, `errorDeRecuperacion` y `cambiarContrasena`; `direccionDeRegreso` acepta el tipo de regreso; `traducir` se exporta (para las pruebas) y traduce errores nuevos: contraseña igual a la anterior, sesión cerrada, pedido de volver a identificarse y enlace abierto en otro dispositivo (`pkce_code_verifier_not_found`).
- `src/lib/validacion.ts`: nueva `validarContrasenaNueva`; comparte con `validarCuenta` la regla de repetir la contraseña.
- `src/app/_layout.tsx`: guarda nueva para `nueva-contrasena` y **arreglo**: cada `Stack.Protected` lleva `redirectTo` cuando toca *Completá tu perfil* o *Elegí una contraseña nueva*. Sin eso, Expo Router mandaba a `auth-callback` y la navegación se repetía sin fin ("Maximum update depth exceeded"). Apareció al probar la recuperación; por el mismo motivo (Expo Router elige la pantalla libre de nombre más corto, y `auth-callback` es más corto que `completar-perfil`) también afectaba a *Completá tu perfil* (primera vez con Google), que nunca se había probado con Supabase. Con el arreglo, las dos se probaron en la web.
- `src/app/(auth)/_layout.tsx`: título *Recuperar contraseña*.
- Pruebas nuevas: `validarContrasenaNueva`, la respuesta al pedir el mail y las traducciones nuevas.
- **Qué se probó:** lint, tipos y pruebas; en la versión web, en modo de prueba (el enlace no aparece) y contra un servidor que imita a Supabase (armado solo para la prueba, no queda en el proyecto): pedir el mail (mail inválido, límite por cuenta respondido como envío, límite por pedidos mostrado), abrir el enlace hasta *Elegí una contraseña nueva*, contraseñas que no coinciden, contraseña igual a la anterior, guardar y entrar a la app, cuenta sin perfil que sigue a *Completá tu perfil*, *Cancelar*, y enlaces que no sirven (rechazado, vencido y abierto en otro navegador).
- **Qué no se probó:** con un proyecto real de Supabase (el mail de verdad, la plantilla y las direcciones de regreso con `?tipo=recuperar`) ni en el teléfono (Android, iOS ni Expo Go), donde el código se canjea en `auth-callback` y el aviso llega en ese momento.
- Documentos: [cuentas-y-login.md](cuentas-y-login.md) (cómo funciona, piezas del código, qué pasa al entrar, configuración y pendientes), [roadmap.md](roadmap.md), [arquitectura.md](arquitectura.md), [producto.md](producto.md), [validaciones.md](validaciones.md), el `README.md` del proyecto y `CLAUDE.md`. Decisión nueva: [0007](decisiones/0007-recuperar-la-contrasena.md).

## 2026-12-05 — Plantilla de variables de entorno (`.env.example`)

- Nuevo `.env.example` en la raíz: plantilla con `EXPO_PUBLIC_SUPABASE_URL` y `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` vacías y los pasos para usarla. Se copia como `.env.local` y se completa. Con los valores vacíos la app sigue en modo de prueba.
- El comentario de `src/lib/supabase.ts` ya nombraba este archivo, pero no existía: ahora sí.
- Documentos: [cuentas-y-login.md](cuentas-y-login.md) (paso 4 de la configuración), [desarrollo.md](desarrollo.md) (*Variables de entorno* y tabla de configuración) y `CLAUDE.md`.

## 2026-12-05 — Documentación completa y lista para Obsidian

- **Regla nueva:** todo cambio en el proyecto se documenta en `docs/`, sin excepciones (código, configuración, dependencias, CI, herramientas, archivos para agentes de IA y la propia documentación). Está en [README.md](README.md) y en `CLAUDE.md`.
- Nuevo [desarrollo.md](desarrollo.md): versiones de Node y npm, cómo agregar dependencias, variables de entorno, revisión automática, pruebas, archivos de configuración, editor y archivos para agentes de IA. Documenta cosas que ya existían y no estaban escritas (`AGENTS.md`, `.claude/settings.json`, `.vscode/`, el uso de npm 11 para el `package-lock.json`).
- [cuentas-y-login.md](cuentas-y-login.md) suma *Qué pasa al entrar*: cómo se decide qué pantalla ver, de dónde sale el perfil y qué pasa sin conexión o con un DNI repetido.
- Las decisiones (y la plantilla) llevan la fecha y el estado como propiedades al principio del archivo (`tipo`, `estado`, `fecha`) en lugar de viñetas. GitHub las muestra como tabla.
- Nueva [decisiones/decisiones.base](decisiones/decisiones.base): tabla de decisiones en Obsidian, con una vista agrupada por estado.
- `.obsidian/` queda fuera de git.
- Nuevo `.claude/launch.json`: le dice a Claude (app de escritorio) cómo levantar la versión web (`npm run web`, puerto 8081).
- `CLAUDE.md` suma las variables de Supabase, la revisión automática, los `overrides` de dependencias, cómo funciona la sesión (`src/lib/sesion.ts`), qué pasa al subir la versión de los datos guardados, detalles de las pruebas y las reglas de la documentación.
- Documentos: [README.md](README.md) suma *Leerla en Obsidian*, `desarrollo.md` en el índice y la regla de documentar todo; actualizados [decisiones/README.md](decisiones/README.md) y [cuentas-y-login.md](cuentas-y-login.md).

## 2026-12-05 — Revisión automática en GitHub (CI)

- Cada pull request y cada cambio en `main` corre en GitHub Actions la revisión de estilo (`npm run lint`), de tipos (`npm run typecheck`) y las pruebas (`npx jest --ci`). El archivo es `.github/workflows/ci.yml`.
- Corre con Node 24 (npm 11), la misma versión con la que se genera el `package-lock.json`: npm 10 interpreta distinto los `overrides` de `package.json`. *(Detalle agregado después: no había quedado anotado.)*

## 2026-12-05 — Cuentas reales: registro, ingreso con mail y con Google

- Se conecta **Supabase Auth**. Se puede crear una cuenta con mail y contraseña, ingresar con mail y contraseña, o **continuar con Google**.
- El registro pide **nombre completo, DNI, teléfono, mail, contraseña** y **¿tenés moto?** (si tenés: marca, modelo, año y patente), en 4 pasos con validaciones argentinas.
- La primera vez que alguien entra con Google se le pide **completar el perfil** (DNI, teléfono y moto; el nombre viene de Google).
- El perfil se guarda en la tabla `perfiles` de Supabase (`supabase/schemas/perfiles.sql`); cada persona solo puede leer y editar el suyo y un DNI no se puede repetir.
- Pantallas nuevas: ingresar, revisá tu mail, completá tu perfil y regreso desde Google o desde el mail. *Mi perfil* muestra teléfono y mail entre los datos privados.
- El nombre pasa a ser un solo campo (`nombreCompleto`). Los perfiles de prueba guardados antes se descartan.
- Sin Supabase configurado, la app sigue en **modo de prueba** (perfil solo en el teléfono).
- Se probó el registro completo en la versión web en modo de prueba. El ingreso real con Supabase y Google todavía no se probó: falta crear el proyecto (pasos en [cuentas-y-login.md](cuentas-y-login.md)).
- Documentos: nuevo [cuentas-y-login.md](cuentas-y-login.md); actualizados producto, arquitectura, modelo de datos, validaciones y roadmap. Decisión nueva: [0006](decisiones/0006-cuentas-con-supabase-auth.md).

## 2026-12-05 — Alertas de seguridad de dependencias

- GitHub marcó 4 alertas moderadas en `glob` y `minimatch` (librerías para buscar archivos por patrones). Llegan a través de Jest, ESLint y `@expo/fingerprint`; ninguna va dentro de la app instalada en el teléfono.
- Se agregan `overrides` en `package.json` para usar `glob` ^14.0.6 y `minimatch` ^11.0.8. Se cierran 3 de las 4 alertas.
- Queda abierta la de `glob` 7.2.3 (cobertura de Jest): actualizarla rompería la herramienta y el fallo no aplica a esa versión.
- Pruebas, cobertura, typecheck, lint, `@expo/fingerprint` y `expo-doctor` siguen pasando.
- Decisión nueva: [0005](decisiones/0005-overrides-de-dependencias-por-seguridad.md).

## 2026-12-05 — Carpeta de documentación

- Se crea `docs/` con el índice, producto, arquitectura, modelo de datos, validaciones, roadmap, registro de decisiones y este registro de cambios.
- Se agrega `CLAUDE.md` con la guía para trabajar en el código.

## 2026-12-05 — Base de la app (etapa 0)

- App comunitaria con Expo SDK 58, Expo Router y TypeScript, para Android, iOS y web.
- Registro en 3 pasos (nombre, apellido, DNI y moto) con validaciones para formatos argentinos.
- Muro con publicaciones, me gusta, comentarios y reposts.
- Perfiles públicos (sin DNI ni patente) y solicitudes de amistad.
- Marketplace entre personas con búsqueda, categorías y publicación.
- Chats directos y grupos.
- Pedidos de viajes y envíos que acepta quien tiene moto.
- Tema claro y oscuro; pruebas con Jest, ESLint y Prettier.
- Todo funciona con datos de prueba guardados en el teléfono; todavía no hay servidor.
