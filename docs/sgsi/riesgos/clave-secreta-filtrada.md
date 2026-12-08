---
tipo: riesgo
probabilidad: 1
impacto: 3
tratamiento: Reducir
controles: "5.17, 8.24"
estado: Pendiente
revisado: 2026-12-06
---
# Se filtra la clave secreta de Supabase o quedan activas las claves viejas

- **Qué puede pasar:** la clave secreta de Supabase se saltea la RLS. Si termina en el código, en un chat o en una captura, quien la tenga lee y cambia toda la base. Además, crear claves nuevas no apaga las viejas.
- **A qué afecta:** a todos los datos que guarda [Supabase](../proveedores/supabase.md).
- **Cómo se trata:**
  - la app solo lleva la clave publicable, que limita la RLS, y las variables reales van en `.env.local`, que no se sube a GitHub;
  - falta deshabilitar las claves viejas a mano ([Claves de Supabase y verificación en dos pasos](../../roadmap/claves-y-mfa.md)).
- **Riesgo que queda:** con las claves viejas deshabilitadas, nivel 3, por la gravedad. Se acepta con esta razón: la clave secreta no se usa en ningún lado del proyecto.
