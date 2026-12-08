import { describe, expect, it } from '@jest/globals';

import { cotizar, TARIFA, type Tarifa } from '../cotizacion';

const tarifa: Tarifa = { bajada: 1000, porKm: 500, porMinuto: 50, minimo: 2000, redondeo: 100 };

describe('cotizar', () => {
  it('suma la bajada, los kilómetros y los minutos de la ruta', () => {
    // 1000 + 10 km × 500 + 20 min × 50 = 7000
    expect(cotizar(10_000, 1200, tarifa)).toBe(7000);
  });

  it('redondea hacia arriba, a la centena', () => {
    // 1000 + 1,234 km × 500 + 15 min × 50 = 2367 → 2400
    expect(cotizar(1234, 900, tarifa)).toBe(2400);
  });

  it('nunca baja del mínimo', () => {
    expect(cotizar(300, 60, tarifa)).toBe(2000);
    expect(cotizar(0, 0, tarifa)).toBe(2000);
  });

  it('pesa más el tiempo cuando la moto va lenta', () => {
    const fluido = cotizar(5000, 600, tarifa);
    const lento = cotizar(5000, 1500, tarifa);
    expect(lento).toBeGreaterThan(fluido);
  });

  it('la tarifa de la app da precios enteros y redondos', () => {
    for (const [metros, segundos] of [
      [800, 240],
      [12_345, 1777],
      [48_000, 3900],
    ]) {
      const precio = cotizar(metros, segundos);
      expect(Number.isInteger(precio)).toBe(true);
      expect(precio % TARIFA.redondeo).toBe(0);
      expect(precio).toBeGreaterThanOrEqual(TARIFA.minimo);
    }
  });
});
