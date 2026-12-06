/**
 * Estilo propio del mapa de la pestaña Mapa (decisión docs/decisiones/0016):
 * hecho desde cero sobre las capas abiertas de OpenMapTiles, con los colores de
 * «El saludo» (docs/identidad-visual.md). Lleva adentro la línea de la ruta y tu
 * ubicación, así el mapa se redibuja entero con cada cambio y pasar de claro a
 * oscuro no los pierde. Es una función pura: la prueban los tests sin mapa.
 */
import type {
  ExpressionSpecification,
  FilterSpecification,
  GeoJSONSourceSpecification,
  LayerSpecification,
  StyleSpecification,
} from 'maplibre-gl';

import { Colors } from '@/constants/theme';
import type { Coordenada } from '@/lib/paradas';

/** Calles de OpenStreetMap en el formato OpenMapTiles, servidas por OpenFreeMap: gratis y sin clave. */
export const CALLES = 'https://tiles.openfreemap.org/planet';

/** Letras de los nombres. OpenFreeMap sirve Noto Sans; Archivo queda para más adelante. */
export const LETRAS = 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf';

const LETRA = ['Noto Sans Regular'];
const LETRA_FUERTE = ['Noto Sans Bold'];

export type DatosDelMapa = {
  esquema: 'light' | 'dark';
  /** Lo que une las paradas: el camino por las calles, o una recta punteada mientras no lo hay. */
  linea: { puntos: Coordenada[]; recta: boolean };
  /** Dónde estás, si diste permiso. Vive solo en memoria. */
  ubicacion: Coordenada | null;
};

/** Nombre en castellano si OpenStreetMap lo tiene; si no, el de siempre. */
const NOMBRE: ExpressionSpecification = ['coalesce', ['get', 'name:es'], ['get', 'name']];

const VACIO: GeoJSONSourceSpecification = {
  type: 'geojson',
  data: { type: 'FeatureCollection', features: [] },
};

const aPar = ({ latitude, longitude }: Coordenada): [number, number] => [longitude, latitude];

function fuenteDeLinea(puntos: Coordenada[]): GeoJSONSourceSpecification {
  if (puntos.length < 2) return VACIO;
  return {
    type: 'geojson',
    data: {
      type: 'Feature',
      properties: {},
      geometry: { type: 'LineString', coordinates: puntos.map(aPar) },
    },
  };
}

function fuenteDeUbicacion(ubicacion: Coordenada | null): GeoJSONSourceSpecification {
  if (!ubicacion) return VACIO;
  return {
    type: 'geojson',
    data: {
      type: 'Feature',
      properties: {},
      geometry: { type: 'Point', coordinates: aPar(ubicacion) },
    },
  };
}

/** Ancho que crece con el zoom: `[zoom, ancho]` en píxeles. */
function ancho(...pasos: [number, number][]): ExpressionSpecification {
  return [
    'interpolate',
    ['exponential', 1.5],
    ['zoom'],
    ...pasos.flat(),
  ] as ExpressionSpecification;
}

const deClase = (...clases: string[]): FilterSpecification => [
  'match',
  ['get', 'class'],
  clases,
  true,
  false,
];

/** Calles por jerarquía: las grandes se distinguen por el ancho, no por otro color. */
const CALLES_POR_NIVEL: {
  id: string;
  clases: string[];
  desde: number;
  anchos: [number, number][];
}[] = [
  {
    id: 'servicio',
    clases: ['service', 'track'],
    desde: 15,
    anchos: [
      [15, 1],
      [18, 8],
    ],
  },
  {
    id: 'menor',
    clases: ['minor'],
    desde: 12,
    anchos: [
      [12, 0.5],
      [14, 3],
      [18, 16],
    ],
  },
  {
    id: 'media',
    clases: ['secondary', 'tertiary'],
    desde: 9,
    anchos: [
      [9, 0.5],
      [12, 2],
      [14, 5],
      [18, 22],
    ],
  },
  {
    id: 'principal',
    clases: ['primary'],
    desde: 7,
    anchos: [
      [7, 0.5],
      [12, 3],
      [14, 6],
      [18, 26],
    ],
  },
  {
    id: 'ruta',
    clases: ['motorway', 'trunk'],
    desde: 5,
    anchos: [
      [5, 0.5],
      [10, 2.5],
      [14, 8],
      [18, 30],
    ],
  },
];

