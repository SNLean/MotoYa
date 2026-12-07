/**
 * Estilo propio del mapa de la pestaña Mapa (decisión docs/decisiones/0016):
 * hecho desde cero sobre las capas abiertas de OpenMapTiles. Es siempre claro,
 * con `ColoresDelMapa`; la ruta y tu ubicación van con la paleta clara de la app
 * (docs/identidad-visual.md). Lleva adentro la línea de la ruta y tu ubicación,
 * así el mapa se redibuja entero con cada cambio. Es una función pura: la
 * prueban los tests sin mapa.
 */
import type {
  ExpressionSpecification,
  FilterSpecification,
  GeoJSONSourceSpecification,
  LayerSpecification,
  StyleSpecification,
} from 'maplibre-gl';

import { Colors, ColoresDelMapa } from '@/constants/theme';
import type { Coordenada } from '@/lib/paradas';

/** Calles de OpenStreetMap en el formato OpenMapTiles, servidas por OpenFreeMap: gratis y sin clave. */
export const CALLES = 'https://tiles.openfreemap.org/planet';

/**
 * Créditos de los datos de las calles. Van fijos acá y no salen de lo que manda
 * OpenFreeMap: así se ven aunque no haya conexión, y la licencia de OpenStreetMap
 * (ODbL) pide que se vean siempre, con el enlace a sus derechos.
 */
export const CREDITOS = [
  '<a href="https://openfreemap.org" target="_blank">OpenFreeMap</a>',
  '<a href="https://www.openmaptiles.org/" target="_blank">© OpenMapTiles</a>',
  '<a href="https://www.openstreetmap.org/copyright" target="_blank">© OpenStreetMap</a>',
].join(' ');

/** Letras de los nombres. OpenFreeMap sirve Noto Sans; Archivo queda para más adelante. */
export const LETRAS = 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf';

const LETRA = ['Noto Sans Regular'];
const LETRA_FUERTE = ['Noto Sans Bold'];

