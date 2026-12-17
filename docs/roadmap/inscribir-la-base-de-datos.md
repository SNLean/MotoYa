---
area: Privacidad
clase: Roadmap
tipo: roadmap
grupo: Ley y tiendas
estado: En curso
orden: 3
---
# Inscribir la base de datos

**13/12/2026 — Preparación local.** El titular eligió preparar la documentación ahora y realizar la inscripción antes del lanzamiento público en Argentina. No se inició el trámite. Como ya se usan cuentas reales, confirmar cuanto antes si corresponde presentar el registro ahora.

## Ficha de trabajo para la declaración

| Campo | Borrador para cotejar con el formulario |
| --- | --- |
| Responsable | Persona humana, sector privado. Completar nombre, CUIT y domicilio directamente en TAD. Contacto: `privacidad@motosargentina.com`. |
| Nombre propuesto | MotoYa — Usuarios y comunidad. Confirmar si hay que separar bases por finalidad. |
| Finalidad | Gestionar cuentas y permisos, conectar motociclistas, publicar artículos en Market, intercambiar mensajes, brindar navegación y avisos viales y atender reportes. |
| Origen y datos | Registro y perfil, datos de contacto, DNI, moto y patente, publicaciones y medios, relaciones, mensajes, búsquedas, lugares guardados y avisos. Distinguir ubicación usada en tiempo real de datos guardados. Cotejar con el [modelo](../modelo-de-datos.md). |
| Acceso | Perfil público limitado, mensajes para integrantes, Historias para amistades autorizadas durante 24 h y archivo privado del autor. Revisar [permisos y pruebas](../codigo/persistencia.md). |
| Proveedores | Supabase en Estados Unidos para cuentas y datos reales; Hostinger en Brasil para medios de Historias y búsqueda de direcciones. Alemania corresponde al segundo proyecto. Completar proveedores de correo, autenticación, mapas y rutas según el [texto fuente](../../sitio-fuente/paginas/privacidad.html). |
| Seguridad | Autenticación, políticas por fila y autorización de medios privados. Adjuntar evidencia de controles y [restauración](plan-pro-entornos-y-backups.md) una vez verificados. |
| Derechos | [Acceso, rectificación y supresión](pedidos-de-acceso-rectificacion-y-supresion.md) por correo. Verificar el flujo de [baja](borrar-la-cuenta.md) antes de declararlo operativo. |

## Antes de presentar

- [ ] Conciliar los plazos por dato con la [política](politica-de-privacidad-y-consentimiento.md). La desactivación recuperable de 360 días, la eliminación definitiva sin espera y los respaldos de 30 días son planes, no garantías actuales. Revisar también la necesidad de guardar fecha de nacimiento, IP y dispositivo.
- [ ] Documentar la base para las [transferencias internacionales](https://www.argentina.gob.ar/transferencias-internacionales), en particular a Brasil. Verificar contratos y alcance del consentimiento.
- [ ] Con clave fiscal nivel 2 o superior, consultar si ya existe un código y, si corresponde, [inscribir al responsable privado](https://www.argentina.gob.ar/servicio/inscribir-un-responsable-de-bases-de-datos-personales-privadas). Guardar el código fuera del repositorio.
- [ ] Con ese código, [registrar las bases privadas](https://www.argentina.gob.ar/registrar-bases-de-datos-personales-privadas). Guardar la constancia de aprobación y usar el número asignado a la base en la política, no el código del responsable.

Ambos trámites son gratuitos y sin vencimiento. Actualizar la declaración cuando cambien los datos informados.

Parte del [camino hacia la certificación ISO](../roadmap.md#camino-hacia-la-certificación-iso).
