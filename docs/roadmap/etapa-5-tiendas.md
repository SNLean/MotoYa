---
tipo: roadmap
grupo: Etapas
estado: Pendiente
orden: 5
spec: Borrador
---
# Etapa 5 — Tiendas

Publicación en Google Play y App Store con EAS Build.

El día que la app esté en las tiendas, las insignias de la landing pasan a llevar a cada ficha ([landing.md](../landing.md#al-publicar-en-las-tiendas)).

La spec de abajo es anterior a la [decisión 0014](../decisiones/0014-isla-dinamica-con-expo-widgets.md): el identificador ya es `com.motosargentina.app` y `eas.json` ya tiene los perfiles `development`, `preview` y `production`. Hay que ponerla al día antes de pasarla a `Lista`.

## Qué hace

La app se publica en Google Play y en el App Store. Se arma con EAS Build y se sube con EAS Submit.

## Casos

- **`eas.json`:**
  - tiene perfiles `development`, `preview` y `production`;
  - cada perfil usa su propio proyecto de Supabase: el de desarrollo o el de producción;
  - las variables van en las de EAS, nunca en el repositorio.
- **Identificadores definitivos en `app.json`:** `ios.bundleIdentifier` y `android.package`. No se pueden cambiar después de publicar.
- **Versiones:** el número de compilación sube solo con cada build.
- **Fichas de las tiendas:**
  - ícono, capturas, descripción y categoría;
  - clasificación por edad;
  - dirección de la [política de privacidad](politica-de-privacidad-y-consentimiento.md);
  - dirección para [borrar la cuenta](borrar-la-cuenta.md);
  - formularios de privacidad.
- **Cuenta para quienes revisan en Apple y Google:** con datos de prueba, nunca reales.
- **Contenido de la gente:** Apple pide poder denunciar contenido y bloquear personas (pauta 1.2). Tiene que estar hecho antes, en la [etapa 1](etapa-1-supabase.md) o en esta.
- **Prueba interna antes de publicar:** con TestFlight y la prueba interna de Google Play.
- **Requisitos previos:** los puntos de [ley y tiendas](../roadmap.md#camino-hacia-la-certificación-iso) que se piden antes de publicar.

## Fuera de alcance

- Cobros y compras dentro de la app.

## Datos que toca

- `eas.json`, que es nuevo, y `app.json`.
- **Variables de entorno:** las de EAS, más [desarrollo.md](../desarrollo.md) y `.env.example`, si se suma alguna.
- **El CI,** si las builds se arman ahí.
- **Documentos:** [desarrollo.md](../desarrollo.md) (cómo se arma y se publica) y [producto.md](../producto.md).

## Controles ISO y ley

- **Entornos separados:** desarrollo y producción. Control 8.31 (separación de los entornos).
- **Cada versión publicada sale de `main`,** y queda anotada en el registro de cambios. Control 8.32 (gestión de cambios).
- **Desarrollo seguro:** controles 8.25 (ciclo de desarrollo seguro) y 8.26 (requisitos de seguridad de las aplicaciones).
- **Cuentas:**
  - verificación en dos pasos en Expo, Apple y Google Play ([Claves de Supabase y verificación en dos pasos](claves-y-mfa.md));
  - las claves de firma las guarda EAS;
  - controles 5.17 (información de autenticación) y 8.5 (autenticación segura).
- **Sin claves secretas ni datos de prueba** en la build de producción. Control 8.33 (información de prueba).
- **Políticas de las tiendas:** control 5.31 (requisitos legales, reglamentarios y contractuales).

## Cómo se prueba

- **Build `preview`:** instalada en un Android y un iPhone de verdad. Se recorren los casos de todas las etapas.
- **Build de producción:** se revisa que no lleve claves secretas ni apunte al proyecto de desarrollo.

## Preguntas abiertas

- **¿Quién es titular de las cuentas de desarrollador** (una persona o una empresa)? Tiene que coincidir con el responsable de la política de privacidad.
- **¿Qué identificador se usa?** Por ejemplo `com.motoya.app`, u otro con un dominio propio.
- **¿Se usa EAS Update** para mandar arreglos sin pasar por la revisión de las tiendas?
- **¿Qué edad mínima se pide?** Los viajes y envíos son con desconocidos. Propuesta: 18 años.

Parte de las [etapas del roadmap](../roadmap.md#etapas).
