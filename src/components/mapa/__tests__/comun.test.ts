import { afterEach, describe, expect, it } from '@jest/globals';

import { encuadrar, enElTelefono, mismoContenido } from '@/components/mapa/comun';
import { encuadreDeLaRuta } from '@/lib/paradas';

const punto = (latitude: number, longitude: number) => ({ latitude, longitude });

const parada = (id: string, latitude: number, longitude: number, nombre = 'Av. Colón 1200') => ({
  id,
  nombre,
  coordenada: punto(latitude, longitude),
});

describe('enElTelefono', () => {
  afterEach(() => {
    delete process.env.EXPO_DOM_HOST_OS;
  });

  it('se fija en el momento, no al cargar el archivo', () => {
    expect(enElTelefono()).toBe(false);
    // Expo la define al montar el componente DOM, después de cargar el archivo.
    process.env.EXPO_DOM_HOST_OS = 'ios';
    expect(enElTelefono()).toBe(true);
  });
});

describe('mismoContenido', () => {
  it('dice que sí con listas nuevas del mismo contenido, como las que manda Expo', () => {
    const paradas = [parada('a', -31.4, -64.2), parada('b', -31.5, -64.3)];
    expect(mismoContenido(paradas, JSON.parse(JSON.stringify(paradas)))).toBe(true);
    const ruta = [punto(-31.4, -64.2), punto(-31.45, -64.25), punto(-31.5, -64.3)];
    expect(
      mismoContenido(
        ruta,
        ruta.map((p) => ({ ...p })),
      ),
    ).toBe(true);
  });

  it('dice que no si cambia una coordenada, un nombre, el orden o la cantidad', () => {
    const paradas = [parada('a', -31.4, -64.2), parada('b', -31.5, -64.3)];
    expect(mismoContenido(paradas, [parada('a', -31.4, -64.2), parada('b', -31.5, -64.31)])).toBe(
      false,
    );
    expect(
      mismoContenido(paradas, [parada('a', -31.4, -64.2), parada('b', -31.5, -64.3, 'Otra')]),
    ).toBe(false);
    expect(mismoContenido(paradas, [paradas[1], paradas[0]])).toBe(false);
    expect(mismoContenido(paradas, paradas.slice(0, 1))).toBe(false);
  });

  it('distingue la falta de valor de una lista vacía', () => {
    expect(mismoContenido(null, null)).toBe(true);
    expect(mismoContenido(null, [])).toBe(false);
    expect(mismoContenido([], {})).toBe(false);
    expect(mismoContenido(punto(1, 2), null)).toBe(false);
  });
});

describe('encuadrar', () => {
  const mapaFalso = () => {
    const llamadas: unknown[][] = [];
    const mapa = {
      setPadding: (margen: unknown) => llamadas.push(['setPadding', margen]),
      fitBounds: (caja: unknown, opciones: unknown) => llamadas.push(['fitBounds', caja, opciones]),
    } as unknown as Parameters<typeof encuadrar>[0];
    return { mapa, llamadas };
  };

  it('pone el margen de la tarjeta y enseguida encuadra la ruta, en un solo paso', () => {
    const { mapa, llamadas } = mapaFalso();
    const ruta = [punto(-31.4, -64.2), punto(-31.5, -64.3)];
    encuadrar(mapa, ruta, 180, true);
    expect(llamadas).toEqual([
      ['setPadding', { top: 0, right: 0, bottom: 180, left: 0 }],
      ['fitBounds', encuadreDeLaRuta(ruta), { padding: 24, maxZoom: 16, animate: true }],
    ]);
  });

  it('sin ruta solo pone el margen', () => {
    const { mapa, llamadas } = mapaFalso();
    encuadrar(mapa, null, 120, false);
    expect(llamadas).toEqual([['setPadding', { top: 0, right: 0, bottom: 120, left: 0 }]]);
  });
});
