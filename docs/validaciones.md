---
area: Producto
clase: Guía
---
# Validaciones y formatos

## Validaciones de formularios

Viven en `src/lib/validacion.ts`. Cada función devuelve el mensaje de error que se muestra en pantalla, o nada si el valor es válido. Están cubiertas por pruebas en `src/lib/__tests__/validacion.test.ts`.

| Campo | Regla | Ejemplo válido |
| --- | --- | --- |
| **Nombre completo** | Obligatorio, hasta 80 caracteres, solo letras (acepta tildes, apóstrofo y guion), al menos dos palabras de 2 letras o más. Se sacan los espacios de más. | `María José Pérez` |
| **Mail** | Obligatorio, con formato `algo@dominio.ext`. Se guarda en minúsculas y sin espacios. | `Lucia@Gmail.com` → `lucia@gmail.com` |
| **Teléfono** | Celular o fijo argentino: código de área + número, 10 números. Se aceptan `+54`, `9`, `0`, espacios, guiones y paréntesis; el `15` solo se quita en `011 15…`. | `+54 9 11 2345-6789` → `1123456789` |
| **Contraseña** | Entre 8 y 72 caracteres, con letras y números. Se pide dos veces al crear la cuenta y al elegir una nueva después de *¿Olvidaste tu contraseña?*. Al ingresar solo se pide que no esté vacía. | `moto2026` |
| **DNI** | 7 u 8 números. Acepta puntos y espacios, pero se guardan solo los números. | `35.123.456` → `35123456` |
| **Patente de moto** | Formato Mercosur (desde 2016) `A123BCD` o anterior (1995–2016) `123ABC`. Se pasa a mayúsculas y se quitan espacios y guiones. | `a 123 bcd` → `A123BCD` |
| **Año de la moto** | 4 números, entre 1950 y el año próximo. | `2021` |
| **¿Tenés moto?** | Hay que elegir «Sí, tengo moto» o «Todavía no» antes de seguir (`validarTieneMoto`). | «Todavía no» |
| **Marca / modelo** | Obligatorios, hasta 30 y 40 caracteres. Mientras escribís se sugieren marcas y modelos (ver abajo), pero se puede escribir cualquiera. | `Honda` / `Wave 110` |
| **Precio** | Obligatorio, solo números (sin centavos), mayor a 0 y hasta 999.999.999. | `1.350.000` |
| **Fotos del artículo** | Entre 1 y 10 (`validarFotos` en `src/lib/fotos.ts`, con pruebas). Sin fotos: «Sumá al menos una foto.». La primera es la portada. `publicarArticulo` también lo revisa. Ver [market-y-fotos.md](market-y-fotos.md). | 3 fotos |

Los errores aparecen al tocar el botón del formulario («Siguiente», «Guardar», «Ingresar»). Mientras corregís un campo, su error se borra (`quitarErroresEditados`, con pruebas) y, si sigue mal, vuelve a aparecer al tocar el botón otra vez.

### Sugerencias de marca y modelo

Viven en `src/lib/sugerencias.ts` (con pruebas en `src/lib/__tests__/sugerencias.test.ts`) y la lista en `src/data/motos.ts`.

- **Qué se busca:** sin mayúsculas, tildes, espacios ni guiones, desde el principio de la marca o del modelo o de cualquiera de sus palabras. «titan» encuentra `CG 150 Titan` y «ns 200» encuentra `Rouser NS 200`, pero «ya» no encuentra `Royal Enfield`.
- **Qué se muestra:** sin nada escrito, todas; con algo escrito, las que coinciden; si lo escrito ya es una de las opciones, todas con esa primero. Los modelos son los de la marca elegida; si la marca no está en la lista, no se sugieren modelos.
- **Se completa solo** cuando, al escribir, queda una sola opción: con «ya» la marca pasa a `Yamaha` y con «xtz 2» el modelo pasa a `XTZ 250`. Hay que escribir al menos 2 letras y nunca se completa al borrar, así se puede corregir o escribir una moto que no está en la lista.

## Formatos de presentación

Viven en `src/lib/formato.ts` (con pruebas en `src/lib/__tests__/formato.test.ts`).

| Qué | Cómo se muestra |
| --- | --- |
| Precio | `$ 1.350.000` (pesos, separador de miles con punto) |
| DNI | `35.123.456` (solo en el perfil propio) |
| Teléfono | `11 2345-6789` o `351 123-4567` (solo en el perfil propio) |
| Iniciales del avatar | Primera letra de la primera y la última palabra del nombre: `Lucía Fernández` → `LF` |
| Patente | `A 123 BCD` o `123 ABC` (solo en el perfil propio) |
| Moto | `Honda XR 150L (2021)` |
| Fechas | `recién`, `hace 5 min`, `hace 3 h`, `hace 2 d`, y desde una semana: `4 dic` |
| Distancia de una ruta | `850 m`; desde 1 km, con un decimal y coma: `12,3 km`; desde 100 km, sin decimales: `123 km` |
| Duración de una ruta | `25 min`, `1 h` o `1 h 20 min`; nunca menos de `1 min` |
