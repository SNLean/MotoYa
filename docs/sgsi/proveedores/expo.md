---
tipo: proveedor
servicio: Herramientas para armar y publicar la app (EAS)
datos: Ninguno
region: Google Cloud, sin región elegible
transferencia: No aplica
certificaciones: SOC 2 Type 2 (solo el criterio de seguridad)
contrato: No aplica
revisado: 2026-12-06
---
# Expo

- **Qué usa MotoYa hoy:** el SDK de Expo, Expo Router y Expo Go para desarrollar. No reciben datos de quienes usan la app.
- **Más adelante:**
  - EAS Build y Submit, para armar la app y subirla a las tiendas. EAS guarda las claves de firma de la app ([etapa 5](../../roadmap/etapa-5-tiendas.md));
  - el servicio de avisos de Expo, que recibe los tokens de los teléfonos y el texto de cada aviso ([etapa 4](../../roadmap/etapa-4-notificaciones-push.md)). Ahí `datos`, `transferencia` y `contrato` cambian.
- **Región:** Expo funciona sobre todo en Google Cloud y no deja elegir la región ([seguridad](https://expo.dev/security)).
- **Certificaciones:** SOC 2 Type 2, solo con el criterio de seguridad. El informe se pide con los planes Production y Enterprise. No publica certificaciones ISO ([Trust Center](https://expo.dev/trust)).
- **Claves de firma:** van cifradas en reposo, y además con Google Cloud KMS ([seguridad de la firma](https://docs.expo.dev/app-signing/security/)).
- **Contrato:** los términos de uso ponen a Expo como encargado e incluyen las cláusulas contractuales tipo de la UE (módulo 2). Un DPA aparte solo existe con el plan Enterprise ([términos](https://expo.dev/terms)).
- **Subencargados:** Google para la nube y los avisos, Apple para los avisos y AWS, entre otros, la mayoría en Estados Unidos ([lista](https://expo.dev/privacy/subprocessors)).

## Cuentas

| Cuenta | Quién la maneja | Verificación en dos pasos |
| --- | --- | --- |
| La cuenta de Expo, con las claves de firma de la app | Todavía no existe: llega con EAS ([etapa 5](../../roadmap/etapa-5-tiendas.md)) | — |
