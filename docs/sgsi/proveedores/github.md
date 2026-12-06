---
tipo: proveedor
servicio: Código, documentación, revisión automática y pull requests
datos: Ninguno
region: Estados Unidos y otros países
transferencia: No aplica
certificaciones: "ISO/IEC 27001, 27018 y 27701, SOC 2 Type 2, según el producto"
contrato: No aplica
revisado: 2026-12-06
---
# GitHub

- **Qué usa MotoYa:** el repositorio, que es público, los pull requests y GitHub Actions para la revisión automática. `main` exige que pase la revisión para fusionar ([desarrollo](../../desarrollo.md#revisión-automática-ci)).
- **Qué datos recibe:** ninguno de quienes usan la app. Las pruebas y la semilla usan datos inventados, y las variables reales no se suben ([política de seguridad](../politica-de-seguridad.md#reglas)).
- **Región:** guarda y trata los datos en varios lugares, entre ellos Estados Unidos. Elegir la región solo se puede con los servicios de residencia de datos ([declaración de privacidad](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement)).
- **Certificaciones:**
  - GitHub Enterprise Cloud: SOC 1 y SOC 2 Type 2, ISO/IEC 27001:2022 y CSA STAR ([Trust Center](https://ghec.github.trust.page/));
  - GitHub.com, Actions y Enterprise Cloud: ISO/IEC 27701 y 27018 ([anuncio](https://blog.github.com/news-insights/company-news/github-achieves-iso-iec-277012019-270182019-and-csa-star-certifications/)).
- **Contrato:** el DPA forma parte del acuerdo de clientes de GitHub, que no es el de los planes gratuitos. Como GitHub no recibe datos de quienes usan la app, alcanza con los términos de uso ([DPA](https://github.com/customer-terms/github-data-protection-agreement), [términos](https://docs.github.com/en/site-policy/github-terms/github-terms-of-service)).
- **Subencargados:** [lista](https://docs.github.com/en/site-policy/privacy-policies/github-subprocessors).

## Cuentas

| Cuenta | Quién la maneja | Verificación en dos pasos |
| --- | --- | --- |
| La cuenta dueña del repositorio de MotoYa | Responsable de seguridad | Por confirmar ([Claves y verificación en dos pasos](../../roadmap/claves-y-mfa.md)) |
| La cuenta personal de cada persona que desarrolla | Cada persona | Por confirmar |
