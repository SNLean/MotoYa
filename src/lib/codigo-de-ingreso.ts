/**
 * Código por mail para ingresar (decisión docs/decisiones/0029). Cada sesión
 * nueva confirma el ingreso con un código de 6 cifras que llega por mail y vence
 * a los 10 minutos; hasta entonces la base no deja ver ni escribir nada. El
 * código lo genera y lo guarda (solo su hash) la base, y lo manda la función de
 * Supabase `mandar-codigo`. En modo de prueba no existe.
 */
import { FunctionsHttpError } from '@supabase/supabase-js';

import { supabase } from '@/lib/supabase';

export const LARGO_DEL_CODIGO = 6;

/** Deja solo las cifras, hasta 6 (por si se pega con espacios o guiones). */
export function normalizarCodigo(texto: string): string {
  return texto.replace(/\D/g, '').slice(0, LARGO_DEL_CODIGO);
}

export type ResultadoDelCodigo = 'ok' | 'incorrecto' | 'vencido' | 'sin-intentos' | 'sin-codigo';

const MENSAJES_DEL_CODIGO: Record<Exclude<ResultadoDelCodigo, 'ok'>, string> = {
  incorrecto: 'Ese código no es. Revisalo y probá de nuevo.',
  vencido: 'El código venció. Pedí otro.',
  'sin-intentos': 'Probaste demasiadas veces con ese código. Pedí otro.',
  'sin-codigo': 'No hay un código pedido para esta sesión. Pedí otro.',
};

export function mensajeDelCodigo(resultado: Exclude<ResultadoDelCodigo, 'ok'>): string {
  return MENSAJES_DEL_CODIGO[resultado];
}

/** Lo que dice la pantalla cuando no se pudo mandar el mail, según lo que contestó la función. */
export function mensajeDeEnvio(estado: number | null, cuerpo: unknown): string {
  const codigo =
    typeof cuerpo === 'object' && cuerpo !== null && 'error' in cuerpo ? cuerpo.error : null;
  if (codigo === 'muchos-codigos') return 'Pediste muchos códigos. Probá de nuevo en una hora.';
  if (codigo === 'sin-configurar' || estado === 404) {
    return 'El envío de códigos todavía no está configurado en el servidor.';
  }
  if (estado === 401) return 'Tu sesión venció. Volvé a ingresar.';
  return 'No pudimos mandarte el código. Revisá tu conexión y probá de nuevo.';
}

export class ErrorDelCodigo extends Error {
  constructor(mensaje: string) {
    super(mensaje);
    this.name = 'ErrorDelCodigo';
  }
}

/** Pide un código nuevo por mail; el anterior deja de servir. */
export async function mandarCodigo(): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.functions.invoke('mandar-codigo', { method: 'POST' });
  if (!error) return;
  if (error instanceof FunctionsHttpError) {
    const respuesta = error.context as Response;
    const cuerpo = await respuesta.json().catch(() => null);
    throw new ErrorDelCodigo(mensajeDeEnvio(respuesta.status, cuerpo));
  }
  throw new ErrorDelCodigo(mensajeDeEnvio(null, null));
}

/** Revisa el código de esta sesión. Si es el bueno, la sesión ya puede ver los datos. */
export async function verificarCodigo(codigo: string): Promise<ResultadoDelCodigo> {
  if (!supabase) return 'ok';
  const { data, error } = await supabase.rpc('verificar_codigo_de_ingreso', { codigo });
  if (error) throw new ErrorDelCodigo('No pudimos revisar el código. Revisá tu conexión.');
  return data as ResultadoDelCodigo;
}

/** ¿Esta sesión ya puso el código? Corta con error si no se pudo preguntar. */
export async function sesionVerificada(): Promise<boolean> {
  if (!supabase) return true;
  const { data, error } = await supabase.rpc('mi_sesion_esta_verificada');
  if (error) throw new ErrorDelCodigo('No pudimos revisar tu sesión. Revisá tu conexión.');
  return data === true;
}
