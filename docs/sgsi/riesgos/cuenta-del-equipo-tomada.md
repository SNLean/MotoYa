---
tipo: riesgo
probabilidad: 2
impacto: 3
tratamiento: Reducir
controles: "5.17, 8.2, 8.5"
estado: Pendiente
revisado: 2026-12-06
---
# Alguien entra a una cuenta del equipo

- **Qué puede pasar:** alguien consigue la contraseña de una cuenta del equipo en Supabase, GitHub, Expo, Apple o Google, por ejemplo con un mail falso. Con Supabase lee toda la base; con GitHub cambia el código; con Expo, Apple o Google publica una versión falsa de la app.
- **A qué afecta:** a todos los datos personales y a los [proveedores](../README.md#proveedores) de esas cuentas.
- **Cómo se trata:** verificación en dos pasos en todas las cuentas del proyecto y ninguna cuenta compartida ([Claves de Supabase y verificación en dos pasos](../../roadmap/claves-y-mfa.md)). Las cuentas de cada proveedor y si tienen verificación en dos pasos quedan en la sección *Cuentas* de su nota.
- **Riesgo que queda:** con verificación en dos pasos en todas: probabilidad 1, nivel 3.
