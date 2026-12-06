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

/** Saca espacios de más: "  Lucía   Fernández " → "Lucía Fernández". */
export function normalizarNombreCompleto(valor: string): string {
  return valor.trim().replace(/\s+/g, ' ');
}

export function validarNombreCompleto(valor: string): string | null {
  const texto = normalizarNombreCompleto(valor);
  if (!texto) return 'Ingresá tu nombre y apellido.';
  if (texto.length > 80) return 'Tiene que tener como máximo 80 caracteres.';
  if (!LETRAS.test(texto)) return 'Usá solo letras.';
  const palabras = texto.split(' ');
  if (palabras.length < 2 || palabras.some((p) => p.length < 2)) {
    return 'Ingresá nombre y apellido. Ej.: Lucía Fernández.';
  }
  return null;
}

export function normalizarEmail(valor: string): string {
  return valor.trim().toLowerCase();
}

export function validarEmail(valor: string): string | null {
  const email = normalizarEmail(valor);
  if (!email) return 'Ingresá tu mail.';
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return 'Revisá el mail. Ej.: lucia@gmail.com.';
  }
  return null;
}

/**
 * Teléfono argentino a 10 números (código de área + número), sin +54, sin 9,
 * sin 0 y sin 15: "+54 9 11 2345-6789", "011 2345-6789" → "1123456789".
 * El 15 solo se puede sacar con seguridad cuando viene después del 0 del
 * código de área de Buenos Aires (011 15…); en otros casos se valida el largo.
 */
export function normalizarTelefono(valor: string): string {
  let numero = soloDigitos(valor);
  if (numero.startsWith('54')) numero = numero.slice(2);
  if (numero.length === 11 && numero.startsWith('9')) numero = numero.slice(1);
  if (numero.startsWith('0')) numero = numero.slice(1);
  if (numero.length === 12 && numero.startsWith('1115')) numero = `11${numero.slice(4)}`;
  return numero;
}

export function validarTelefono(valor: string): string | null {
  const texto = valor.trim();
  if (!texto) return 'Ingresá tu teléfono.';
  if (/[^\d\s()+-]/.test(texto)) return 'Usá solo números.';
  if (normalizarTelefono(texto).length !== 10) {
    return 'Ingresá código de área y número, sin 0 ni 15. Ej.: 11 2345 6789.';
  }
  return null;
}

export const LARGO_MINIMO_CONTRASENA = 8;

export function validarContrasena(valor: string): string | null {
  if (!valor) return 'Ingresá una contraseña.';
  if (valor.length < LARGO_MINIMO_CONTRASENA) {
    return `Tiene que tener al menos ${LARGO_MINIMO_CONTRASENA} caracteres.`;
  }
  if (valor.length > 72) return 'Tiene que tener como máximo 72 caracteres.';
  if (!/[A-Za-z]/.test(valor) || !/\d/.test(valor)) return 'Usá letras y números.';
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

export type DatosPersonalesForm = { nombreCompleto: string; dni: string; telefono: string };

export function validarDatosPersonales(
  datos: DatosPersonalesForm,
): Errores<keyof DatosPersonalesForm> {
  return limpiar({
    nombreCompleto: validarNombreCompleto(datos.nombreCompleto),
    dni: validarDni(datos.dni),
    telefono: validarTelefono(datos.telefono),
  });
}

export type CuentaForm = { email: string; contrasena: string; repetir: string };

export function validarCuenta(datos: CuentaForm): Errores<keyof CuentaForm> {
  return limpiar({
    email: validarEmail(datos.email),
    contrasena: validarContrasena(datos.contrasena),
    repetir: validarRepetida(datos.repetir, datos.contrasena),
  });
}

export type ContrasenaNuevaForm = { contrasena: string; repetir: string };

/** Al recuperar la cuenta, la contraseña nueva sigue las mismas reglas que al crearla. */
export function validarContrasenaNueva(
  datos: ContrasenaNuevaForm,
): Errores<keyof ContrasenaNuevaForm> {
  return limpiar({
    contrasena: validarContrasena(datos.contrasena),
    repetir: validarRepetida(datos.repetir, datos.contrasena),
  });
}

function validarRepetida(repetir: string, contrasena: string): string | null {
  if (repetir === contrasena) return null;
  return repetir ? 'Las contraseñas no coinciden.' : 'Repetí la contraseña.';
}

export type IngresoForm = { email: string; contrasena: string };

/** Al ingresar solo se pide que estén los datos; la cuenta la valida Supabase. */
export function validarIngreso(datos: IngresoForm): Errores<keyof IngresoForm> {
  return limpiar({
    email: validarEmail(datos.email),
    contrasena: datos.contrasena ? null : 'Ingresá tu contraseña.',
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

/** «¿Tenés moto?» se contesta antes de seguir: sí o todavía no. */
export function validarTieneMoto(tieneMoto: boolean | null): string | null {
  return tieneMoto === null ? 'Elegí si tenés moto o todavía no.' : null;
}

export function hayErrores(errores: Record<string, string | undefined>): boolean {
  return Object.values(errores).some(Boolean);
}

/**
 * Saca el error de los campos que cambiaron: mientras corregís, el campo deja de
 * marcarse en rojo. Se vuelve a validar al tocar el botón del formulario.
 */
export function quitarErroresEditados<F extends Record<string, string>>(
  errores: Errores<Extract<keyof F, string>>,
  antes: F,
  despues: F,
): Errores<Extract<keyof F, string>> {
  const quedan = { ...errores };
  for (const campo of Object.keys(errores) as Extract<keyof F, string>[]) {
    if (antes[campo] !== despues[campo]) delete quedan[campo];
  }
  return quedan;
}

function limpiar<T extends string>(resultado: Record<T, string | null>): Errores<T> {
  const errores: Errores<T> = {};
  for (const clave of Object.keys(resultado) as T[]) {
    const mensaje = resultado[clave];
    if (mensaje) errores[clave] = mensaje;
  }
  return errores;
}
