import { expect, it } from '@jest/globals';
import {
  avisosDelRecorrido,
  calleBajoLaMoto,
  inicioDelRecorrido,
  navegacionEnRuta,
} from '@/lib/indicaciones';

const punto = (x: number, y: number) => ({ latitude: y / 111320, longitude: x / 111320 });
const ruta = {
  puntos: [punto(0, 0), punto(0, 50), punto(30, 50), punto(30, 150)],
  distanciaMetros: 180,
  duracionSegundos: 60,
  maniobras: [
    { indice: 2, tipo: 15, calle: 'Moreno', instruccion: 'Girás a la izquierda' },
    { indice: 3, tipo: 4, calle: '', instruccion: 'Destino' },
  ],
};

it('cuenta metros por la calle y no en línea recta hasta el giro', () => {
  expect(navegacionEnRuta(ruta, punto(-3, 20))?.paso).toMatchObject({
    metros: 60,
    calle: 'Moreno',
    tipo: 15,
  });
});
it('pasa a la llegada después de doblar', () => {
  expect(navegacionEnRuta(ruta, punto(30, 65))?.paso).toMatchObject({ metros: 85, destino: true });
});
it('oculta indicaciones fuera del trazado o sin maniobras del servidor', () => {
  expect(navegacionEnRuta(ruta, punto(-100, 20))).toBeNull();
  expect(navegacionEnRuta({ ...ruta, maniobras: undefined }, punto(0, 10))?.paso).toBeNull();
});

it('permite abrir la perspectiva y el primer giro aunque la calle arranque a más de 40 m del GPS', () => {
  expect(navegacionEnRuta(ruta, punto(-41, 0))).toBeNull();
  expect(inicioDelRecorrido(ruta)).toMatchObject({
    conductor: { ...punto(0, 0), rumbo: 0 },
    paso: { calle: 'Moreno', metros: 80 },
    progreso: 0,
  });
  expect(inicioDelRecorrido({ ...ruta, puntos: [] })).toBeNull();
});

it('ubica la moto en la calle y orienta la cámara hacia el tramo recorrido', () => {
  expect(navegacionEnRuta(ruta, punto(-3, 20))?.conductor).toMatchObject({
    longitude: 0,
    rumbo: 0,
  });
  expect(navegacionEnRuta(ruta, punto(12, 52))?.conductor).toMatchObject({
    latitude: punto(12, 50).latitude,
    rumbo: 90,
  });
  expect(navegacionEnRuta(ruta, punto(31, 90))?.conductor.rumbo).toBe(0);
});
it('en el cruce elige la calle alineada con la moto, no la transversal', () => {
  const vias = [
    {
      type: 'Feature' as const,
      properties: { name: 'Transversal' },
      geometry: {
        type: 'LineString' as const,
        coordinates: [
          [-0.001, 0],
          [0.001, 0],
        ],
      },
    },
    {
      type: 'Feature' as const,
      properties: { name: 'Malvinas Argentinas' },
      geometry: {
        type: 'LineString' as const,
        coordinates: [
          [0, 0.001],
          [0, -0.001],
        ],
      },
    },
  ];
  expect(calleBajoLaMoto({ ...punto(0, 0), rumbo: 0 }, vias)).toBe('Malvinas Argentinas');
  expect(calleBajoLaMoto({ ...punto(0, 0), rumbo: 90 }, vias)).toBe('Transversal');
  expect(calleBajoLaMoto({ ...punto(45, 50), rumbo: 0 }, vias)).toBe('');
});

it('calcula avance por el trazado y ordena los avisos cercanos', () => {
  const a = navegacionEnRuta(ruta, punto(30, 100));
  expect(a?.progreso).toBeCloseTo(130 / 180);
  expect(a?.calle).toBe('Moreno');
  const aviso = (y: number) => ({
    id: String(y),
    latitud: y / 111320,
    longitud: 30 / 111320,
    tipo: 'calle' as const,
    autor: 'a',
    creada: '',
    vence: '',
  });
  expect(
    avisosDelRecorrido(ruta, [aviso(140), aviso(80), aviso(300)]).map((a) => a.alerta.id),
  ).toEqual(['80', '140']);
});
