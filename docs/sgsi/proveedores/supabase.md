---
tipo: proveedor
servicio: Base de datos y cuentas (Auth)
datos: "Los datos de la cuenta y del perfil, la sesión y los registros de acceso"
region: Por confirmar (una región de AWS por proyecto)
transferencia: Pendiente
certificaciones: "ISO/IEC 27001:2022, SOC 2 Type 2"
contrato: Pendiente
revisado: 2026-12-06
---
# Supabase

- **Qué usa MotoYa:** la base de datos (la tabla `perfiles`) y Auth (las cuentas, el ingreso con mail o con Google y los mails de confirmación y de recuperación). Más adelante, Storage, Realtime y Edge Functions.
- **Qué datos recibe:** los del [inventario](../README.md#datos-personales) que nombran a Supabase.
- **Región:** cada proyecto vive en una región de AWS que se elige al crearlo y no se puede cambiar. El DPA deja la base y sus backups en esa región, pero los registros y los datos de soporte se pueden tratar en otros lugares ([regiones](https://supabase.com/docs/guides/platform/regions), [DPA](https://supabase.com/legal/dpa)). Elegirla es otro punto: [Región de Supabase y transferencia internacional](../../roadmap/region-de-supabase.md).
- **Certificaciones:** ISO/IEC 27001:2022, vigente de 2026 a 2028, para toda la plataforma, y SOC 2 Type 2. El informe y el certificado solo se entregan con los planes Team y Enterprise ([seguridad](https://supabase.com/security), [Trust Center](https://trust.supabase.io/), [anuncio de la ISO 27001](https://supabase.com/blog/supabase-is-now-iso-27001-certified)).
- **Contrato:** el DPA forma parte de los términos de uso, en todos los planes, y aceptarlo equivale a firmar las cláusulas contractuales tipo de la UE ([DPA](https://supabase.com/legal/dpa)). Falta revisar que cubra lo que pide el art. 25 del Decreto 1558/2001 y elegir el mecanismo de transferencia de la ley argentina ([DPA de Supabase](../../roadmap/dpa-de-supabase.md)).
- **Subencargados:** AWS, que es la infraestructura ([nota](aws.md)), y otros servicios, la mayoría en Estados Unidos ([lista](https://supabase.com/legal/customer-resources/subprocessor-list)).
- **Lo que queda del lado de MotoYa:** la RLS, las claves, la verificación en dos pasos de las cuentas, los registros y la región ([informe ISO](../../informe-normas-iso.md#supabase-ya-tiene-iso-27001-pero-la-rls-las-claves-la-región-y-el-teléfono-quedan-del-lado-de-motoya)).

## Cuentas

| Cuenta | Quién la maneja | Verificación en dos pasos |
| --- | --- | --- |
| La organización de Supabase, con el proyecto de MotoYa | Responsable de seguridad | Por confirmar ([Claves y verificación en dos pasos](../../roadmap/claves-y-mfa.md)) |
