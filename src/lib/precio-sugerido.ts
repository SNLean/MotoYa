/**
 * Precio sugerido de un pedido de viaje o de envío (decisión
 * docs/decisiones/0019): busca el origen y el destino escritos con el buscador
 * del teléfono, pide la ruta en moto a la función `calcular-ruta` y usa el
 * precio que ella calcula por los kilómetros y los minutos de la ruta. Las
 * coordenadas y la ruta no se guardan: el pedido sigue con el texto escrito y
 * con el precio que elija quien pide.
 */
import { Platform } from 'react-native';

import { buscarDireccion } from '@/lib/direcciones';
import type { Coordenada, Tramos } from '@/lib/paradas';
import { hayRutaPorLasCalles, pedirRuta, type Ruta } from '@/lib/ruta';

/**
 * Hace falta la ruta por las calles (con Supabase) y el buscador del teléfono,
 * que no anda en la web.
 */
export const hayPrecioSugerido = hayRutaPorLasCalles && Platform.OS !== 'web';

export type PrecioSugerido = { precio: number; distanciaMetros: number; duracionSegundos: number };

export const MENSAJES_DE_PRECIO = {
  origen: 'No encontramos el «Desde». Probá con la calle y la altura, o con el barrio y la ciudad.',
  destino:
    'No encontramos el «Hasta». Probá con la calle y la altura, o con el barrio y la ciudad.',
  buscador: 'No pudimos buscar las direcciones. Revisá la conexión y probá de nuevo.',
  sinPrecio: 'El precio sugerido todavía no está configurado en el servidor.',
};

type Dependencias = {
  buscar: (texto: string) => Promise<Coordenada | null>;
  trazar: (tramos: Tramos) => Promise<Ruta>;
};

/**
 * Busca las dos direcciones, pide la ruta y devuelve el precio sugerido. Si
 * algo falla, el error trae el mensaje para mostrar. Recibe de afuera el
 * buscador y la ruta para que las pruebas no salgan a la red.
 */
export async function sugerirPrecio(
  origen: string,
  destino: string,
  { buscar = buscarDireccion, trazar = pedirRuta }: Partial<Dependencias> = {},
): Promise<PrecioSugerido> {
  let puntos: [Coordenada | null, Coordenada | null];
  try {
    puntos = await Promise.all([buscar(origen), buscar(destino)]);
  } catch {
    throw new Error(MENSAJES_DE_PRECIO.buscador);
  }
  const [desde, hasta] = puntos;
  if (!desde) throw new Error(MENSAJES_DE_PRECIO.origen);
  if (!hasta) throw new Error(MENSAJES_DE_PRECIO.destino);

  // Si falla, `ErrorDeRuta` ya trae su mensaje en castellano.
  const ruta = await trazar({ origen: desde, intermedias: [], destino: hasta });
  if (typeof ruta.precioSugerido !== 'number') throw new Error(MENSAJES_DE_PRECIO.sinPrecio);
  return {
    precio: ruta.precioSugerido,
    distanciaMetros: ruta.distanciaMetros,
    duracionSegundos: ruta.duracionSegundos,
  };
}
