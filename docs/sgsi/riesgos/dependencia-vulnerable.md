---
tipo: riesgo
probabilidad: 1
impacto: 2
tratamiento: Reducir
controles: "8.8"
estado: Hecho
revisado: 2026-12-06
---
# Una dependencia trae una vulnerabilidad conocida

- **Qué puede pasar:** una librería de la app o de las herramientas tiene una vulnerabilidad publicada y alguien la aprovecha.
- **A qué afecta:** a la app, a la revisión automática y, en el peor caso, a los datos de la sesión.
- **Cómo se trata:** las versiones con vulnerabilidades conocidas se reemplazan con `overrides` en `package.json`, y las dependencias se agregan con `npx expo install` ([Dependencias sin vulnerabilidades conocidas](../../roadmap/dependencias-sin-vulnerabilidades.md)).
- **Riesgo que queda:** nivel 2. La revisión automática no busca vulnerabilidades nuevas (corre `npm ci --no-audit`), así que `npm audit` se corre a mano al cambiar dependencias.
