/**
 * Sugerencias mientras se escribe la marca y el modelo de la moto: qué opciones
 * mostrar y cuándo completar sola la palabra. Funciones puras, con pruebas.
 */
import { CATALOGO_MOTOS } from '@/data/motos';

/** Letras que hay que escribir antes de que el campo se complete solo. */
export const LETRAS_PARA_COMPLETAR = 2;

export const MARCAS = CATALOGO_MOTOS.map((m) => m.marca);

/** Para comparar: minúsculas, sin tildes y solo letras y números («XR-150 l» → «xr150l»). */
export function normalizarBusqueda(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // las tildes que separó NFD
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

/**
 * Lo escrito coincide si una opción empieza así, o alguna de sus palabras:
 * «titan» encuentra «CG 150 Titan» y «ns 200» encuentra «Rouser NS 200», pero
 * «ya» no encuentra «Royal Enfield» (sí «Yamaha»).
 */
export function coincide(opcion: string, texto: string): boolean {
  const buscado = normalizarBusqueda(texto);
  const palabras = opcion.split(/[\s-]+/);
  return palabras.some((_, i) =>
    normalizarBusqueda(palabras.slice(i).join('')).startsWith(buscado),
  );
}

/** Los modelos que se sugieren para una marca (ninguno si la marca no está en la lista). */
export function modelosDe(marca: string): readonly string[] {
  const buscada = normalizarBusqueda(marca);
  if (!buscada) return [];
  return CATALOGO_MOTOS.find((m) => normalizarBusqueda(m.marca) === buscada)?.modelos ?? [];
}

/**
 * Qué opciones mostrar para lo escrito: las que coinciden. Vacío, se muestran
 * todas. Si ya es una de las opciones, también todas, con la elegida primero:
 * así se ve sin deslizar y es fácil cambiar de opinión.
 */
export function sugerir(texto: string, opciones: readonly string[]): readonly string[] {
  const buscado = normalizarBusqueda(texto);
  if (!buscado) return opciones;
  const elegida = opciones.find((o) => normalizarBusqueda(o) === buscado);
  if (elegida) return [elegida, ...opciones.filter((o) => o !== elegida)];
  return opciones.filter((o) => coincide(o, buscado));
}

/**
 * Si al escribir queda una sola opción, devuelve esa opción escrita como en la
 * lista; si no, lo que escribió la persona. Al borrar nunca completa: si no,
 * no se podría corregir.
 */
export function autocompletar(
  anterior: string,
  nuevo: string,
  opciones: readonly string[],
): string {
  if (nuevo.length <= anterior.length) return nuevo;
  const buscado = normalizarBusqueda(nuevo);
  if (buscado.length < LETRAS_PARA_COMPLETAR) return nuevo;
  const quedan = opciones.filter((o) => coincide(o, buscado));
  return quedan.length === 1 ? quedan[0] : nuevo;
}