export type DatosDelMapa = {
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

const M = ColoresDelMapa;

/** Calles por jerarquía: más anchas cuanto más grandes; avenidas y autopistas, con color. */
const CALLES_POR_NIVEL: {
  id: string;
  clases: string[];
  desde: number;
  anchos: [number, number][];
  color: string;
  borde: string;
}[] = [
  {
    id: 'servicio',
    clases: ['service', 'track'],
    desde: 15,
    anchos: [
      [15, 1],
      [18, 8],
    ],
    color: M.calle,
    borde: M.bordeDeCalle,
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
    color: M.calle,
    borde: M.bordeDeCalle,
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
    color: M.calle,
    borde: M.bordeDeCalle,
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
    color: M.avenida,
    borde: M.bordeDeAvenida,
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
    color: M.autopista,
    borde: M.bordeDeAutopista,
  },
];

/** Mapa base: tierra, agua, parques, edificios, calles, límites y nombres. */
function capasDeBase(): LayerSpecification[] {
  const bordes: LayerSpecification[] = CALLES_POR_NIVEL.map(
    ({ id, clases, desde, anchos, borde }) => ({
      id: `calle-${id}-borde`,
      type: 'line',
      source: 'openmaptiles',
      'source-layer': 'transportation',
      minzoom: desde,
      filter: deClase(...clases),
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': borde,
        'line-width': ancho(...anchos.map(([z, a]): [number, number] => [z, a + 2])),
      },
    }),
  );

  const calles: LayerSpecification[] = CALLES_POR_NIVEL.map(
    ({ id, clases, desde, anchos, color }) => ({
      id: `calle-${id}`,
      type: 'line',
      source: 'openmaptiles',
      'source-layer': 'transportation',
      minzoom: desde,
      filter: deClase(...clases),
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': color, 'line-width': ancho(...anchos) },
    }),
  );

  return [
    { id: 'fondo', type: 'background', paint: { 'background-color': M.tierra } },
    {
      id: 'verde',
      type: 'fill',
      source: 'openmaptiles',
      'source-layer': 'landcover',
      filter: deClase('wood', 'grass', 'farmland'),
      paint: { 'fill-color': M.campo },
    },
    {
      id: 'parques',
      type: 'fill',
      source: 'openmaptiles',
      'source-layer': 'park',
      paint: { 'fill-color': M.parque },
    },
    {
      id: 'barrios',
      type: 'fill',
      source: 'openmaptiles',
      'source-layer': 'landuse',
      filter: deClase('residential', 'suburb', 'neighbourhood'),
      paint: { 'fill-color': M.barrio },
    },
    {
      id: 'agua',
      type: 'fill',
      source: 'openmaptiles',
      'source-layer': 'water',
      paint: { 'fill-color': M.agua },
    },
    {
      id: 'rios',
      type: 'line',
      source: 'openmaptiles',
      'source-layer': 'waterway',
      minzoom: 8,
      paint: {
        'line-color': M.agua,
        'line-width': ancho([8, 0.5], [14, 2], [18, 6]),
      },
    },
    {
      id: 'edificios',
      type: 'fill',
      source: 'openmaptiles',
      'source-layer': 'building',
      minzoom: 15,
      paint: { 'fill-color': M.edificio },
    },
    {
      id: 'limites',
      type: 'line',
      source: 'openmaptiles',
      'source-layer': 'boundary',
      filter: ['all', ['<=', ['get', 'admin_level'], 4], ['!=', ['get', 'maritime'], 1]],
      paint: {
        'line-color': M.limite,
        'line-dasharray': [3, 2],
        'line-width': ancho([3, 0.5], [10, 1.5]),
      },
    },
    {
      id: 'trenes',
      type: 'line',
      source: 'openmaptiles',
      'source-layer': 'transportation',
      minzoom: 11,
      filter: deClase('rail', 'transit'),
      paint: { 'line-color': M.tren, 'line-width': ancho([11, 0.5], [18, 3]) },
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
        'text-color': M.nombreSuave,
        'text-halo-color': M.halo,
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
        'text-color': M.nombreSuave,
        'text-halo-color': M.halo,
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
      paint: { 'text-color': M.nombre, 'text-halo-color': M.halo, 'text-halo-width': 1.5 },
    },
    {
      id: 'nombres-de-ciudades',
      type: 'symbol',
      source: 'openmaptiles',
      'source-layer': 'place',
      minzoom: 4,
      filter: deClase('city'),
      layout: { 'text-field': NOMBRE, 'text-font': LETRA_FUERTE, 'text-size': 15 },
      paint: { 'text-color': M.nombre, 'text-halo-color': M.halo, 'text-halo-width': 2 },
    },
  ];
}

/** Estilo completo para MapLibre, con la línea de la ruta y tu ubicación arriba de todo. */
export function estiloDelMapa({ linea, ubicacion }: DatosDelMapa): StyleSpecification {
  const c = Colors.light;
  const porCalles = linea.recta ? 'none' : 'visible';

  return {
    version: 8,
    name: 'MotoYa',
    glyphs: LETRAS,
    sources: {
      openmaptiles: { type: 'vector', url: CALLES, attribution: CREDITOS },
      linea: fuenteDeLinea(linea.puntos),
      ubicacion: fuenteDeUbicacion(ubicacion),
    },
    layers: [
      ...capasDeBase(),
      {
        id: 'linea-ruta-borde',
        type: 'line',
        source: 'linea',
        layout: { visibility: porCalles, 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': M.calle, 'line-width': 9 },
      },
      {
        id: 'linea-ruta',
        type: 'line',
        source: 'linea',
        layout: { visibility: porCalles, 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': c.primary, 'line-width': 5 },
      },
      {
        id: 'linea-recta',
        type: 'line',
        source: 'linea',
        layout: { visibility: linea.recta ? 'visible' : 'none' },
        // En múltiplos del ancho: trazos y huecos de 8 px.
        paint: { 'line-color': c.primary, 'line-width': 4, 'line-dasharray': [2, 2] },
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
