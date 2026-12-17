---
area: Mapa
clase: Decisión
tipo: decision
estado: Aceptada
fecha: 2026-12-11
---
# 0031 — Hogar y Trabajo privados por cuenta

Excepción a la [decisión 0016](0016-mapa-propio-con-maplibre.md): el usuario puede guardar explícitamente dos lugares en su cuenta para usarlos desde otros dispositivos. No se construye un historial de destinos ni se guarda el recorrido GPS.

Cada lugar guarda su etiqueta, dirección y coordenadas en [Supabase](../../supabase/schemas/lugares_privados.sql) por HTTPS. Las [políticas por fila](https://supabase.com/docs/guides/database/postgres/row-level-security) limitan lectura y escritura a su titular con sesión verificada. No es cifrado de extremo a extremo: los administradores de la base tienen acceso. Se puede reemplazar o eliminar cada registro desde el [buscador](../../src/components/mapa/buscador-de-direcciones.tsx). Eliminar el perfil elimina ambos lugares.
