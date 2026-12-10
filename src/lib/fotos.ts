/** Reglas de las fotos de un artículo del Market (puras, sin tocar archivos). */

/** Mínimo para publicar: sin foto no se puede vender. */
export const MIN_FOTOS = 1;
/** Máximo por artículo, para cuidar el espacio del teléfono (y del servidor, después). */
export const MAX_FOTOS = 10;

/** La portada es la primera foto. */
export function portadaDe(fotos: readonly string[]): string | undefined {
  return fotos[0];
}

/** Cuántas fotos más se pueden sumar. */
export function lugaresLibres(fotos: readonly string[]): number {
  return Math.max(0, MAX_FOTOS - fotos.length);
}

/** Suma fotos al final, sin repetir ni pasarse de `MAX_FOTOS`. */
export function agregarFotos(fotos: readonly string[], nuevas: readonly string[]): string[] {
  const resultado = [...fotos];
  for (const foto of nuevas) {
    if (resultado.length >= MAX_FOTOS) break;
    if (!resultado.includes(foto)) resultado.push(foto);
  }
  return resultado;
}

/** Saca la foto de la posición `indice`. */
export function quitarFoto(fotos: readonly string[], indice: number): string[] {
  return fotos.filter((_, i) => i !== indice);
}

/** Mueve la foto de `desde` a `hasta` (los demás se corren). Fuera de rango, no cambia nada. */
export function moverFoto(fotos: readonly string[], desde: number, hasta: number): string[] {
  const enRango = (i: number) => Number.isInteger(i) && i >= 0 && i < fotos.length;
  if (!enRango(desde) || !enRango(hasta) || desde === hasta) return [...fotos];
  const resultado = [...fotos];
  const [foto] = resultado.splice(desde, 1);
  resultado.splice(hasta, 0, foto);
  return resultado;
}

/** Error de validación del formulario, o `null` si las fotos alcanzan. */
export function validarFotos(fotos: readonly string[]): string | null {
  if (fotos.length < MIN_FOTOS) return 'Sumá al menos una foto.';
  if (fotos.length > MAX_FOTOS) return `Podés subir hasta ${MAX_FOTOS} fotos.`;
  return null;
}

/**
 * Las fotos guardadas en el teléfono se anotan como `motoya-foto:<archivo>` y no con su
 * ruta `file://` completa, porque en iOS la carpeta de la app cambia de ruta al actualizarla.
 */
const PREFIJO_GUARDADA = 'motoya-foto:';

export function referenciaDeFotoGuardada(archivo: string): string {
  return `${PREFIJO_GUARDADA}${archivo}`;
}

/** Nombre del archivo de una foto guardada en el teléfono, o `null` si no es una. */
export function archivoDeFotoGuardada(foto: string): string | null {
  if (!foto.startsWith(PREFIJO_GUARDADA)) return null;
  const archivo = foto.slice(PREFIJO_GUARDADA.length);
  // Solo un nombre de archivo: nada de carpetas ni «..».
  return /^[\w-]+\.jpg$/.test(archivo) ? archivo : null;
}

/**
 * Con Supabase, las fotos van al bucket `fotos-articulos` (carpeta de quien vende) y se
 * anotan como `motoya-servidor:<cuenta>/<archivo>.jpg` (decisión 0028).
 */
const PREFIJO_SERVIDOR = 'motoya-servidor:';

export function referenciaDeFotoEnServidor(ruta: string): string {
  return `${PREFIJO_SERVIDOR}${ruta}`;
}

/** Ruta dentro del bucket de una foto subida, o `null` si no es una. */
export function rutaDeFotoEnServidor(foto: string): string | null {
  if (!foto.startsWith(PREFIJO_SERVIDOR)) return null;
  const ruta = foto.slice(PREFIJO_SERVIDOR.length);
  // Una carpeta (el id de la cuenta) y un archivo: nada de «..».
  return /^[0-9a-f-]{36}\/[\w-]+\.jpg$/.test(ruta) ? ruta : null;
}
