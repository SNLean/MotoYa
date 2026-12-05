import { describe, expect, it } from '@jest/globals';

import {
  formatearDni,
  formatearPatente,
  formatearPrecio,
  iniciales,
  tiempoRelativo,
} from '@/lib/formato';

describe('formato', () => {
  it('formatea precios en pesos con punto de miles', () => {
    expect(formatearPrecio(1_850_000)).toBe('$ 1.850.000');
    expect(formatearPrecio(950)).toBe('$ 950');
  });

  it('formatea el DNI con puntos', () => {
    expect(formatearDni('35123456')).toBe('35.123.456');
    expect(formatearDni('7123456')).toBe('7.123.456');
  });

  it('separa la patente en bloques', () => {
    expect(formatearPatente('A123BCD')).toBe('A 123 BCD');
    expect(formatearPatente('123ABC')).toBe('123 ABC');
  });

  it('arma las iniciales', () => {
    expect(iniciales({ nombre: 'lucía', apellido: 'fernández' })).toBe('LF');
  });

  describe('tiempoRelativo', () => {
    const ahora = new Date('2026-12-05T12:00:00Z').getTime();
    const hace = (minutos: number) => new Date(ahora - minutos * 60_000).toISOString();

    it.each([
      [0, 'recién'],
      [5, 'hace 5 min'],
      [180, 'hace 3 h'],
      [60 * 24 * 2, 'hace 2 d'],
    ])('hace %p minutos → %p', (minutos, esperado) => {
      expect(tiempoRelativo(hace(minutos), ahora)).toBe(esperado);
    });

    it('muestra la fecha si pasó más de una semana', () => {
      expect(tiempoRelativo('2026-11-20T15:00:00Z', ahora)).toBe('20 nov');
    });
  });
});
