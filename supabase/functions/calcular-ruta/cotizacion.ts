/**
 * Precio sugerido de un viaje o un envío en moto, por los kilómetros y los
 * minutos de la ruta de Valhalla (decisión docs/decisiones/0019). Lo calcula la
 * función `calcular-ruta`, así la tarifa cambia publicando de nuevo la función,
 * sin una versión nueva de la app. Es una sugerencia: quien pide puede ofrecer
 * otro precio.
 */

export type Tarifa = {
  /** Lo que se cobra por salir, en pesos. */
  bajada: number;
  porKm: number;
  porMinuto: number;
  /** Ningún viaje sale menos que esto. */
  minimo: number;
  /** El precio se redondea hacia arriba a este múltiplo. */
  redondeo: number;
};

/**
 * Tarifa en pesos argentinos. Son valores iniciales para probar: el dueño los
 * revisa antes de abrir la app y cada vez que cambian los precios
 * (docs/motoya-maps.md#cotización).
 */
export const TARIFA: Tarifa = {
  bajada: 1500,
  porKm: 450,
  porMinuto: 60,
  minimo: 2500,
  redondeo: 100,
};

/**
 * Precio sugerido para una ruta. Cuenta los minutos además de los kilómetros:
 * a igual distancia, una ruta lenta (calles en lugar de avenidas) ocupa más
 * tiempo de quien maneja.
 */
export function cotizar(
  distanciaMetros: number,
  duracionSegundos: number,
  tarifa = TARIFA,
): number {
  const km = distanciaMetros / 1000;
  const minutos = duracionSegundos / 60;
  const bruto = tarifa.bajada + km * tarifa.porKm + minutos * tarifa.porMinuto;
  const redondeado = Math.ceil(bruto / tarifa.redondeo) * tarifa.redondeo;
  return Math.max(tarifa.minimo, redondeado);
}
