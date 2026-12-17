---
area: Ingeniería
clase: Índice
---
# Mapa del código

[Inicio](../README.md) · [Arquitectura](../arquitectura.md) · [Datos por función](persistencia.md) · [Operación](../operacion/estado.md)

## Por dónde entra una acción

```mermaid
flowchart TD
    A[Expo Router] --> B[Sesión y perfil]
    B --> C[Pestañas y pantallas]
    C --> D[Store y hooks]
    D --> E[Supabase y Realtime]
    D --> F[Servicios de mapas e Historias]
    D --> G[Modo de prueba local]
```

El [layout de entrada](../../src/app/_layout.tsx) determina qué rutas se pueden abrir. Revisá tanto el [stack de la cuenta](../../src/app/%28app%29/_layout.tsx) como la [barra de pestañas](../../src/app/%28app%29/%28tabs%29/_layout.tsx): ocultar un botón no impide por sí solo abrir un enlace directo. La [sesión](../../src/lib/sesion.ts), el [store](../../src/store/app-store.ts) y la [carga de comunidad](../../src/hooks/use-carga-de-la-comunidad.ts) conectan las pantallas con los datos. Los tipos compartidos están en [models.ts](../../src/types/models.ts).

## Si cambia una pantalla

| Recorrido | Entradas de código | Guía o decisión |
| --- | --- | --- |
| Registro e ingreso | [Registro](../../src/app/%28auth%29/registro.tsx) · [Ingreso](../../src/app/%28auth%29/ingresar.tsx) · [Confirmar correo](../../src/app/%28auth%29/confirmar-mail.tsx) · [Código](../../src/app/verificar-codigo.tsx) | [Cuentas](../cuentas-y-login.md) · [Validaciones](../validaciones.md) |
| Google y recuperación | [Retorno](../../src/app/auth-callback.tsx) · [Completar perfil](../../src/app/completar-perfil.tsx) · [Recuperar](../../src/app/%28auth%29/recuperar-contrasena.tsx) · [Nueva clave](../../src/app/nueva-contrasena.tsx) | [PKCE](../decisiones/0012-webcrypto-con-expo-crypto-para-pkce.md) |
| Inicio | [Muro](../../src/app/%28app%29/%28tabs%29/index.tsx) · [Detalle](../../src/app/%28app%29/publicacion/%5Bid%5D.tsx) · [Citar](../../src/app/%28app%29/citar.tsx) · [Guardados](../../src/app/%28app%29/guardados.tsx) | [Muro](../muro.md) · [Moderación](../decisiones/0030-moderacion-del-muro.md) |
| Historias | [Fila](../../src/components/historias.tsx) · [Visor](../../src/components/visor-historias.tsx) · [Archivo](../../src/app/%28app%29/archivo-historias.tsx) · [Exclusiones](../../src/app/%28app%29/ocultar-historias.tsx) | [Audiencia y vencimiento](../muro.md#historias) |
| Market | [Listado](../../src/app/%28app%29/%28tabs%29/market.tsx) · [Vender](../../src/app/%28app%29/vender.tsx) · [Artículo](../../src/app/%28app%29/articulo/%5Bid%5D.tsx) | [Fotos y vendidos](../market-y-fotos.md) |
| Mapa | [Pantalla](../../src/app/%28app%29/%28tabs%29/mapa.tsx) · [Cámara](../../src/components/mapa/mapa-de-paradas.tsx) · [Indicaciones](../../src/lib/indicaciones.ts) · [Hoja](../../src/components/mapa/hoja-del-mapa.tsx) | [Navegación](../mapa-y-ubicacion.md) · [Proveedores](../motoya-maps.md) |
| Chats | [Bandeja](../../src/app/%28app%29/%28tabs%29/chats.tsx) · [Conversación](../../src/app/%28app%29/chat/%5Bid%5D.tsx) · [Nuevo grupo](../../src/app/%28app%29/nuevo-grupo.tsx) · [Enviar publicación](../../src/app/%28app%29/enviar-publicacion.tsx) | [Mensajes y avisos](comunicaciones.md) |
| Perfil | [Propio](../../src/app/%28app%29/%28tabs%29/perfil.tsx) · [Público](../../src/app/%28app%29/usuario/%5Bid%5D.tsx) · [Editar moto](../../src/app/%28app%29/editar-moto.tsx) · [Configuración](../../src/app/%28app%29/configuracion.tsx) | [Privacidad del perfil](../decisiones/0004-datos-privados-fuera-del-perfil-publico.md) |
| Fuera de la beta | [Viajes](../../src/app/%28app%29/%28tabs%29/viajes.tsx) · [Isla dinámica](../../src/hooks/use-viaje-en-la-isla.ts) · [Parejas](../../src/app/%28app%29/%28tabs%29/parejas.tsx) | [Alcance](../beta.md) · [Plan de comunidad](../plan-funciones-comunidad.md) |

## Si cambia una pieza compartida

| Área | Fuente que se modifica | Verificación |
| --- | --- | --- |
| Diseño | [Tema](../../src/constants/theme.ts), [movimiento](../../src/constants/movimiento.ts), [componentes](../../src/components/ui/), [marca](../../assets/marca/) | [Identidad visual](../identidad-visual.md) y validación en teléfonos |
| Configuración | [Expo](../../app.json), [EAS](../../eas.json), [dependencias](../../package.json), [Metro](../../metro.config.js), [Babel](../../babel.config.js) | [Desarrollo](../desarrollo.md), [CI](../../.github/workflows/ci.yml) |
| Sitio público | [Contenido](../../sitio-fuente/), [generador](../../scripts/armar-sitio.ts), [servidor local](../../scripts/servir-sitio.ts). `sitio/` es la salida generada. | [Pruebas del generador](../../scripts/__tests__/armar-sitio.test.ts) y [publicación](../landing.md) |
| Herramientas | [Iconos](../../scripts/generar-iconos.ts), [comparación de rutas](../../scripts/comparar-rutas.ts), [validador de documentos](../../scripts/verificar-docs.ts) | [Pruebas de scripts](../../scripts/__tests__/) |
| Agentes | [AGENTS.md](../../AGENTS.md), [CLAUDE.md](../../CLAUDE.md) | [Mantenimiento del vault](../README.md#cómo-mantener-esta-carpeta) |

Las rutas al código salen de `docs/`. Se pueden seguir desde GitHub o el editor del repositorio; el grafo de Obsidian solo indexa archivos de la bóveda.
