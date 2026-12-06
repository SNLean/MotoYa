import { describe, expect, it } from '@jest/globals';

import { leerPedido, leerRespuestaDeGoogle, MAX_INTERMEDIAS, pedidoParaGoogle } from '../ruta';

const punto = (latitude: number, longitude: number) => ({ latitude, longitude });

describe('calcular-ruta', () => {
  describe('leerPedido', () => {
    it('acepta origen, paradas intermedias y destino', () => {
      const pedido = {
        origen: punto(-31.4, -64.2),
        intermedias: [punto(-31.5, -64.3)],
        destino: punto(-31.6, -64.4),
      };
      expect(leerPedido(pedido)).toEqual(pedido);
    });

    it('copia solo las coordenadas', () => {
      const pedido = {
        origen: { ...punto(1, 1), nombre: 'Casa de Lucía' },
        intermedias: [],
        destino: punto(2, 2),
        dni: '35123456',
      };
      expect(leerPedido(pedido)).toEqual({
        origen: punto(1, 1),
        intermedias: [],
        destino: punto(2, 2),
      });
    });

    it('rechaza lo que no es un pedido', () => {
      expect(leerPedido(null)).toBeNull();
      expect(leerPedido('hola')).toBeNull();
      expect(leerPedido({ origen: punto(1, 1), destino: punto(2, 2) })).toBeNull();
      expect(
        leerPedido({
          origen: punto(1, 1),
          intermedias: [],
          destino: { latitude: '2', longitude: 2 },
        }),
      ).toBeNull();
    });

    it('rechaza coordenadas fuera del planeta', () => {
      expect(
        leerPedido({ origen: punto(91, 0), intermedias: [], destino: punto(0, 0) }),
      ).toBeNull();
      expect(
        leerPedido({ origen: punto(0, 0), intermedias: [], destino: punto(0, 181) }),
      ).toBeNull();
      expect(
        leerPedido({ origen: punto(0, 0), intermedias: [punto(NaN, 0)], destino: punto(0, 0) }),
      ).toBeNull();
    });

    it(`no acepta más de ${MAX_INTERMEDIAS} paradas en el medio`, () => {
      const intermedias = Array.from({ length: MAX_INTERMEDIAS + 1 }, () => punto(0, 0));
      expect(leerPedido({ origen: punto(1, 1), intermedias, destino: punto(2, 2) })).toBeNull();
    });
  });

  it('pide a Google una ruta para moto, en castellano', () => {
    const cuerpo = pedidoParaGoogle({
      origen: punto(1, 1),
      intermedias: [punto(2, 2)],
      destino: punto(3, 3),
    });
    expect(cuerpo).toMatchObject({
      origin: { location: { latLng: punto(1, 1) } },
      intermediates: [{ location: { latLng: punto(2, 2) } }],
      destination: { location: { latLng: punto(3, 3) } },
      travelMode: 'TWO_WHEELER',
      polylineEncoding: 'GEO_JSON_LINESTRING',
      languageCode: 'es-419',
      regionCode: 'AR',
    });
  });

  describe('leerRespuestaDeGoogle', () => {
    it('da vuelta las coordenadas de GeoJSON y lee distancia y duración', () => {
      const respuesta = {
        routes: [
          {
            distanceMeters: 12345,
            duration: '1520s',
            polyline: {
              geoJsonLinestring: {
                type: 'LineString',
                coordinates: [
                  [-64.2, -31.4],
                  [-64.3, -31.5],
                ],
              },
            },
          },
        ],
      };
      expect(leerRespuestaDeGoogle(respuesta)).toEqual({
        puntos: [punto(-31.4, -64.2), punto(-31.5, -64.3)],
        distanciaMetros: 12345,
        duracionSegundos: 1520,
      });
    });

    it('da null si Google no encontró camino', () => {
      expect(leerRespuestaDeGoogle({})).toBeNull();
      expect(leerRespuestaDeGoogle({ routes: [] })).toBeNull();
      expect(leerRespuestaDeGoogle(null)).toBeNull();
    });
  });
});
