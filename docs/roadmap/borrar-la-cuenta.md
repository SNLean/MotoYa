---
tipo: roadmap
grupo: Ley y tiendas
estado: Pendiente
orden: 6
spec: Borrador
---
# Borrar la cuenta y formularios de las tiendas

- Borrar la cuenta desde la app y por web.
- Completar los formularios de privacidad de Google Play y Apple.

## Qué hace

Cualquier persona puede borrar su cuenta y sus datos desde la app. También puede hacerlo desde una página web, sin instalar la app, como exige Google Play. Además, se completan los formularios de privacidad de las dos tiendas.

## Casos

- **Desde la app:** *Mi perfil* tiene la opción "Borrar mi cuenta". Explica qué se borra y qué no, pide confirmar, borra y cierra la sesión.
- **Qué se borra:**
  - la cuenta de Supabase Auth, y con ella el perfil, porque `perfiles` borra en cascada;
  - las publicaciones, los comentarios y los "me gusta";
  - los artículos, los pedidos, las solicitudes y las amistades;
  - la pertenencia a los chats;
  - las fotos, cuando exista la [etapa 2](etapa-2-fotos.md).
- **Del teléfono:** se borran el store, el perfil del almacenamiento seguro y la sesión.
- **Cómo se borra la cuenta de Auth:** hace falta la clave secreta de Supabase, así que lo hace una Edge Function que solo puede borrar la cuenta de quien la llama. La clave secreta nunca va en la app.
- **Desde la web:** hay una dirección pública para pedir el borrado, que es la que se carga en Google Play.
- **Backups:** lo borrado puede seguir en los backups de Supabase hasta que vencen. La política de privacidad lo explica.
- **Modo de prueba:** borra los datos del teléfono y vuelve a la pantalla de bienvenida.
- **Formularios de las tiendas:** el de seguridad de los datos de Google Play y los detalles de privacidad de Apple se completan a partir del [inventario de datos personales](../sgsi/README.md#datos-personales) (su vista *Para las tiendas* en Obsidian), que dice lo que guarda la app:
  - DNI, teléfono, mail y patente;
  - publicaciones y mensajes;
  - la ubicación, cuando exista la [etapa 3](etapa-3-mapa-y-ubicacion.md);
  - las fotos, cuando exista la [etapa 2](etapa-2-fotos.md).

## Fuera de alcance

- Desactivar la cuenta por un tiempo sin borrarla.

## Datos que toca

- **Supabase:**
  - todas las tablas con datos de la persona;
  - Auth;
  - Storage, cuando haya fotos.
- **Código nuevo:**
  - una Edge Function en `supabase/functions/`;
  - `borrarCuenta` en `src/lib/cuenta.ts`.
- **Pantallas:** `src/app/(app)/(tabs)/perfil.tsx`.
- **Inventario de datos:** un documento nuevo en `docs/`, que también sirve para el [SGSI](armar-el-sgsi.md).
- **Documentos:**
  - [cuentas-y-login.md](../cuentas-y-login.md);
  - [producto.md](../producto.md).

## Controles ISO y ley

- **Ley 25.326:** art. 16 (supresión, en 5 días hábiles). Desde la app es inmediato.
- **ISO/IEC 27001:**
  - controles 8.10 (eliminación de la información) y 5.34 (privacidad y protección de datos personales);
  - control 8.13 (copias de seguridad), por el borrado diferido en los backups.
- **ISO/IEC 27701:** borrado de los datos a pedido de quien los dio.
- **Tiendas:**
  - Google Play pide el borrado de la cuenta dentro de la app y por web;
  - Apple pide borrarla dentro de la app (pauta 5.1.1 v).

## Cómo se prueba

- **Pruebas de la base:** después de borrar, no queda ninguna fila con el id de la persona, salvo lo que se decida conservar.
- **Jest:** la limpieza de los datos del teléfono.
- **A mano:**
  - borrar una cuenta con datos en todas las secciones, desde la app y desde la web;
  - comprobar que esa cuenta ya no puede ingresar.

## Preguntas abiertas

- **¿Los mensajes que la persona mandó se borran,** o quedan como "persona eliminada" para que los chats de las demás no queden cortados?
- **¿Cómo se confirma el borrado?**
  - Las cuentas de Google no tienen contraseña.
  - Propuesta: escribir "BORRAR".
- **¿La página web es la versión web de la app,** con ingreso y la misma opción, o un formulario aparte?
- **¿Se guarda una constancia de cada borrado** (solo el id y la fecha)? ¿Por cuánto tiempo?

Parte del [camino hacia la certificación ISO](../roadmap.md#camino-hacia-la-certificación-iso).
