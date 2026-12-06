---
tipo: roadmap
grupo: Seguridad técnica
estado: Pendiente
orden: 4
spec: Borrador
---
# Seguridad por fila (RLS) y Realtime

- Políticas de seguridad por fila (RLS) en cada tabla nueva, con pruebas de que una persona no lee los datos de otra.
- Permisos para los canales de Realtime de los chats.
- Revisar el Security Advisor de Supabase en cada entrega.

## Qué hace

Cada tabla de Supabase deja leer y cambiar solo lo que le corresponde a cada persona, y hay pruebas automáticas que lo demuestran. Los mensajes de un chat en tiempo real solo los reciben sus miembros.

## Casos

- **Cada tabla nueva nace con RLS activada** y sin permisos para quien no tiene sesión (`anon`), como `perfiles`.
- **Cada tabla tiene una política por operación:** leer, crear, editar y borrar. Lo que no está permitido queda prohibido.
- **Reglas mínimas (propuesta):**
  - perfil privado: cada persona lee y edita solo el suyo, como hoy;
  - perfil público, publicaciones, comentarios, artículos y pedidos: los lee cualquiera con sesión, y solo quien los creó los edita o los borra;
  - aceptar un pedido: lo hace una función de la base que controla que quien acepta tenga moto, que no sea quien lo pidió y que el pedido esté `buscando`. No se permite editar el pedido directamente;
  - solicitudes de amistad: las ven solo quien la manda y quien la recibe;
  - chats y mensajes: solo los miembros los leen y escriben.
- **Realtime:** los canales de los chats son privados, y una política sobre `realtime.messages` deja entrar solo a los miembros.
- **Pruebas en el CI:** cada tabla tiene pruebas de que una persona no lee, no edita ni borra lo de otra, y de que sin sesión no se lee nada.
- **Security Advisor:** antes de cada entrega se revisa el de Supabase, y no queda ningún aviso de seguridad sin resolver o sin explicar en el PR.

## Fuera de alcance

- Cifrado de punta a punta de los chats.
- Roles de administración o de moderación.

## Datos que toca

- Los archivos de `supabase/schemas/`, con una política por operación.
- Las pruebas de la base, en una carpeta nueva dentro de `supabase/`.
- `.github/workflows/ci.yml`, para correrlas.
- Documentos: [desarrollo.md](../desarrollo.md) (cómo se corren) y [arquitectura.md](../arquitectura.md).

## Controles ISO y ley

- **Acceso:** controles 5.15 (control de acceso), 5.18 (derechos de acceso) y 8.3 (restricción del acceso a la información).
- **Pruebas:** control 8.29 (pruebas de seguridad en el desarrollo y la aceptación).
- **Security Advisor:** control 8.8 (gestión de vulnerabilidades técnicas).
- **Ley 25.326:** arts. 9 (seguridad) y 10 (confidencialidad).

## Cómo se prueba

- **Pruebas de la base:** con la CLI de Supabase (`supabase test db`, que usa pgTAP), contra una base local.
- **Cada prueba entra como dos personas, A y B,** y comprueba que B no puede leer, editar ni borrar lo de A.
- **Realtime:** a mano, con dos cuentas. Quien no es miembro de un chat no recibe sus mensajes.

## Preguntas abiertas

- **¿Las pruebas de la base corren en el CI?** La CLI de Supabase levanta la base con Docker y suma unos minutos a cada PR.
- **Si corren, ¿en qué job?** En el mismo job *Lint, tipos y pruebas*, o en uno nuevo que habría que sumar a la protección de `main`.
- **¿La CLI de Supabase se suma como dependencia de desarrollo** o se corre con `npx`?

Parte del [camino hacia la certificación ISO](../roadmap.md#camino-hacia-la-certificación-iso).
