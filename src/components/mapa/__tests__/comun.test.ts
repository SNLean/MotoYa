import { afterEach, describe, expect, it } from '@jest/globals';

import {
  CREDITOS_A_LA_VISTA_MS,
  encuadrar,
  enElTelefono,
  mismoContenido,
  plegarCreditos,
  puntosDeLaLinea,
  posicionEstable,
} from '@/components/mapa/comun';
import { encuadreDeLaRuta } from '@/lib/paradas';

const punto = (latitude: number, longitude: number) => ({ latitude, longitude });

const parada = (id: string, latitude: number, longitude: number, nombre = 'Av. Colón 1200') => ({
  id,
  nombre,
  coordenada: punto(latitude, longitude),
});

it('ignora deriva y giros falsos al parar pero acepta el avance acumulado', () => {
  const inicial = { ...punto(-34, -58), rumbo: 0 };
  const ruido = { ...punto(-34.00002, -58), rumbo: 90 };
  const avance = { ...punto(-34.00005, -58), rumbo: 90 };
  const fija = posicionEstable(inicial, ruido, true);
  expect(fija).toBe(inicial);
  expect(posicionEstable(fija, avance, true)).toBe(avance);
});

it('una pérdida temporal de GPS no cambia a vista aérea ni conserva otra ruta', () => {
  const moto = { ...punto(-34, -58), rumbo: 90 };
  const sinSenal = posicionEstable(moto, null, true);
  expect(sinSenal).toBe(moto);
  expect(posicionEstable(sinSenal, moto, true)).toBe(moto);
  expect(posicionEstable(sinSenal, null, false)).toBeNull();
  expect(posicionEstable(null, null, true)).toBeNull();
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
    encuadrar(mapa, ruta, 180, true, 124);
    expect(llamadas).toEqual([
      ['setPadding', { top: 124, right: 0, bottom: 180, left: 0 }],
      ['fitBounds', encuadreDeLaRuta(ruta), { padding: 24, maxZoom: 16, animate: true }],
    ]);
  });

  it('la vista aérea incluye toda la ruta, plana y al norte, incluso sin animación', () => {
    const { mapa, llamadas } = mapaFalso();
    const ruta = [punto(-31.4, -64.2), punto(-31.5, -64.4), punto(-31.45, -64.3)];
    encuadrar(mapa, ruta, 130, false, 50, true);
    expect(llamadas).toEqual([
      ['setPadding', { top: 50, right: 0, bottom: 130, left: 0 }],
      [
        'fitBounds',
        encuadreDeLaRuta(ruta),
        expect.objectContaining({ pitch: 0, bearing: 0, animate: false }),
      ],
    ]);
  });

  it('sin ruta solo pone el margen', () => {
    const { mapa, llamadas } = mapaFalso();
    encuadrar(mapa, null, 120, false);
    expect(llamadas).toEqual([['setPadding', { top: 0, right: 0, bottom: 120, left: 0 }]]);
  });
});

describe('puntosDeLaLinea', () => {
  const yo = punto(-34.6, -58.45);
  const destino = { nombre: 'Av. Rivadavia 5000', coordenada: punto(-34.62, -58.44) };
  const ruta = [yo, punto(-34.61, -58.445), destino.coordenada];

  it('con el destino elegido no dibuja nada hasta tocar «Ir hacia»', () => {
    expect(puntosDeLaLinea(yo, destino, false, null)).toEqual({ puntos: [], recta: true });
  });

  it('después de «Ir hacia» une tu ubicación con el destino en recta, mientras no hay ruta', () => {
    expect(puntosDeLaLinea(yo, destino, true, null)).toEqual({
      puntos: [yo, destino.coordenada],
      recta: true,
    });
  });

  it('sin tu ubicación no hay desde dónde salir', () => {
    expect(puntosDeLaLinea(null, destino, true, null)).toEqual({ puntos: [], recta: true });
  });

  it('con la ruta, dibuja el camino por las calles', () => {
    expect(puntosDeLaLinea(yo, destino, true, ruta)).toEqual({ puntos: ruta, recta: false });
  });
});

describe('plegarCreditos', () => {
  it('deja los créditos a la vista al menos tres segundos, lo que eligió el dueño', () => {
    // La guía de OpenStreetMap pide cinco: desvío anotado en docs/roadmap/creditos-del-mapa.md.
    expect(CREDITOS_A_LA_VISTA_MS).toBeGreaterThanOrEqual(3000);
  });

  it('los pliega en el ⓘ como MapLibre al mover el mapa: solo saca la clase que los muestra', () => {
    const clases = new Set([
      'maplibregl-ctrl-attrib',
      'maplibregl-compact',
      'maplibregl-compact-show',
    ]);
    let buscado = '';
    const contenedor = {
      querySelector: (selector: string) => {
        buscado = selector;
        return { classList: { remove: (clase: string) => clases.delete(clase) } };
      },
    };
    plegarCreditos(contenedor as unknown as ParentNode);
    expect(buscado).toBe('.maplibregl-ctrl-attrib.maplibregl-compact');
    expect([...clases]).toEqual(['maplibregl-ctrl-attrib', 'maplibregl-compact']);
  });

  it('sin el control de créditos no hace nada', () => {
    expect(() => plegarCreditos({ querySelector: () => null })).not.toThrow();
  });
});
