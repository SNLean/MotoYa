---
tipo: dato-personal
donde: El teléfono y Supabase Auth
proveedores: "Supabase, AWS"
visibilidad: Nadie
finalidad: Mantener la sesión abierta
conservacion: Hasta cerrar sesión o hasta que vence
obligatorio: Sí
sensible: No
base-legal: Por decidir
revisado: 2026-12-06
---
# Sesión

Los tokens que entrega Supabase Auth al ingresar: el de acceso, el de renovación y, mientras se ingresa con Google o con un enlace del mail, el verificador de PKCE. Con ellos se entra a la cuenta.

- **Dónde está:**
  - en el teléfono, cifrada con AES-256-GCM, con la clave en el almacenamiento seguro del sistema ([decisión 0008](../../decisiones/0008-perfil-en-almacenamiento-seguro.md));
  - en la web, en `localStorage`, sin cifrar, como en cualquier sitio;
  - en Supabase Auth, que registra cada sesión abierta.
- **Quién la ve:** nadie.
- **Al cerrar sesión** se borra del teléfono y Supabase la da por terminada.
