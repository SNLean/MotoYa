---
tipo: proveedor
servicio: Claude Code, para desarrollar
datos: Ninguno
region: Estados Unidos
transferencia: No aplica
certificaciones: "ISO/IEC 27001:2022, ISO/IEC 42001:2023, SOC 2 Type II"
contrato: No aplica
revisado: 2026-12-06
---
# Anthropic

- **Qué usa MotoYa:** Claude Code, que lee el código y corre comandos en las computadoras del equipo. Escribe código y documentación, y propone los valores de los riesgos.
- **Qué datos recibe:** el código, la documentación y lo que haya en la computadora donde corre. Ninguno de quienes usan la app: la [política de seguridad](../politica-de-seguridad.md#reglas) prohíbe pegar datos reales en herramientas de IA.
- **Región:** guarda los datos en Estados Unidos, aunque el tráfico puede pasar por otras regiones ([dónde están los servidores](https://privacy.claude.com/en/articles/7996890-where-are-your-servers-located-do-you-host-your-models-on-eu-servers)).
- **Certificaciones:** SOC 2 Type II, ISO/IEC 27001:2022, ISO/IEC 42001:2023 y CSA STAR, para la API y los planes Team y Enterprise ([Trust Center](https://trust.anthropic.com/)).
- **El contrato depende del plan:**
  - con los planes comerciales (API, Team y Enterprise), el DPA forma parte de los términos, Anthropic no entrena modelos con lo que se le manda y lo guarda 30 días ([términos comerciales](https://www.anthropic.com/legal/commercial-terms), [DPA](https://www.anthropic.com/legal/data-processing-addendum));
  - con los planes personales (Free, Pro y Max), no hay DPA. Cada persona elige si sus conversaciones, incluidas las de Claude Code, se usan para entrenar: si sí, se guardan 5 años; si no, 30 días ([términos](https://www.anthropic.com/legal/consumer-terms), [uso de datos de Claude Code](https://code.claude.com/docs/en/data-usage)).

  Mientras no reciba datos de quienes usan la app, cualquiera de los dos alcanza. Con un plan personal, conviene que el uso para entrenar esté desactivado, porque el código del proyecto pasa por las conversaciones.
- **Subencargados:** [lista](https://www.anthropic.com/subprocessors).

## Cuentas

| Cuenta | Quién la maneja | Verificación en dos pasos |
| --- | --- | --- |
| La cuenta de Claude de cada persona que desarrolla | Cada persona | Por confirmar |
