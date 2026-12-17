import { expect, it } from '@jest/globals';
import { calleCercana } from '@/lib/calle-cercana';

const gps = { latitude: -34, longitude: -58 };

it('ubica el aviso sobre el tramo más cercano y no en la posición GPS ni en el cruce', () => {
  const punto = calleCercana(gps, [
    [
      [-58.001, -34.0008],
      [-57.999, -34.0008],
    ],
    [
      [-58.0003, -34.001],
      [-58.0003, -33.999],
    ],
  ]);
  expect(punto).toEqual({ latitude: -34, longitude: -58.0003 });
});

it('no prolonga artificialmente una calle que termina antes del punto', () => {
  expect(
    calleCercana(gps, [
      [
        [-58.002, -34],
        [-58.001, -34],
      ],
    ]),
  ).toEqual({
    latitude: -34,
    longitude: -58.001,
  });
});

it('sin calle a 150 metros no devuelve el GPS como sustituto', () => {
  expect(
    calleCercana(gps, [
      [
        [-58.01, -34.002],
        [-57.99, -34.002],
      ],
    ]),
  ).toBeNull();
  expect(calleCercana(gps, [])).toBeNull();
});
