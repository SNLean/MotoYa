/** Rebajas de precio de los artículos del Market (puro). */

/**
 * Precio anterior que queda después de cambiar el precio de `antes` a `nuevo`.
 * - Si baja, se tacha el precio más alto que tuvo (el anterior que ya había, o `antes`).
 * - Si sube pero sigue debajo de ese precio, la rebaja sigue.
 * - Si llega o pasa ese precio, ya no hay rebaja (`undefined`).
 */
export function precioAnteriorTrasCambio(
  antes: { precio: number; precioAnterior?: number },
  nuevo: number,
): number | undefined {
  const referencia = Math.max(antes.precioAnterior ?? antes.precio, antes.precio);
  return nuevo < referencia ? referencia : undefined;
}

/** Si el artículo tiene una rebaja para mostrar. */
export function estaRebajado(articulo: { precio: number; precioAnterior?: number }): boolean {
  return articulo.precioAnterior !== undefined && articulo.precioAnterior > articulo.precio;
}
