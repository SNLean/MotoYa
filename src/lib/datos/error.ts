/** Error de una lectura o escritura en Supabase, con un mensaje listo para la pantalla. */
export class ErrorDatos extends Error {}

/** El mensaje para mostrar: el del error si es nuestro; si no, uno general. */
export function mensajeDeError(error: unknown): string {
  return error instanceof ErrorDatos ? error.message : 'Algo salió mal. Probá de nuevo.';
}
