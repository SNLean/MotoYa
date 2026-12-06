---
tipo: roadmap
grupo: Ley y tiendas
estado: Pendiente
orden: 4
spec: Borrador
---
# Pedidos de acceso, rectificación y supresión

Circuito para los pedidos de acceso (10 días corridos) y de rectificación o supresión (5 días hábiles).

## Qué hace

Cualquier persona puede pedir ver, corregir o borrar sus datos, y el proyecto le responde a tiempo. Lo que se puede resolver dentro de la app se resuelve ahí, al instante. El resto entra por un mail de contacto, con un procedimiento escrito.

## Casos

- **Acceso:** desde *Mi perfil*, "Descargar mis datos" arma un archivo con todo lo que la app guarda de la persona:
  - su perfil;
  - sus publicaciones, comentarios y "me gusta";
  - sus artículos, pedidos y amistades;
  - los mensajes que mandó.
- **Rectificación:** desde *Mi perfil* se editan el nombre, la ciudad, la bio, el teléfono y la moto. El mail se cambia con la confirmación de Supabase Auth.
- **Supresión:** se borra la cuenta desde la app. Ver [Borrar la cuenta](borrar-la-cuenta.md).
- **Mail de contacto:** está publicado en la [política de privacidad](politica-de-privacidad-y-consentimiento.md), para lo que no se resuelve en la app.
- **Identidad:** antes de responder un pedido por mail, se comprueba que venga del mail de la cuenta.
- **Registro de cada pedido:**
  - fecha en que llegó;
  - tipo;
  - respuesta y fecha de la respuesta.

  Sirve para demostrar que se cumplieron los plazos. Se lleva fuera del repositorio, porque tiene datos personales.
- **Procedimiento escrito:** un documento en `docs/` dice quién atiende los pedidos y cómo se responden.

## Fuera de alcance

- Exportar los datos en un formato estándar para llevarlos a otra app (portabilidad): la Ley 25.326 no lo pide.

## Datos que toca

- **Lectura:** todas las tablas con datos de la persona, para el archivo de acceso. Solo lo suyo: de los chats, los mensajes que mandó ella, no los de las demás personas.
- **Edición:** `perfiles`, más una pantalla para editar los datos del perfil.
- **`src/lib/cuenta.ts`:** cambio de mail.
- **Documentos:** un documento nuevo con el procedimiento, más [producto.md](../producto.md) y [cuentas-y-login.md](../cuentas-y-login.md).

## Controles ISO y ley

- **Ley 25.326:**
  - art. 14: acceso, en 10 días corridos;
  - art. 15: la información tiene que ser clara y completa;
  - art. 16: rectificación y supresión, en 5 días hábiles.
- **ISO/IEC 27701:** derechos de quienes dan sus datos (acceso, corrección y borrado), con plazos y registro.
- **ISO/IEC 27001:** controles 5.34 (privacidad y protección de datos personales) y 5.33 (protección de los registros), por el registro de pedidos.

## Cómo se prueba

- **Jest:**
  - la función que arma el archivo de acceso, que no incluye datos de otras personas;
  - las validaciones de los campos que se pueden editar.
- **A mano:**
  - descargar los datos de una cuenta con publicaciones, pedidos y chats;
  - editar cada campo;
  - cambiar el mail.

## Preguntas abiertas

- **¿El archivo de acceso lo arma la app o se manda por mail?** Propuesta: lo arma la app.
- **¿Qué mail de contacto se publica y quién lo atiende?**
- **¿El DNI se puede corregir desde la app?** Propuesta: no, solo por pedido, comprobando la identidad, porque no puede haber dos cuentas con el mismo DNI.
- **¿Dónde se lleva el registro de pedidos?** Por ejemplo, en una planilla privada.

Parte del [camino hacia la certificación ISO](../roadmap.md#camino-hacia-la-certificación-iso).
