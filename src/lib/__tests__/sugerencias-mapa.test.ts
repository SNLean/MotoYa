import { expect, it } from '@jest/globals';
import { lugaresDePhoton, zonaDeBusqueda } from '@/lib/sugerencias-mapa';

const calle = {
  geometry: { coordinates: [-58.4, -34.6] },
  properties: {
    countrycode: 'AR',
    street: 'Corrientes',
    housenumber: '1234',
    city: 'Buenos Aires',
  },
};

it('mantiene el orden, muestra la altura y distingue localidades sin repetir tramos', () => {
  const otra = { ...calle, properties: { ...calle.properties, city: 'Rosario' } };
  const lugares = lugaresDePhoton({ features: [calle, calle, otra] });
  expect(lugares).toHaveLength(2);
  expect(lugares[0]).toEqual({
    nombre: 'Corrientes 1234',
    zona: 'Buenos Aires',
    coordenada: { latitude: -34.6, longitude: -58.4 },
  });
  expect(lugares[1].zona).toBe('Rosario');
});

it('prioriza la calle y la altura antes de la coma cuando Photon invierte calle y ciudad', () => {
  const invertida = {
    ...calle,
    properties: { ...calle.properties, street: 'Buenos Aires', city: 'Corrientes' },
  };
  const lugares = lugaresDePhoton(
    { features: [invertida, calle] },
    'corrientes 1234, Buenos Aires',
  );
  expect(lugares.map((lugar) => lugar.nombre)).toEqual(['Corrientes 1234', 'Buenos Aires 1234']);
});

it('elige el tramo más próximo y respeta una ciudad explícita aunque esté lejos', () => {
  const ubicacion = { latitude: -32.9512, longitude: -60.65 };
  const rosario = { ...calle, properties: { ...calle.properties, city: 'Rosario' } };
  const cerca = { ...rosario, geometry: { coordinates: [-60.65, -32.9502] } };
  const datos = { features: [calle, rosario, cerca] };
  const lugares = lugaresDePhoton(datos, 'Corrientes 1234', ubicacion);
  expect(lugares.map((l) => l.zona)).toEqual(['Rosario', 'Buenos Aires']);
  expect(lugares[0].metros).toBeCloseTo(111.2, 0);
  expect(lugaresDePhoton(datos, 'Corrientes 1234, Buenos Aires', ubicacion)[0].zona).toBe(
    'Buenos Aires',
  );
  expect(zonaDeBusqueda(ubicacion)).toBe('&lat=-33.0&lon=-60.6');
  expect(zonaDeBusqueda(null)).toBe('');
});

it('descarta puntos inválidos y presenta un lugar con su dirección debajo', () => {
  const lugar = {
    ...calle,
    properties: { ...calle.properties, name: 'Teatro', countrycode: 'ar' },
  };
  expect(
    lugaresDePhoton({
      features: [
        null,
        { ...calle, geometry: { coordinates: [0, 100] } },
        { ...calle, properties: { name: 'Otro', countrycode: 'UY' } },
        lugar,
      ],
    }),
  ).toEqual([
    {
      nombre: 'Teatro',
      zona: 'Corrientes 1234, Buenos Aires',
      coordenada: { latitude: -34.6, longitude: -58.4 },
    },
  ]);
});
