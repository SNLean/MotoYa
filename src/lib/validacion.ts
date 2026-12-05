/**
 * Validaciones de los formularios. Devuelven el mensaje de error a mostrar,
 * o `null` si el valor es válido.
 */

export const ANIO_MINIMO_MOTO = 1950;

const LETRAS = /^[A-Za-zÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ' ’-]*$/;
/** Formato Mercosur para motos (desde 2016): A123BCD. */
const PATENTE_MERCOSUR = /^[A-Z]\d{3}[A-Z]{3}$/;
/** Formato anterior para motos (1995–2016): 123ABC. */
const PATENTE_ANTERIOR = /^\d{3}[A-Z]{3}$/;

export function soloDigitos(valor: string): string {
  return valor.replace(/\D/g, '');
}

export function normalizarDni(valor: string): string {
  return soloDigitos(valor);
}

export function normalizarPatente(valor: string): string {
  return valor.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function validarNombre(valor: string, campo: 'nombre' | 'apellido'): string | null {
  const texto = valor.trim();
  if (!texto) return campo === 'nombre' ? 'Ingresá tu nombre.' : 'Ingresá tu apellido.';
  if (texto.length < 2) return 'Tiene que tener al menos 2 letras.';
  if (texto.length > 40) return 'Tiene que tener como máximo 40 caracteres.';
  if (!LETRAS.test(texto)) return 'Usá solo letras.';
  return null;
}

export function validarDni(valor: string): string | null {
  if (/[^\d.\s]/.test(valor.trim())) return 'Usá solo números.';
  const dni = normalizarDni(valor);
  if (!dni) return 'Ingresá tu DNI.';
  if (dni.length < 7 || dni.length > 8) return 'El DNI tiene 7 u 8 números.';
  return null;
}

export function validarPatente(valor: string): string | null {
  const patente = normalizarPatente(valor);
  if (!patente) return 'Ingresá la patente.';
  if (!PATENTE_MERCOSUR.test(patente) && !PATENTE_ANTERIOR.test(patente)) {
    return 'Formato inválido. Ej.: A123BCD o 123ABC.';
  }
  return null;
}

export function validarAnio(valor: string, anioActual = new Date().getFullYear()): string | null {
  const texto = valor.trim();
  if (!texto) return 'Ingresá el año.';
  if (!/^\d{4}$/.test(texto)) return 'Usá 4 números, por ejemplo 2021.';
  const anio = Number(texto);
  const maximo = anioActual + 1;
  if (anio < ANIO_MINIMO_MOTO || anio > maximo) {
    return `Tiene que estar entre ${ANIO_MINIMO_MOTO} y ${maximo}.`;
  }
  return null;
}

export function validarRequerido(valor: string, mensaje: string, maximo = 60): string | null {
  const texto = valor.trim();
  if (!texto) return mensaje;
  if (texto.length > maximo) return `Tiene que tener como máximo ${maximo} caracteres.`;
  return null;
}

export function validarPrecio(valor: string): string | null {
  const texto = valor.trim();
  if (!texto) return 'Ingresá un precio.';
  if (/[^\d.\s]/.test(texto)) return 'Usá solo números, sin centavos.';
  const precio = Number(soloDigitos(texto));
  if (!precio) return 'El precio tiene que ser mayor a 0.';
  if (precio > 999_999_999) return 'El precio es demasiado alto.';
  return null;
}

export type Errores<T extends string> = Partial<Record<T, string>>;

export type DatosPersonalesForm = { nombre: string; apellido: string; dni: string };

export function validarDatosPersonales(
  datos: DatosPersonalesForm,
): Errores<keyof DatosPersonalesForm> {
  return limpiar({
    nombre: validarNombre(datos.nombre, 'nombre'),
    apellido: validarNombre(datos.apellido, 'apellido'),
    dni: validarDni(datos.dni),
  });
}

export type MotoForm = { marca: string; modelo: string; anio: string; patente: string };

export function validarMoto(datos: MotoForm, anioActual?: number): Errores<keyof MotoForm> {
  return limpiar({
    marca: validarRequerido(datos.marca, 'Ingresá la marca.', 30),
    modelo: validarRequerido(datos.modelo, 'Ingresá el modelo.', 40),
    anio: validarAnio(datos.anio, anioActual),
    patente: validarPatente(datos.patente),
  });
}

export function hayErrores(errores: Record<string, string | undefined>): boolean {
  return Object.values(errores).some(Boolean);
}

function limpiar<T extends string>(resultado: Record<T, string | null>): Errores<T> {
  const errores: Errores<T> = {};
  for (const clave of Object.keys(resultado) as T[]) {
    const mensaje = resultado[clave];
    if (mensaje) errores[clave] = mensaje;
  }
  return errores;
}
