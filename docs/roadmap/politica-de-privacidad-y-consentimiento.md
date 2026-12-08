---
tipo: roadmap
grupo: Ley y tiendas
estado: Pendiente
orden: 2
spec: Borrador
---
# Política de privacidad y consentimiento

Política de privacidad con todo lo que pide el art. 6, y consentimiento expreso al registrarse (guardando versión y fecha).

Tiene que contar que la pestaña Mapa usa la ubicación solo con la app abierta y no la guarda, y quién más la ve, todos fuera del país ([decisión 0016](../decisiones/0016-mapa-propio-con-maplibre.md)): Stadia Maps recibe la ubicación y las paradas para calcular la ruta (en la Unión Europea), OpenFreeMap ve la zona del mapa que se mira, y el buscador de direcciones es el del teléfono (Apple en iOS, Google en Android).

## Qué hace

Al crear la cuenta, la persona lee la política de privacidad y la acepta marcando una casilla. La app guarda qué versión aceptó y cuándo. La política se puede leer siempre, desde la app y desde una página web.

## Casos

- **Qué cubre la política:** todo lo que pide el art. 6:
  - para qué se usan los datos y quién los recibe;
  - quién es el responsable y su domicilio;
  - qué datos son obligatorios y qué pasa si no se dan;
  - cómo pedir acceso, rectificación o supresión;
  - la transferencia internacional, si corresponde (ver [Región de Supabase](region-de-supabase.md)).

  También suma lo que exige la Res. AAIP 14/2018.
- **Registro con mail:** en el último paso (*revisar*) aparece la casilla "Leí y acepto la política de privacidad", sin marcar, con un enlace a la política. Sin marcarla no se puede crear la cuenta.
- **Primer ingreso con Google:** la misma casilla aparece en `completar-perfil`.
- **Qué se guarda:** la versión de la política que se aceptó y la fecha y hora, junto a la cuenta.
- **Cambio importante de la política:** la próxima vez que la persona entra, la app le pide aceptar la versión nueva.
- **Dónde se lee:** desde *Mi perfil* y en una dirección web pública, que también piden las tiendas.
- **El aviso actual del registro** (`AvisoPrivacidad`, que explica quién ve cada dato) se mantiene y enlaza a la política.
- **Modo de prueba:** también pide la casilla, y la aceptación queda guardada en el teléfono.

## Fuera de alcance

- Consentimiento para mandar publicidad: la app no manda.
- Aviso de cookies: la app no usa cookies de seguimiento.

## Datos que toca

- **`perfiles`:**
  - propuesta: las columnas `politica_version` y `politica_aceptada_en`;
  - mientras se espera la confirmación del mail, viajan en `user_metadata.registro`, como el resto de los datos del registro.
- **Pantallas:**
  - `src/app/(auth)/registro.tsx`;
  - `src/app/completar-perfil.tsx`;
  - `AvisoPrivacidad`;
  - *Mi perfil*.
- **`src/lib/cuenta.ts`:** `datosDeRegistro` suma la aceptación.
- **El texto de la política:** un documento nuevo, que también se publica en la web.
- **Documentos:**
  - [cuentas-y-login.md](../cuentas-y-login.md);
  - [modelo-de-datos.md](../modelo-de-datos.md);
  - [producto.md](../producto.md).

## Controles ISO y ley

- **Ley 25.326:** arts. 5 (consentimiento libre, expreso e informado) y 6 (información al recolectar los datos), más la Res. AAIP 14/2018.
- **Controles de 27001:** 5.31 (requisitos legales) y 5.34 (privacidad y protección de datos personales).
- **ISO/IEC 27701:** informar a quien da sus datos, y obtener y registrar su consentimiento.
- **La constancia del consentimiento** no se puede borrar desde la app mientras exista la cuenta. Control 5.33 (protección de los registros).

## Cómo se prueba

- **Jest:**
  - la función que decide si hay que pedir el consentimiento, comparando la versión aceptada con la vigente;
  - que el registro no avanza sin la casilla.
- **A mano:**
  - registro con mail y con Google, sin poder avanzar sin la casilla;
  - la fila de `perfiles` guarda la versión y la fecha.

## Preguntas abiertas

- **¿Quién es el responsable** (una persona o una empresa) y qué domicilio va en la política?
- **¿En qué dirección web se publica** la política?
- **¿Alcanza con guardar la última aceptación,** o hace falta el historial de todas en una tabla aparte?
- **Si la transferencia internacional se legitima con el consentimiento,** ¿va en una casilla aparte? Depende de la [región de Supabase](region-de-supabase.md).
- **¿Quién revisa el texto?** El informe recomienda un abogado especializado en datos personales.

Parte del [camino hacia la certificación ISO](../roadmap.md#camino-hacia-la-certificación-iso).
