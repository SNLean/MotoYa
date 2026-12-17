import { describe, expect, it } from '@jest/globals';
import type { LayerSpecification } from 'maplibre-gl';

import { Colors, ColoresDelMapa } from '@/constants/theme';
import {
  CALLES,
  CREDITOS,
  estiloDelMapa,
  LETRAS,
  LUGARES_CON_NOMBRE,
  type DatosDelMapa,
} from '@/lib/estilo-del-mapa';

const BASE: DatosDelMapa = {
  linea: { puntos: [], recta: true },
  ubicacion: null,
};

const a = { latitude: -31.4, longitude: -64.2 };
const b = { latitude: -31.5, longitude: -64.3 };

const capa = (capas: LayerSpecification[], id: string) => {
  const encontrada = capas.find((c) => c.id === id);
  if (!encontrada) throw new Error(`Falta la capa ${id}`);
  return encontrada;
};

const filtro = (c: LayerSpecification) => (c as { filter?: unknown }).filter;

const visibilidad = (c: LayerSpecification) =>
  (c.layout as { visibility?: string } | undefined)?.visibility;

describe('estiloDelMapa', () => {
  it('usa las calles y las letras de OpenFreeMap', () => {
    const estilo = estiloDelMapa(BASE);
    expect(estilo.sources.openmaptiles).toMatchObject({ type: 'vector', url: CALLES });
    expect(estilo.glyphs).toBe(LETRAS);
  });

  it('fija los créditos de los datos, para que no dependan de lo que mande OpenFreeMap', () => {
    expect(estiloDelMapa(BASE).sources.openmaptiles).toHaveProperty('attribution', CREDITOS);
    // La licencia de OpenStreetMap (ODbL) pide nombrarlo y enlazar sus derechos.
    expect(CREDITOS).toContain('© OpenStreetMap');
    expect(CREDITOS).toContain('href="https://www.openstreetmap.org/copyright"');
    // La de OpenMapTiles (CC BY), nombrarlo.
    expect(CREDITOS).toContain('© OpenMapTiles');
  });

  it('pone solo los créditos que piden las licencias', () => {
    expect(CREDITOS).not.toContain('OpenFreeMap');
    expect(CREDITOS).not.toContain('MapLibre');
  });

  it('no pide nada de Google', () => {
    expect(JSON.stringify(estiloDelMapa(BASE)).toLowerCase()).not.toContain('google');
  });

  it('es siempre claro: el fondo es la tierra del mapa', () => {
    expect(capa(estiloDelMapa(BASE).layers, 'fondo').paint).toMatchObject({
      'background-color': ColoresDelMapa.tierra,
    });
  });

  it('pinta el agua celeste y los parques verdes', () => {
    const capas = estiloDelMapa(BASE).layers;
    expect(capa(capas, 'agua').paint).toMatchObject({ 'fill-color': ColoresDelMapa.agua });
    expect(capa(capas, 'parques').paint).toMatchObject({ 'fill-color': ColoresDelMapa.parque });
  });

  it('pinta las plazas y parques de la ciudad, que vienen como pasto, con el verde de los parques', () => {
    expect(capa(estiloDelMapa(BASE).layers, 'verde').paint).toMatchObject({
      'fill-color': [
        'match',
        ['get', 'class'],
        'grass',
        ColoresDelMapa.parque,
        ColoresDelMapa.campo,
      ],
    });
  });

  it('pinta las calles en gris claro, las avenidas un poco más oscuras y las autopistas en gris oscuro', () => {
    const capas = estiloDelMapa(BASE).layers;
    expect(capa(capas, 'calle-ruta').paint).toMatchObject({
      'line-color': ColoresDelMapa.autopista,
    });
    for (const id of ['calle-principal', 'calle-media']) {
      expect(capa(capas, id).paint).toMatchObject({ 'line-color': ColoresDelMapa.avenida });
    }
    for (const id of ['calle-menor', 'calle-servicio']) {
      expect(capa(capas, id).paint).toMatchObject({ 'line-color': ColoresDelMapa.calle });
    }
  });

  it('solo las autopistas llevan borde, y va debajo', () => {
    const capas = estiloDelMapa(BASE).layers;
    const bordes = capas.filter((c) => c.id.startsWith('calle-') && c.id.endsWith('-borde'));
    expect(bordes.map((c) => c.id)).toEqual(['calle-ruta-borde']);
    expect(bordes[0].paint).toMatchObject({ 'line-color': ColoresDelMapa.bordeDeAutopista });
    const ids = capas.map((c) => c.id);
    expect(ids.indexOf('calle-ruta-borde')).toBeLessThan(ids.indexOf('calle-ruta'));
  });

  it('pone flechas en las calles de mano única, en los dos sentidos, desde cerca', () => {
    const capas = estiloDelMapa(BASE).layers;
    const flechas = capa(capas, 'flechas-de-mano-unica');
    expect(flechas).toMatchObject({
      type: 'symbol',
      'source-layer': 'transportation',
      minzoom: 15,
      layout: {
        'symbol-placement': 'line',
        'text-field': ['match', ['get', 'oneway'], -1, '◀', '▶'],
        'text-keep-upright': false,
      },
      paint: { 'text-color': ColoresDelMapa.flecha },
    });
    expect(JSON.stringify(filtro(flechas))).toContain(
      '["match",["get","oneway"],[1,-1],true,false]',
    );
    // Debajo de los nombres de las calles: si no entran los dos, gana el nombre.
    const ids = capas.map((c) => c.id);
    expect(ids.indexOf('flechas-de-mano-unica')).toBeLessThan(ids.indexOf('nombres-de-calles'));
  });

  it('usa solo colores del mapa y de la paleta clara', () => {
    const permitidos = [
      ...Object.values(ColoresDelMapa),
      ...Object.values(Colors.light),
    ] as string[];
    const colores = estiloDelMapa(BASE).layers.flatMap((c) =>
      Object.entries((c.paint ?? {}) as Record<string, unknown>)
        .filter(([clave, valor]) => clave.endsWith('-color') && typeof valor === 'string')
        .map(([, valor]) => valor as string),
    );
    expect(colores.length).toBeGreaterThan(0);
    for (const color of colores) expect(permitidos).toContain(color);
  });

  it('muestra los nombres en castellano cuando los hay', () => {
    const conNombre = estiloDelMapa(BASE).layers.filter((c) => c.id.startsWith('nombres-'));
    expect(conNombre.length).toBeGreaterThan(0);
    for (const c of conNombre) {
      expect(c.type === 'symbol' && c.layout?.['text-field']).toEqual([
        'coalesce',
        ['get', 'name:es'],
        ['get', 'name'],
      ]);
    }
  });

  it('pinta cada tipo de nombre con su color: calles, barrios, parques y lugares', () => {
    const capas = estiloDelMapa(BASE).layers;
    const color = (id: string) => (capa(capas, id).paint as Record<string, unknown>)['text-color'];
    expect(color('nombres-de-calles')).toBe(ColoresDelMapa.nombre);
    expect(color('nombres-de-barrios')).toBe(ColoresDelMapa.nombreDeBarrio);
    expect(color('nombres-de-parques')).toBe(ColoresDelMapa.nombreDeParque);
    expect(color('nombres-de-lugares')).toBe(ColoresDelMapa.nombreDeLugar);
  });

  it('reserva el ícono de surtidor para estaciones, incluso sin nombre', () => {
    const capas = estiloDelMapa(BASE).layers;
    const estaciones = capa(capas, 'estaciones-de-servicio');
    expect(estaciones).toMatchObject({
      'source-layer': 'poi', minzoom: 14, layout: { 'icon-image': 'surtidor' },
    });
    expect(filtro(estaciones)).toEqual(['match', ['get', 'class'], ['fuel'], true, false]);
    expect(capas.indexOf(estaciones)).toBeLessThan(capas.indexOf(capa(capas, 'linea-ruta')));
  });

  it('muestra surtidores desde zoom 13 sin superponer las dos fuentes', () => {
    const { layers, sources } = estiloDelMapa(BASE);
    const surtidores = layers.filter((c) => c.type === 'symbol' && c.layout?.['icon-image'] === 'surtidor');
    expect(surtidores.map((c) => [c.minzoom, c.maxzoom])).toEqual([[13, 14], [14, undefined]]);
    expect(sources.estaciones).toMatchObject({ type: 'geojson', data: { type: 'MultiPoint' } });
  });

  it('muestra el nombre de lugares de referencia sin ícono y desde cerca', () => {
    const lugares = capa(estiloDelMapa(BASE).layers, 'nombres-de-lugares');
    expect(lugares.minzoom).toBe(15);
    expect(lugares.layout).not.toHaveProperty('icon-image');
    expect(filtro(lugares)).toEqual(['match', ['get', 'class'], LUGARES_CON_NOMBRE, true, false]);
    expect(LUGARES_CON_NOMBRE).toEqual(expect.arrayContaining(['school', 'college', 'hospital']));
    // Los comercios no: llenarían el mapa.
    expect(LUGARES_CON_NOMBRE).not.toContain('shop');
  });

  it('nombra las plazas y parques en verde, desde cerca', () => {
    const parques = capa(estiloDelMapa(BASE).layers, 'nombres-de-parques');
    expect(parques).toMatchObject({ 'source-layer': 'poi', minzoom: 15 });
    expect(filtro(parques)).toEqual(['match', ['get', 'class'], ['park'], true, false]);
    expect(parques.layout).not.toHaveProperty('icon-image');
  });

  it('dibuja la ruta continua y la recta punteada', () => {
    const porCalles = estiloDelMapa({ ...BASE, linea: { puntos: [a, b], recta: false } });
    expect(porCalles.sources.linea).toMatchObject({
      type: 'geojson',
      data: {
        type: 'Feature',
        geometry: {
          type: 'LineString',
          coordinates: [
            [a.longitude, a.latitude],
            [b.longitude, b.latitude],
          ],
        },
      },
    });
    expect(visibilidad(capa(porCalles.layers, 'linea-ruta'))).toBe('visible');
    expect(visibilidad(capa(porCalles.layers, 'linea-recta'))).toBe('none');

    const recta = estiloDelMapa({ ...BASE, linea: { puntos: [a, b], recta: true } });
    expect(visibilidad(capa(recta.layers, 'linea-ruta'))).toBe('none');
    expect(visibilidad(capa(recta.layers, 'linea-recta'))).toBe('visible');
    expect(capa(recta.layers, 'linea-recta').paint).toHaveProperty('line-dasharray');

    expect(capa(recta.layers, 'linea-ruta').paint).toMatchObject({
      'line-color': Colors.light.primary,
      'line-width': 5,
    });
    expect(capa(recta.layers, 'linea-recta').paint).toMatchObject({
      'line-color': Colors.light.primary,
      'line-width': 4,
    });
  });

  it('pone un borde blanco debajo de la ruta, para que se lea sobre cualquier calle', () => {
    const estilo = estiloDelMapa({ ...BASE, linea: { puntos: [a, b], recta: false } });
    const ids = estilo.layers.map((c) => c.id);
    expect(ids.indexOf('linea-ruta-borde')).toBe(ids.indexOf('linea-ruta') - 1);
    const borde = capa(estilo.layers, 'linea-ruta-borde');
    expect(borde.paint).toMatchObject({ 'line-color': ColoresDelMapa.halo, 'line-width': 9 });
    expect(visibilidad(borde)).toBe('visible');
    const recta = estiloDelMapa({ ...BASE, linea: { puntos: [a, b], recta: true } });
    expect(visibilidad(capa(recta.layers, 'linea-ruta-borde'))).toBe('none');
  });

  it('no dibuja línea con menos de dos puntos', () => {
    const estilo = estiloDelMapa({ ...BASE, linea: { puntos: [a], recta: true } });
    expect(estilo.sources.linea).toEqual({
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] },
    });
  });

  it('pone tu ubicación arriba de todo', () => {
    const estilo = estiloDelMapa({ ...BASE, ubicacion: a });
    expect(estilo.sources.ubicacion).toMatchObject({
      type: 'geojson',
      data: {
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [a.longitude, a.latitude] },
      },
    });
    const ids = estilo.layers.map((c) => c.id);
    expect(ids.slice(-2)).toEqual(['ubicacion-borde', 'ubicacion-punto']);
    expect(capa(estilo.layers, 'ubicacion-borde').paint).toMatchObject({
      'circle-color': Colors.light.card,
    });
    expect(capa(estilo.layers, 'ubicacion-punto').paint).toMatchObject({
      'circle-color': Colors.light.primary,
    });
  });
});
