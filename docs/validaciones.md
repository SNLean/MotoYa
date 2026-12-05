# Validaciones y formatos

## Validaciones de formularios

Viven en `src/lib/validacion.ts`. Cada función devuelve el mensaje de error que se muestra en pantalla, o nada si el valor es válido. Están cubiertas por pruebas en `src/lib/__tests__/validacion.test.ts`.

| Campo | Regla | Ejemplo válido |
| --- | --- | --- |
| **Nombre / apellido** | Obligatorio, entre 2 y 40 caracteres, solo letras (acepta tildes, espacios, apóstrofo y guion). | `María José` |
| **DNI** | 7 u 8 números. Acepta puntos y espacios, pero se guardan solo los números. | `35.123.456` → `35123456` |
| **Patente de moto** | Formato Mercosur (desde 2016) `A123BCD` o anterior (1995–2016) `123ABC`. Se pasa a mayúsculas y se quitan espacios y guiones. | `a 123 bcd` → `A123BCD` |
| **Año de la moto** | 4 números, entre 1950 y el año próximo. | `2021` |
| **Marca / modelo** | Obligatorios, hasta 30 y 40 caracteres. | `Honda` / `Wave 110` |
| **Precio** | Obligatorio, solo números (sin centavos), mayor a 0 y hasta 999.999.999. | `1.350.000` |

## Formatos de presentación

Viven en `src/lib/formato.ts` (con pruebas en `src/lib/__tests__/formato.test.ts`).

| Qué | Cómo se muestra |
| --- | --- |
| Precio | `$ 1.350.000` (pesos, separador de miles con punto) |
| DNI | `35.123.456` (solo en el perfil propio) |
| Patente | `A 123 BCD` o `123 ABC` (solo en el perfil propio) |
| Moto | `Honda XR 150L (2021)` |
| Fechas | `recién`, `hace 5 min`, `hace 3 h`, `hace 2 d`, y desde una semana: `4 dic` |
