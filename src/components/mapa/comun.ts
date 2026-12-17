import type { Map as MapaBase } from 'maplibre-gl';
import type { MarcaVial } from '@/lib/alertas-viales';
import type { Navegacion } from '@/lib/indicaciones';

import { encuadreDeLaRuta, tramosDeLaRuta, type Coordenada, type Parada } from '@/lib/paradas';

/** Lo que la pantalla Mapa le pasa al mapa (`mapa-de-paradas.tsx`, un componente DOM). */
export type PropsDelMapa = {
  marcas: MarcaVial[];
  onVerAlertas: (ids: string[]) => Promise<void>;
  onCalle: (nombre: string) => Promise<void>;
  /** Dónde estás, si diste permiso. Vive solo en memoria (decisión 0016). */
  ubicacion: Coordenada | null;
  /** El punto elegido: se marca en el mapa. */
  destino: Parada | null;
  /**
   * Se tocó «Ir hacia»: recién ahí se une tu ubicación con el destino, por las
   * calles o, mientras no hay camino, con una línea punteada recta.
   */
  yendo: boolean;
  /** Camino por las calles. */
  ruta: Coordenada[] | null;
  vistaAerea: boolean;
  conductor: Navegacion['conductor'] | null;
  inicio: Navegacion['conductor'] | null;
  /** El teléfono pide reducir movimiento: la cámara salta en lugar de deslizarse. */
  sinMovimiento: boolean;
  /** Lo que se ve de la hoja de abajo, que tapa la parte de abajo del mapa. */
  margenAbajo: number;
  margenArriba: number;
  /**
   * Mantener apretado (teléfono) o hacer clic (web) en un punto del mapa. Es
   * asíncrona porque cruza de la vista web a la app.
   */
  onElegirPunto: (coordenada: Coordenada) => Promise<void>;
  /**
   * Tocar un enlace de los créditos en el teléfono. La vista web no los abre
   * bien (en Android taparían el mapa), así que los abre la app.
   */
  onAbrirEnlace: (direccion: string) => Promise<void>;
  /**
   * El mapa ya muestra las calles (o no pudo bajarlas): la pantalla saca
   * «Cargando el mapa…». Avisa una sola vez.
   */
  onListo: () => Promise<void>;
  /** Opciones de la vista web en el teléfono (`expo/dom`). */
  dom?: import('expo/dom').DOMProps;
};

/** Sin ubicación, el mapa arranca en el Obelisco. */
export const CENTRO_INICIAL: Coordenada = { latitude: -34.6037, longitude: -58.3816 };

/** Zoom al ir a tu ubicación: se ven las calles del barrio. */
export const ZOOM_EN_TU_UBICACION = 14;

// Comparar con el último punto aceptado, no con la lectura anterior: así
// también se avanza cuando cada actualización individual es muy corta.
export function posicionEstable(
  anterior: PropsDelMapa['conductor'],
  actual: PropsDelMapa['conductor'],
  siguiendo: boolean,
) {
  if (!siguiendo) return null;
  if (!actual) return anterior;
  if (!anterior) return actual;
  const norte = (actual.latitude - anterior.latitude) * 111320;
  const este =
    (actual.longitude - anterior.longitude) * 111320 * Math.cos((actual.latitude * Math.PI) / 180);
  return Math.hypot(norte, este) < 4 ? anterior : actual;
}

/**
 * Lo que los créditos de las calles quedan desplegados al abrir el mapa, antes
 * de plegarse solos en el botón ⓘ. Si movés el mapa antes, MapLibre los pliega
 * en ese momento. Tres segundos, por pedido del dueño: la guía de créditos de
 * OpenStreetMap permite plegarlos solos recién a los cinco. Es un desvío
 * anotado en docs/roadmap/creditos-del-mapa.md (decisión 0018).
 */
export const CREDITOS_A_LA_VISTA_MS = 3000;

/**
 * Pliega los créditos en el botón ⓘ, igual que hace MapLibre cuando movés el
 * mapa (`_updateCompactMinimize` de su `AttributionControl`). Tocar el ⓘ los
 * vuelve a mostrar.
 */
export function plegarCreditos(contenedor: Pick<ParentNode, 'querySelector'>): void {
  contenedor
    .querySelector('.maplibregl-ctrl-attrib.maplibregl-compact')
    ?.classList.remove('maplibregl-compact-show');
}

/** Aire alrededor de la ruta al encuadrarla. */
const MARGEN_DE_LA_RUTA = 24;

/** Hasta dónde se acerca al encuadrar una ruta muy corta. */
const ZOOM_MAXIMO_DE_LA_RUTA = 16;

/**
 * Si el mapa corre en la vista web del teléfono. Expo define
 * `EXPO_DOM_HOST_OS` al montar el componente DOM, después de cargar sus
 * archivos: hay que preguntarlo cuando el mapa ya está armado, nunca al cargar.
 */
export function enElTelefono(): boolean {
  return Boolean(process.env.EXPO_DOM_HOST_OS);
}

/**
 * Si dos valores de los que cruzan a la vista web (listas, objetos, números,
 * textos y `null`) tienen el mismo contenido. En el teléfono, Expo manda todas
 * las propiedades de nuevo en cada render: las listas llegan nuevas aunque
 * nada haya cambiado.
 */
export function mismoContenido(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    return a.every((valor, i) => mismoContenido(valor, b[i]));
  }
  const claves = Object.keys(a);
  if (claves.length !== Object.keys(b).length) return false;
  return claves.every(
    (clave) =>
      clave in b &&
      mismoContenido((a as Record<string, unknown>)[clave], (b as Record<string, unknown>)[clave]),
  );
}

/**
 * Deja libre la parte que tapa la hoja de abajo y, si hay ruta, la encuadra
 * entera. Las dos cosas van juntas: si el margen cambiara después del
 * encuadre, la ruta quedaría cortada.
 */
export function encuadrar(
  mapa: Pick<MapaBase, 'setPadding' | 'fitBounds'>,
  ruta: Coordenada[] | null,
  margenAbajo: number,
  animar: boolean,
  margenArriba = 0,
  vistaAerea = false,
): void {
  mapa.setPadding({ top: margenArriba, right: 0, bottom: margenAbajo, left: 0 });
  const caja = ruta ? encuadreDeLaRuta(ruta) : null;
  if (!caja) return;
  mapa.fitBounds(caja, {
    padding: vistaAerea ? 44 : MARGEN_DE_LA_RUTA,
    ...(vistaAerea && { pitch: 0, bearing: 0, linear: true, duration: 300 }),
    maxZoom: ZOOM_MAXIMO_DE_LA_RUTA,
    animate: animar,
  });
}

/**
 * Línea de tu ubicación al destino, solo después de «Ir hacia»: punteada
 * mientras no hay camino por las calles.
 */
export function puntosDeLaLinea(
  ubicacion: Coordenada | null,
  destino: Parada | null,
  yendo: boolean,
  ruta: Coordenada[] | null,
): { puntos: Coordenada[]; recta: boolean } {
  if (ruta) return { puntos: ruta, recta: false };
  const tramos = yendo && destino ? tramosDeLaRuta(ubicacion, [destino]) : null;
  if (!tramos) return { puntos: [], recta: true };
  return { puntos: [tramos.origen, ...tramos.intermedias, tramos.destino], recta: true };
}
