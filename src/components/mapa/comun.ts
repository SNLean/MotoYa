import { tramosDeLaRuta, type Coordenada, type Parada } from '@/lib/paradas';

/** Lo que la pantalla Mapa le pasa al mapa (`mapa-de-paradas.tsx`, un componente DOM). */
export type PropsDelMapa = {
  /** Dónde estás, si diste permiso. Vive solo en memoria (decisión 0016). */
  ubicacion: Coordenada | null;
  paradas: Parada[];
  /** Camino por las calles. Sin él, las paradas se unen con una línea punteada recta. */
  ruta: Coordenada[] | null;
  /** El del teléfono: el mapa se pinta con la paleta clara u oscura. */
  esquema: 'light' | 'dark';
  /** El teléfono pide reducir movimiento: la cámara salta en lugar de deslizarse. */
  sinMovimiento: boolean;
  /** Alto del panel de paradas, que tapa la parte de abajo del mapa. */
  margenAbajo: number;
  /**
   * Mantener apretado (teléfono) o hacer clic (web) en un punto del mapa. Es
   * asíncrona porque cruza de la vista web a la app.
   */
  onElegirPunto: (coordenada: Coordenada) => Promise<void>;
  /** Opciones de la vista web en el teléfono (`expo/dom`). */
  dom?: import('expo/dom').DOMProps;
};

/** Sin ubicación, el mapa arranca en el Obelisco. */
export const CENTRO_INICIAL: Coordenada = { latitude: -34.6037, longitude: -58.3816 };

/** Zoom al ir a tu ubicación: se ven las calles del barrio. */
export const ZOOM_EN_TU_UBICACION = 14;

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
