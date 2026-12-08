---
tipo: proveedor
servicio: Ingreso con Google
datos: "Quién ingresa a MotoYa con su cuenta de Google"
region: Estados Unidos y otros países, sin elección
transferencia: Pendiente
certificaciones: Ninguna publicada para el ingreso con Google
contrato: Solo términos
revisado: 2026-12-06
---
# Google

- **Qué usa MotoYa hoy:** el ingreso con Google, a través de Supabase Auth, con un cliente OAuth en un proyecto de Google Cloud ([cuentas y login](../../cuentas-y-login.md)).
- **Más adelante:** Google Play para publicar la app en Android ([etapa 5](../../roadmap/etapa-5-tiendas.md)) y Firebase Cloud Messaging para los avisos en Android ([etapa 4](../../roadmap/etapa-4-notificaciones-push.md)).
- **Qué datos recibe:** con el ingreso con Google, Google sabe qué persona entra a MotoYa y le pasa a Supabase su mail, su nombre y su foto ([datos de Google](../datos-personales/datos-de-google.md)).
- **Contrato:**
  - el ingreso con Google se rige por los términos de las APIs de Google, que se aceptan al usarlas, y sus políticas de OAuth y de datos de usuarios. Google es responsable independiente de esos datos, con sus términos de responsable a responsable, no un encargado ([términos de las APIs](https://developers.google.com/terms), [políticas de OAuth](https://developers.google.com/identity/protocols/oauth2/policies), [términos de responsable a responsable](https://business.safety.google/controllerterms/));
  - Google Play va a regirse por el acuerdo de distribución para desarrolladores, también de responsable a responsable ([acuerdo](https://play.google/developer-distribution-agreement.html));
  - Firebase Cloud Messaging sí tiene un acuerdo de tratamiento de datos, incluido en sus términos, con Google como encargado ([términos de tratamiento de Firebase](https://firebase.google.com/terms/data-processing-terms)). Con la etapa 4, `contrato` pasa a `DPA` para ese servicio.
- **Transferencia:** Google trata los datos en Estados Unidos y en otros países. Falta definir con el abogado, junto con la [política de privacidad](../../roadmap/politica-de-privacidad-y-consentimiento.md), cómo se encuadra el ingreso con Google, en el que la persona se identifica directo con Google.
- **Certificaciones:** Google no publica una certificación para el ingreso con Google ni para Play Console. Todos los servicios de Firebase, incluido Cloud Messaging, tienen ISO/IEC 27001 y SOC 1, 2 y 3 ([privacidad de Firebase](https://firebase.google.com/support/privacy)).
- **Subencargados de Firebase:** [lista](https://firebase.google.com/terms/subprocessors).

## Cuentas

| Cuenta | Quién la maneja | Verificación en dos pasos |
| --- | --- | --- |
| La cuenta de Google con el proyecto de Google Cloud del cliente OAuth | Responsable de seguridad | Por confirmar ([Claves y verificación en dos pasos](../../roadmap/claves-y-mfa.md)) |
| Google Play Console | Todavía no existe ([etapa 5](../../roadmap/etapa-5-tiendas.md)) | — |
