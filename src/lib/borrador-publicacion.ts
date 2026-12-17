import type { BorradorRuta } from '@/lib/ruta-compartida';

/** Lo que alguien dejó escrito sin publicar: lo encuentra igual al volver a «Nueva publicación». */
export type BorradorPublicacion = { texto: string; fotos: string[]; ruta?: BorradorRuta };

const VACIO: BorradorPublicacion = { texto: '', fotos: [] };
let guardado: { de: string; borrador: BorradorPublicacion } | undefined;

export function leerBorrador(de: string): BorradorPublicacion {
  return guardado?.de === de ? guardado.borrador : VACIO;
}

export function guardarBorrador(de: string, borrador: BorradorPublicacion) {
  const vacio = !borrador.texto.trim() && !borrador.fotos.length && !borrador.ruta;
  guardado = vacio ? undefined : { de, borrador };
}

export function hayBorrador(de: string) {
  return guardado?.de === de;
}
