/**
 * El aviso de error de las acciones que no tienen un formulario donde mostrarlo (agregar
 * un amigo, aceptar una solicitud…). Lo muestra `AvisoDeError`, arriba de todo.
 */
import { create } from 'zustand';

import { mensajeDeError } from '@/lib/datos/error';

export const useAviso = create<{ mensaje: string | null }>(() => ({ mensaje: null }));

export function avisarError(error: unknown): void {
  useAviso.setState({ mensaje: mensajeDeError(error) });
}

export function cerrarAviso(): void {
  useAviso.setState({ mensaje: null });
}

/** Corre una acción y, si falla, muestra su error. */
export function conAviso<A extends unknown[]>(
  accion: (...args: A) => Promise<unknown>,
): (...args: A) => void {
  return (...args) => void accion(...args).catch(avisarError);
}
