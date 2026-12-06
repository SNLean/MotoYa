import { describe, expect, it } from '@jest/globals';

import { nombreDeDireccion, textoParaBuscar } from '@/lib/direcciones';

const direccion = (partes: Partial<Parameters<typeof nombreDeDireccion>[0]>) => ({
  name: null,
  street: null,
  streetNumber: null,
  city: null,
  district: null,
  ...partes,
});

describe('direcciones', () => {
  it('arma «calle número, ciudad»', () => {
    expect(
      nombreDeDireccion(direccion({ street: 'Av. Colón', streetNumber: '1234', city: 'Córdoba' })),
    ).toBe('Av. Colón 1234, Córdoba');
  });

  it('sin calle usa el nombre del lugar, y sin ciudad el barrio', () => {
    expect(nombreDeDireccion(direccion({ name: 'YPF Tanti', district: 'Tanti' }))).toBe(
      'YPF Tanti, Tanti',
    );
  });

  it('da null si no sabe nada del punto', () => {
    expect(nombreDeDireccion(direccion({}))).toBeNull();
  });

  it('busca en la Argentina si no dice el país', () => {
    expect(textoParaBuscar('  Av. Colón 1234, Córdoba ')).toBe(
      'Av. Colón 1234, Córdoba, Argentina',
    );
    expect(textoParaBuscar('Obelisco, Buenos Aires, Argentina')).toBe(
      'Obelisco, Buenos Aires, Argentina',
    );
  });
});
