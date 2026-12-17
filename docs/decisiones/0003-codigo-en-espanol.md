---
area: Ingeniería
clase: Decisión
tipo: decision
estado: Aceptada
fecha: 2026-12-05
---
# 0003 — Código y textos en español

## Contexto

La app es para Argentina y el equipo habla español. El dominio (patente, DNI, pedidos, market) tiene nombres propios que se pierden al traducirlos.

## Decisión

Escribir en español los nombres de tipos, funciones, acciones y comentarios (`publicarArticulo`, `MiPerfil`, `useRelacion`), y los textos de la app en español de Argentina, con voseo ("publicás", "tenés").

## Consecuencias

- El código usa las mismas palabras que el producto y que esta documentación.
- Lo que viene de librerías (React, Expo) sigue en inglés; la mezcla es esperada.
- Todo código nuevo tiene que seguir esta convención.
