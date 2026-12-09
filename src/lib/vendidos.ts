import type { Articulo } from '@/types/models';

/** Reglas de los artículos vendidos del Market (puras). */

/** Un artículo vendido sigue a la vista, con la etiqueta «Vendido», durante 10 minutos. */
export const VENDIDO_A_LA_VISTA_MS = 10 * 60 * 1000;

/** Momento (en ms) en que un artículo vendido se borra, o `null` si no está vendido. */
export function seBorraEn(articulo: Pick<Articulo, 'vendidoEn'>): number | null {
  if (!articulo.vendidoEn) return null;
  const vendido = Date.parse(articulo.vendidoEn);
  return Number.isNaN(vendido) ? null : vendido + VENDIDO_A_LA_VISTA_MS;
}

/** Si el artículo ya pasó sus 10 minutos de vendido y hay que borrarlo. */
export function estaVencido(articulo: Pick<Articulo, 'vendidoEn'>, ahora: number): boolean {
  const limite = seBorraEn(articulo);
  return limite !== null && ahora >= limite;
}

/** El próximo momento en que hay que borrar un vendido, o `null` si no hay ninguno. */
export function proximoVencimiento(
  articulos: readonly Pick<Articulo, 'vendidoEn'>[],
): number | null {
  let proximo: number | null = null;
  for (const articulo of articulos) {
    const limite = seBorraEn(articulo);
    if (limite !== null && (proximo === null || limite < proximo)) proximo = limite;
  }
  return proximo;
}
