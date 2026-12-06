import { describe, expect, it } from '@jest/globals';
import type { LayerSpecification } from 'maplibre-gl';

import { Colors, ColoresDelMapa } from '@/constants/theme';
import { CALLES, CREDITOS, estiloDelMapa, LETRAS, type DatosDelMapa } from '@/lib/estilo-del-mapa';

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
    expect(CREDITOS).toContain('OpenFreeMap');
    expect(CREDITOS).toContain('OpenMapTiles');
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

  it('resalta las autopistas y las avenidas principales; las demás calles van blancas', () => {
    const capas = estiloDelMapa(BASE).layers;
    expect(capa(capas, 'calle-ruta').paint).toMatchObject({
      'line-color': ColoresDelMapa.autopista,
    });
    expect(capa(capas, 'calle-principal').paint).toMatchObject({
      'line-color': ColoresDelMapa.avenida,
    });
    for (const id of ['calle-media', 'calle-menor', 'calle-servicio']) {
      expect(capa(capas, id).paint).toMatchObject({ 'line-color': ColoresDelMapa.calle });
    }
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
    const conNombre = estiloDelMapa(BASE).layers.filter(
      (c) => c.type === 'symbol' && c.layout?.['text-field'] !== undefined,
    );
    expect(conNombre.length).toBeGreaterThan(0);
    for (const c of conNombre) {
      expect(c.type === 'symbol' && c.layout?.['text-field']).toEqual([
        'coalesce',
        ['get', 'name:es'],
        ['get', 'name'],
      ]);
    }
  });

  it('no muestra puntos de interés', () => {
    const capas = estiloDelMapa(BASE).layers;
    expect(capas.some((c) => 'source-layer' in c && c['source-layer'] === 'poi')).toBe(false);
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
    expect(borde.paint).toMatchObject({ 'line-color': ColoresDelMapa.calle, 'line-width': 9 });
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
