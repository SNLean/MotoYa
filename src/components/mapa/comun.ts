import { tramosDeLaRuta, type Coordenada, type Parada } from '@/lib/paradas';

/** Lo mismo para el mapa del teléfono (`mapa-de-paradas.tsx`) y el de la web (`.web.tsx`). */
export type PropsDelMapa = {
  /** Dónde estás, si diste permiso. Vive solo en memoria (decisión 0015). */
  ubicacion: Coordenada | null;
  paradas: Parada[];
  /** Camino por las calles. Sin él, las paradas se unen con una línea punteada recta. */
  ruta: Coordenada[] | null;
  /** Mantener apretado (teléfono) o hacer clic (web) en un punto del mapa. */
  onElegirPunto: (coordenada: Coordenada) => void;
  /** Alto del panel de paradas, que tapa la parte de abajo del mapa. */
  margenAbajo: number;
};

/** Sin ubicación, el mapa arranca en el Obelisco. */
export const CENTRO_INICIAL: Coordenada = { latitude: -34.6037, longitude: -58.3816 };

/** Encuadre al acercarse a tu ubicación (unos 5 km de alto). */
export const ACERCAMIENTO = 0.05;

/** Línea que une las paradas: punteada mientras no hay camino por las calles. */
export function puntosDeLaLinea(
  ubicacion: Coordenada | null,
  paradas: Parada[],
  ruta: Coordenada[] | null,
): { puntos: Coordenada[]; recta: boolean } {
  if (ruta) return { puntos: ruta, recta: false };
  const tramos = tramosDeLaRuta(ubicacion, paradas);
  if (!tramos) return { puntos: [], recta: true };
  return { puntos: [tramos.origen, ...tramos.intermedias, tramos.destino], recta: true };
}