/** Mapa base: tierra, agua, parques, edificios, calles, límites y nombres. */
function capasDeBase(c: (typeof Colors)['light' | 'dark']): LayerSpecification[] {
  const bordes: LayerSpecification[] = CALLES_POR_NIVEL.map(({ id, clases, desde, anchos }) => ({
    id: `calle-${id}-borde`,
    type: 'line',
    source: 'openmaptiles',
    'source-layer': 'transportation',
    minzoom: desde,
    filter: deClase(...clases),
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: {
      'line-color': id === 'ruta' || id === 'principal' ? c.borderStrong : c.border,
      'line-width': ancho(...anchos.map(([z, a]): [number, number] => [z, a + 2])),
    },
  }));

  const calles: LayerSpecification[] = CALLES_POR_NIVEL.map(({ id, clases, desde, anchos }) => ({
    id: `calle-${id}`,
    type: 'line',
    source: 'openmaptiles',
    'source-layer': 'transportation',
    minzoom: desde,
    filter: deClase(...clases),
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': c.card, 'line-width': ancho(...anchos) },
  }));

  return [
    { id: 'fondo', type: 'background', paint: { 'background-color': c.background } },
    {
      id: 'verde',
      type: 'fill',
      source: 'openmaptiles',
      'source-layer': 'landcover',
      filter: deClase('wood', 'grass', 'farmland'),
      paint: { 'fill-color': c.primarySoft, 'fill-opacity': 0.5 },
    },
    {
      id: 'parques',
      type: 'fill',
      source: 'openmaptiles',
      'source-layer': 'park',
      paint: { 'fill-color': c.primarySoft, 'fill-opacity': 0.8 },
    },
    {
      id: 'barrios',
      type: 'fill',
      source: 'openmaptiles',
      'source-layer': 'landuse',
      filter: deClase('residential', 'suburb', 'neighbourhood'),
      paint: { 'fill-color': c.backgroundElement, 'fill-opacity': 0.4 },
    },
    {
      id: 'agua',
      type: 'fill',
      source: 'openmaptiles',
      'source-layer': 'water',
      paint: { 'fill-color': c.borderStrong, 'fill-opacity': 0.35 },
    },
    {
      id: 'rios',
      type: 'line',
      source: 'openmaptiles',
      'source-layer': 'waterway',
      minzoom: 8,
      paint: {
        'line-color': c.borderStrong,
        'line-opacity': 0.35,
        'line-width': ancho([8, 0.5], [14, 2], [18, 6]),
      },
    },
    {
      id: 'edificios',
      type: 'fill',
      source: 'openmaptiles',
      'source-layer': 'building',
      minzoom: 15,
      paint: { 'fill-color': c.backgroundSelected, 'fill-opacity': 0.7 },
    },
    {
      id: 'limites',
      type: 'line',
      source: 'openmaptiles',
      'source-layer': 'boundary',
      filter: ['all', ['<=', ['get', 'admin_level'], 4], ['!=', ['get', 'maritime'], 1]],
      paint: {
        'line-color': c.borderStrong,
        'line-dasharray': [3, 2],
        'line-width': ancho([3, 0.5], [10, 1.5]),
      },
    },
    ...bordes,
    ...calles,
    {
      id: 'nombres-de-calles',
      type: 'symbol',
      source: 'openmaptiles',
      'source-layer': 'transportation_name',
      minzoom: 14,
      layout: {
        'symbol-placement': 'line',
        'text-field': NOMBRE,
        'text-font': LETRA,
        'text-size': 12,
      },
      paint: {
        'text-color': c.textSecondary,
        'text-halo-color': c.background,
        'text-halo-width': 1.5,
      },
    },
    {
      id: 'nombres-de-barrios',
      type: 'symbol',
      source: 'openmaptiles',
      'source-layer': 'place',
      minzoom: 12,
      filter: deClase('suburb', 'neighbourhood', 'quarter'),
      layout: { 'text-field': NOMBRE, 'text-font': LETRA, 'text-size': 12 },
      paint: {
        'text-color': c.textSecondary,
        'text-halo-color': c.background,
        'text-halo-width': 1.5,
      },
    },
    {
      id: 'nombres-de-pueblos',
      type: 'symbol',
      source: 'openmaptiles',
      'source-layer': 'place',
      minzoom: 8,
      filter: deClase('town', 'village'),
      layout: { 'text-field': NOMBRE, 'text-font': LETRA, 'text-size': 13 },
      paint: { 'text-color': c.text, 'text-halo-color': c.background, 'text-halo-width': 1.5 },
    },
    {
      id: 'nombres-de-ciudades',
      type: 'symbol',
      source: 'openmaptiles',
      'source-layer': 'place',
      minzoom: 4,
      filter: deClase('city'),
      layout: { 'text-field': NOMBRE, 'text-font': LETRA_FUERTE, 'text-size': 15 },
      paint: { 'text-color': c.text, 'text-halo-color': c.background, 'text-halo-width': 2 },
    },
  ];
}

/** Estilo completo para MapLibre, con la línea de la ruta y tu ubicación arriba de todo. */
export function estiloDelMapa({ esquema, linea, ubicacion }: DatosDelMapa): StyleSpecification {
  const c = Colors[esquema];
  const lineaDeRuta = { 'line-color': c.primary, 'line-width': 4 } as const;

  return {
    version: 8,
    name: 'MotoYa',
    glyphs: LETRAS,
    sources: {
      openmaptiles: { type: 'vector', url: CALLES },
      linea: fuenteDeLinea(linea.puntos),
      ubicacion: fuenteDeUbicacion(ubicacion),
    },
    layers: [
      ...capasDeBase(c),
      {
        id: 'linea-ruta',
        type: 'line',
        source: 'linea',
        layout: {
          visibility: linea.recta ? 'none' : 'visible',
          'line-cap': 'round',
          'line-join': 'round',
        },
        paint: lineaDeRuta,
      },
      {
        id: 'linea-recta',
        type: 'line',
        source: 'linea',
        layout: { visibility: linea.recta ? 'visible' : 'none' },
        // En múltiplos del ancho: trazos y huecos de 8 px.
        paint: { ...lineaDeRuta, 'line-dasharray': [2, 2] },
      },
      {
        id: 'ubicacion-borde',
        type: 'circle',
        source: 'ubicacion',
        paint: { 'circle-color': c.card, 'circle-radius': 9 },
      },
      {
        id: 'ubicacion-punto',
        type: 'circle',
        source: 'ubicacion',
        paint: { 'circle-color': c.primary, 'circle-radius': 6 },
      },
    ],
  };
}
