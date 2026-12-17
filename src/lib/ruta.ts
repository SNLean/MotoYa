/**
 * Ruta en moto por las calles, desde tu ubicación hasta el destino de la
 * pestaña Mapa, o entre el origen y el destino de un pedido. La pide la función
 * de Supabase `calcular-ruta`, que tiene las claves de los proveedores (Stadia
 * Maps o el Valhalla propio) y solo atiende a quien tiene sesión (decisiones
 * docs/decisiones/0016 y 0019). La pantalla la pide al tocar «Ir hacia»
 * (decisión docs/decisiones/0018); el destino y tu ubicación no se guardan.
 */
import { FunctionsHttpError } from '@supabase/supabase-js';

import type { Coordenada, Tramos } from '@/lib/paradas';
import { supabase } from '@/lib/supabase';

/** En modo de prueba (sin Supabase) no hay ruta por las calles: van en línea recta. */
export const hayRutaPorLasCalles = supabase !== null;

export type Ruta = {
  puntos: Coordenada[];
  maniobras?: { indice: number; tipo: number; calle: string; instruccion: string }[];
  distanciaMetros: number;
  duracionSegundos: number;
  /**
   * Quién la calculó y el precio sugerido de un viaje así, en pesos. Opcionales:
   * una función publicada antes de la decisión 0019 no los manda.
   */
  proveedor?: 'stadia' | 'propio';
  precioSugerido?: number;
};

/** A quién nombrar como autor de la ruta. Sin el dato, es la función de antes: Stadia. */
export function nombreDelProveedor(ruta: Pick<Ruta, 'proveedor'>): string {
  return ruta.proveedor === 'propio' ? 'MotoYa' : 'Stadia Maps';
}

export type MotivoDeRuta =
  'sin-servidor' | 'sin-sesion' | 'sin-ruta' | 'sin-configurar' | 'tope' | 'red';

export class ErrorDeRuta extends Error {
  constructor(readonly motivo: MotivoDeRuta) {
    super(MENSAJES[motivo]);
    this.name = 'ErrorDeRuta';
  }
}

const MENSAJES: Record<MotivoDeRuta, string> = {
  'sin-servidor':
    'La ruta por las calles anda con una cuenta de MotoYa. En modo de prueba, va en línea recta.',
  'sin-sesion': 'Tu sesión venció. Volvé a ingresar para trazar la ruta.',
  'sin-ruta': 'No encontramos un camino en moto hasta ese destino. Probá con otro punto.',
  'sin-configurar': 'Las rutas todavía no están configuradas en el servidor.',
  tope: 'Pediste muchas rutas en la última hora. Probá de nuevo en un rato.',
  red: 'No pudimos trazar la ruta. Revisá la conexión y probá de nuevo.',
};

/**
 * Numera los pedidos de ruta: solo vale la respuesta del último. Una que llega
 * tarde, de un destino viejo, se descarta.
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
  if (codigo === 'tope') return 'tope';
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
