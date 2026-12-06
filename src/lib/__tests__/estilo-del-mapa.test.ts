import { describe, expect, it } from '@jest/globals';
import type { LayerSpecification } from 'maplibre-gl';

import { Colors } from '@/constants/theme';
import { CALLES, estiloDelMapa, LETRAS, type DatosDelMapa } from '@/lib/estilo-del-mapa';

const BASE: DatosDelMapa = {
  esquema: 'light',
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
    expect(estilo.sources.openmaptiles).toEqual({ type: 'vector', url: CALLES });
    expect(estilo.glyphs).toBe(LETRAS);
  });

  it('no pide nada de Google', () => {
    expect(JSON.stringify(estiloDelMapa(BASE)).toLowerCase()).not.toContain('google');
  });

  it('pinta el fondo con la paleta del esquema', () => {
    const claro = capa(estiloDelMapa(BASE).layers, 'fondo');
    const oscuro = capa(estiloDelMapa({ ...BASE, esquema: 'dark' }).layers, 'fondo');
    expect(claro.paint).toMatchObject({ 'background-color': Colors.light.background });
    expect(oscuro.paint).toMatchObject({ 'background-color': Colors.dark.background });
  });

  it.each(['light', 'dark'] as const)('usa solo colores de la paleta (%s)', (esquema) => {
    const paleta = Object.values(Colors[esquema]) as string[];
    const colores = estiloDelMapa({ ...BASE, esquema }).layers.flatMap((c) =>
      Object.entries((c.paint ?? {}) as Record<string, unknown>)
        .filter(([clave, valor]) => clave.endsWith('-color') && typeof valor === 'string')
        .map(([, valor]) => valor as string),
    );
    expect(colores.length).toBeGreaterThan(0);
    for (const color of colores) expect(paleta).toContain(color);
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

    for (const id of ['linea-ruta', 'linea-recta']) {
      expect(capa(recta.layers, id).paint).toMatchObject({
        'line-color': Colors.light.primary,
        'line-width': 4,
      });
    }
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

  it('cambiar de esquema no pierde la línea ni la ubicación', () => {
    const datos: DatosDelMapa = { ...BASE, linea: { puntos: [a, b], recta: false }, ubicacion: a };
    const claro = estiloDelMapa(datos);
    const oscuro = estiloDelMapa({ ...datos, esquema: 'dark' });
    expect(oscuro.sources.linea).toEqual(claro.sources.linea);
    expect(oscuro.sources.ubicacion).toEqual(claro.sources.ubicacion);
  });
});
