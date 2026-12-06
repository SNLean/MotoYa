---
tipo: roadmap
grupo: Etapas
estado: En curso
orden: 1
spec: Borrador
---
# Etapa 1 — Supabase

- ✅ Cuentas reales: registro, ingreso con mail y contraseña o con Google, recuperar la contraseña por mail, perfil en la base ([cuentas-y-login.md](../cuentas-y-login.md)).
- Falta: perfiles públicos, publicaciones, market, pedidos y chats en tiempo real en la base.

## Qué hace

Pasa a Supabase todo lo que hoy son datos de prueba guardados en el teléfono. Así, lo que publica una persona lo ven las demás, y los chats llegan al instante.

Propuesta de orden, con un PR por paso:

1. Perfiles públicos.
2. Publicaciones, "me gusta", comentarios y reposts.
3. Amistades y solicitudes.
4. Market.
5. Pedidos.
6. Chats y mensajes en tiempo real (Realtime).

## Casos

- Cualquier persona con sesión ve el perfil público de otra: nombre, ciudad, bio y moto (marca, modelo y año). Nunca el DNI, el teléfono, el mail ni la patente.
- Lo que una persona publica, comenta, vende o pide lo ven las demás al actualizar la pantalla. En los chats, los mensajes llegan sin actualizar.
- Las [reglas de negocio](../modelo-de-datos.md#reglas-de-negocio) se cumplen también en la base, no solo en el store. Por ejemplo, nadie acepta su propio pedido, y solo quien lo pidió puede cancelarlo mientras está `buscando`.
- Los ids los asigna Supabase. `src/lib/ids.ts` queda solo para el modo de prueba.
- El modo de prueba (sin las variables de Supabase) sigue funcionando entero, con los datos de prueba.
- Sin conexión, la app avisa que no pudo cargar o publicar, sin perder lo que la persona estaba escribiendo.

## Fuera de alcance

- Fotos ([etapa 2](etapa-2-fotos.md)), mapa ([etapa 3](etapa-3-mapa-y-ubicacion.md)) y notificaciones ([etapa 4](etapa-4-notificaciones-push.md)).
- Subir a la base los datos de prueba del teléfono: con Supabase se arranca vacío.

## Datos que toca

- **Tablas nuevas** en `supabase/schemas/`, una por cada [entidad](../modelo-de-datos.md#entidades).
  - Propuesta: las listas de ids (`meGusta`, `miembros` y `amigos`) pasan a tablas intermedias.
- **Perfil público:** una tabla o una vista sin las columnas privadas de `perfiles`.
- **Datos personales nuevos en la base:**
  - los mensajes de los chats, que pueden traer datos sensibles que aporta la gente, como la salud después de un accidente (art. 2 de la Ley 25.326);
  - el origen y el destino de los pedidos, que pueden ser domicilios.
- **`src/store/app-store.ts`:** con Supabase, los datos de la comunidad salen de la base y el store queda como copia local. Cambia la forma de lo que se guarda, así que hay que subir la `version` y escribir una migración que no borre la sesión.
- **Documentos:** [modelo-de-datos.md](../modelo-de-datos.md), [arquitectura.md](../arquitectura.md) y [producto.md](../producto.md).

## Controles ISO y ley

- **RLS en cada tabla desde el primer día,** con pruebas de que una persona no lee lo de otra. Ver [Seguridad por fila (RLS) y Realtime](seguridad-por-fila-rls.md). Controles 5.15 (control de acceso) y 8.3 (restricción del acceso a la información).
- **Solo `PerfilPublico` llega a otras personas.** Control 5.34 (privacidad y protección de datos personales) y art. 4 de la ley (datos adecuados y no excesivos).
- **Cambios de esquema versionados** en `supabase/` y probados primero en un proyecto de desarrollo. Controles 8.31 (separación de los entornos) y 8.32 (gestión de cambios). Ver [Plan Pro, entornos separados y backups](plan-pro-entornos-y-backups.md).
- **En desarrollo, solo datos de prueba,** nunca copias de producción. Control 8.33 (información de prueba).
- **Antes de cargar datos reales** tienen que estar decididas la [región de Supabase](region-de-supabase.md) y la [política de privacidad](politica-de-privacidad-y-consentimiento.md).

## Cómo se prueba

- **Pruebas de la base:** las de [Seguridad por fila (RLS) y Realtime](seguridad-por-fila-rls.md), tabla por tabla.
- **Jest:** la lógica pura nueva, por ejemplo pasar las filas de la base a los modelos de `src/types/models.ts`.
- **Las pruebas actuales del modo de prueba** siguen pasando.
- **A mano:** dos cuentas en dos dispositivos, o en la web y en el teléfono. Lo que publica una lo ve la otra, y un mensaje llega sin actualizar.

## Preguntas abiertas

- **¿Perfil público en una tabla aparte o en una vista?**
  - Una tabla aparte, copiada con un trigger, es lo más simple con las RLS actuales.
  - Una vista que se saltea la RLS (`security definer`) la marca el Security Advisor de Supabase.
- **¿Denunciar y bloquear entran en esta etapa?** Las tiendas lo piden en las apps con contenido de la gente (Apple, pauta 1.2). Si no, van en la [etapa 5](etapa-5-tiendas.md).
- **¿Los chats necesitan cifrado de punta a punta?** Propuesta: no por ahora. Alcanzan la RLS y el cifrado en reposo de Supabase, y la política de privacidad lo explica.
- **¿Se puede leer sin conexión lo último que se cargó?** Propuesta: sí, pero sin publicar hasta que vuelva la conexión.

Parte de las [etapas del roadmap](../roadmap.md#etapas).
