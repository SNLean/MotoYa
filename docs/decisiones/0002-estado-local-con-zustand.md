---
area: Ingeniería
clase: Decisión
tipo: decision
estado: Aceptada
fecha: 2026-12-05
---
# 0002 — Estado local con Zustand y AsyncStorage hasta tener servidor

## Contexto

En la primera etapa se quería recorrer la app completa y validar las pantallas antes de montar un servidor.

## Decisión

Guardar todo el estado en un único store de Zustand (`src/store/app-store.ts`), persistido en el teléfono con AsyncStorage. Al registrarse se carga una comunidad de prueba (`src/data/semilla.ts`). Todas las modificaciones de datos pasan por acciones del store.

## Consecuencias

- La app funciona de punta a punta sin servidor, y la lógica se puede probar sin pantallas.
- Lo que publica una persona solo lo ve ella, en su teléfono.
- Como todas las escrituras están en un solo lugar, pasar a Supabase (etapa 1 del [roadmap](../roadmap.md)) es reemplazar esas acciones por llamadas al servidor sin tocar cada pantalla.
- Si cambia la forma de los datos guardados hay que subir la versión del store y agregar una migración, para no romper a quien ya tiene datos en el teléfono.
- Con Supabase, la [decisión 0028](0028-datos-de-la-comunidad-en-supabase.md) la reemplaza en parte: el store sigue, como caché de la base. En modo de prueba esta decisión sigue igual.
