# MotoYa

App comunitaria para Android e iOS, para quienes andan en moto y para quienes todavía no.

> **Beta en preparación.** Con Supabase configurado, las cuentas, el muro, Market y los chats comparten datos reales según los permisos de cada cuenta. Los datos del modo de prueba local no se transfieren. [Documentación](docs/README.md) · [Mapa del código](docs/codigo/indice.md) · [Estado por entorno](docs/operacion/estado.md).

## Qué incluye

| Sección | Qué se puede hacer |
| --- | --- |
| **Registro e ingreso** | Crear cuenta con nombre completo, DNI, teléfono, mail, contraseña y si tenés moto (marca, modelo, año y patente), o entrar con Google. Recuperar la contraseña por mail. DNI, teléfono, mail y patente son privados. |
| **Inicio** | Muro, Historias de amigos, comentarios, citas, reposts, Guardados y notificaciones. |
| **Perfiles** | Ver el perfil de cualquier persona, sus publicaciones y su moto. Agregar amigos o mandarle un mensaje. |
| **Market** | Compra y venta entre personas: búsqueda, categorías, detalle del artículo, publicar un artículo y contactar al vendedor por chat. |
| **Mapa** | Ruta en moto a un destino, navegación en perspectiva, Hogar y Trabajo privados y avisos viales. Ver [Mapa y ubicación](docs/mapa-y-ubicacion.md). |
| **Viajes y envíos** | Pedidos y cotización. Esta sección y Parejas están ocultas en la beta. |
| **Chats** | Chats directos, grupos (crear grupo con amigos) y solicitudes de amistad. |
| **Mi perfil** | Datos privados, editar o sumar la moto, mis publicaciones y cerrar sesión. |

La app usa modo claro u oscuro según la configuración del teléfono.

## Cómo probarla en tu celular

Necesitás [Node.js](https://nodejs.org) 20 o superior y la app **Expo Go** en el teléfono ([Android](https://play.google.com/store/apps/details?id=host.exp.exponent) / [iOS](https://apps.apple.com/app/expo-go/id982107779)).

```bash
npm install
```

```bash
npm start
```

Escaneá el código QR que aparece en la terminal: en Android con Expo Go, en iPhone con la cámara. La computadora y el teléfono tienen que estar en la misma red wifi.

Si el teléfono no la encuentra (otra red, datos móviles o el firewall de Windows), usá:

```bash
npm run telefono
```

Va por un túnel de Expo, así que anda desde cualquier red, y siempre abre Expo Go. La primera vez hay que entrar con una cuenta de Expo (`npx expo login`). Más detalles en [docs/desarrollo.md](docs/desarrollo.md#probar-en-el-tel%C3%A9fono).

También podés verla en el navegador con `npm run web`.

## Comandos

| Comando | Para qué |
| --- | --- |
| `npm start` | Levanta el servidor de desarrollo (Expo). |
| `npm run telefono` | Lo mismo, pero por un túnel de Expo, para probar en el teléfono desde cualquier red con Expo Go. |
| `npm run android` / `npm run ios` / `npm run web` | Abre la app en esa plataforma. |
| `npm test` | Corre las pruebas automáticas (validaciones, formatos y lógica de la app). |
| `npm run typecheck` | Revisa los tipos de TypeScript. |
| `npm run lint` | Revisa el estilo y errores comunes del código. |
| `npm run format` | Formatea el código con Prettier. |

## Tecnología

- [Expo](https://expo.dev) SDK 58 con React Native y TypeScript: un solo código para Android, iOS y web.
- [Expo Router](https://docs.expo.dev/router/introduction/) para la navegación (cada archivo de `src/app` es una pantalla).
- [Zustand](https://zustand.docs.pmnd.rs) para el estado, guardado en el teléfono con AsyncStorage.
- Íconos nativos con `expo-symbols` (SF Symbols en iOS, Material Symbols en Android).

## Estructura

```
src/
  app/                    Pantallas (rutas de Expo Router)
    (auth)/               Bienvenida, registro e ingreso (sin sesión)
    (app)/(tabs)/         Pestañas: Inicio, Market, Mapa (en el medio), Viajes, Chats, Perfil
    (app)/usuario/[id]    Perfil de otra persona
    (app)/publicacion/[id] Publicación con comentarios
    (app)/articulo/[id]   Artículo del market
    (app)/chat/[id]       Conversación (directa o grupo)
    (app)/vender, nuevo-grupo, editar-moto   Formularios en ventana modal
  components/             Componentes de pantalla (tarjetas, formularios)
    ui/                   Piezas base: botón, campo de texto, chip, avatar, íconos
  constants/theme.ts      Colores (claro y oscuro) y espaciados
  data/semilla.ts         Datos de prueba de la comunidad
  lib/                    Validaciones (DNI, patente, año…) y formatos ($, fechas)
  store/app-store.ts      Estado de la app y todas las acciones
  types/models.ts         Modelo de datos (pensado para las tablas de Supabase)
```

## Validaciones del registro

- **Nombre completo:** nombre y apellido, solo letras.
- **Teléfono:** código de área + número (10 números), sin 0 ni 15.
- **Contraseña:** al menos 8 caracteres, con letras y números.
- **DNI:** 7 u 8 números (acepta puntos, se guardan solo los números).
- **Patente de moto:** formato Mercosur `A123BCD` (desde 2016) o anterior `123ABC`.
- **Año:** entre 1950 y el año próximo.

## Próximas etapas

1. [Validar la beta en dos teléfonos](docs/pruebas-beta.md).
2. [Resolver los pendientes de medios, privacidad y distribución](docs/beta.md).
3. [Seguir el roadmap](docs/roadmap.md), incluido el envío de notificaciones push.
