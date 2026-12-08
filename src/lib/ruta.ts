/**
 * Ruta por las calles entre las paradas de la pestaña Mapa. La pide la función
 * de Supabase `calcular-ruta`, que tiene la clave de Stadia Maps y solo atiende a
 * quien tiene sesión (decisión docs/decisiones/0016). La pantalla la pide sola
 * cuando cambian las paradas; las paradas y tu ubicación no se guardan.
 */
import { FunctionsHttpError } from '@supabase/supabase-js';

import type { Coordenada, Tramos } from '@/lib/paradas';
import { supabase } from '@/lib/supabase';

/** En modo de prueba (sin Supabase) no hay ruta por las calles: van en línea recta. */
export const hayRutaPorLasCalles = supabase !== null;

export type Ruta = { puntos: Coordenada[]; distanciaMetros: number; duracionSegundos: number };

export type MotivoDeRuta = 'sin-servidor' | 'sin-sesion' | 'sin-ruta' | 'sin-configurar' | 'red';

export class ErrorDeRuta extends Error {
  constructor(readonly motivo: MotivoDeRuta) {
    super(MENSAJES[motivo]);
    this.name = 'ErrorDeRuta';
  }
}

const MENSAJES: Record<MotivoDeRuta, string> = {
  'sin-servidor':
    'La ruta por las calles anda con una cuenta de MotoYa. En modo de prueba, las paradas van en línea recta.',
  'sin-sesion': 'Tu sesión venció. Volvé a ingresar para trazar la ruta.',
  'sin-ruta': 'No encontramos un camino en moto entre esas paradas. Probá moverlas.',
  'sin-configurar': 'Las rutas todavía no están configuradas en el servidor.',
  red: 'No pudimos trazar la ruta. Revisá la conexión y probá de nuevo.',
};

/**
 * Numera los pedidos de ruta: solo vale la respuesta del último. Una que llega
 * tarde, de paradas viejas o de antes de saber dónde estás, se descarta.
 */
export function crearTurnos() {
  let ultimo = 0;
  return {
    nuevo: () => ++ultimo,
    esElUltimo: (turno: number) => turno === ultimo,
  };
}

/**
 * Motivo de una respuesta con error: manda el código de la función
 * (supabase/functions/calcular-ruta) y, si el pedido no llegó a ella, el estado.
 */
export function motivoDeRespuesta(estado: number, cuerpo: unknown): MotivoDeRuta {
  const codigo =
    typeof cuerpo === 'object' && cuerpo !== null && 'error' in cuerpo ? cuerpo.error : null;
  if (codigo === 'sin-ruta') return 'sin-ruta';
  if (codigo === 'sin-clave') return 'sin-configurar';
  if (estado === 401) return 'sin-sesion';
  // Un 404 sin código de la función: la función no está publicada.
  if (estado === 404) return 'sin-configurar';
  return 'red';
}

export async function pedirRuta(tramos: Tramos): Promise<Ruta> {
  if (!supabase) throw new ErrorDeRuta('sin-servidor');
  const { data, error } = await supabase.functions.invoke<Ruta>('calcular-ruta', { body: tramos });
  if (error) {
    if (!(error instanceof FunctionsHttpError)) throw new ErrorDeRuta('red');
    const respuesta = error.context as Response;
    const cuerpo: unknown = await respuesta.json().catch(() => null);
    throw new ErrorDeRuta(motivoDeRespuesta(respuesta.status, cuerpo));
  }
  if (!data || !Array.isArray(data.puntos)) throw new ErrorDeRuta('red');
  return data;
}
