import { describe, expect, it } from '@jest/globals';

import {
  agregarParada,
  encuadreDeLaRuta,
  MAX_PARADAS,
  moverParada,
  nombreDeCoordenada,
  quitarParada,
  tramosDeLaRuta,
  type Parada,
} from '@/lib/paradas';

const parada = (id: string, latitude = -31.4, longitude = -64.2): Parada => ({
  id,
  nombre: id,
  coordenada: { latitude, longitude },
});

const ids = (paradas: Parada[]) => paradas.map((p) => p.id);

describe('paradas', () => {
  it('agrega al final, que es el destino', () => {
    expect(ids(agregarParada([parada('a')], parada('b')))).toEqual(['a', 'b']);
  });

  it(`no pasa de ${MAX_PARADAS} paradas`, () => {
    const llenas = Array.from({ length: MAX_PARADAS }, (_, i) => parada(`p${i}`));
    expect(agregarParada(llenas, parada('otra'))).toBe(llenas);
  });

  it('quita por id y deja el resto en orden', () => {
    expect(ids(quitarParada([parada('a'), parada('b'), parada('c')], 'b'))).toEqual(['a', 'c']);
  });

  it('mueve una parada un lugar para arriba o para abajo', () => {
    const lista = [parada('a'), parada('b'), parada('c')];
    expect(ids(moverParada(lista, 'b', -1))).toEqual(['b', 'a', 'c']);
    expect(ids(moverParada(lista, 'b', 1))).toEqual(['a', 'c', 'b']);
  });

  it('no mueve más allá de las puntas', () => {
    const lista = [parada('a'), parada('b')];
    expect(moverParada(lista, 'a', -1)).toBe(lista);
    expect(moverParada(lista, 'b', 1)).toBe(lista);
    expect(moverParada(lista, 'x', 1)).toBe(lista);
  });

  it('nombra un punto del mapa con sus coordenadas, con coma decimal', () => {
    expect(nombreDeCoordenada({ latitude: -31.41352, longitude: -64.18108 })).toBe(
      '-31,4135; -64,1811',
    );
  });

  describe('tramosDeLaRuta', () => {
    const yo = { latitude: -31.42, longitude: -64.19 };

    it('con ubicación, arranca desde donde estás y la última parada es el destino', () => {
      expect(tramosDeLaRuta(yo, [parada('a'), parada('b'), parada('c')])).toEqual({
        origen: yo,
        intermedias: [parada('a').coordenada, parada('b').coordenada],
        destino: parada('c').coordenada,
      });
    });

    it('sin ubicación, arranca desde la primera parada', () => {
      expect(tramosDeLaRuta(null, [parada('a', 1, 1), parada('b', 2, 2)])).toEqual({
        origen: { latitude: 1, longitude: 1 },
        intermedias: [],
        destino: { latitude: 2, longitude: 2 },
      });
    });

    it('no hay ruta sin destino o, sin ubicación, con una sola parada', () => {
      expect(tramosDeLaRuta(yo, [])).toBeNull();
      expect(tramosDeLaRuta(null, [parada('a')])).toBeNull();
    });
  });

  describe('encuadreDeLaRuta', () => {
    const punto = (latitude: number, longitude: number) => ({ latitude, longitude });

    it('encierra todos los puntos, de oeste-sur a este-norte', () => {
      expect(
        encuadreDeLaRuta([punto(-31.4, -64.2), punto(-31.6, -64.1), punto(-31.5, -64.3)]),
      ).toEqual([
        [-64.3, -31.6],
        [-64.1, -31.4],
      ]);
    });

    it('con un solo punto da una caja sin ancho, sin NaN', () => {
      expect(encuadreDeLaRuta([punto(-31.4, -64.2)])).toEqual([
        [-64.2, -31.4],
        [-64.2, -31.4],
      ]);
    });

    it('sin puntos no hay encuadre', () => {
      expect(encuadreDeLaRuta([])).toBeNull();
    });
  });
});
