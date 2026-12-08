import { describe, expect, it } from '@jest/globals';

import type { Ruta } from '../../supabase/functions/calcular-ruta/ruta';
import {
  diferencia,
  informe,
  type Medicion,
  percentil,
  RECORRIDOS,
  resumir,
} from '../comparar-rutas';

const ruta = (km: number, min: number): Ruta => ({
  puntos: [],
  distanciaMetros: km * 1000,
  duracionSegundos: min * 60,
});

const mediciones: Medicion[] = [
  { recorrido: 'A', proveedor: 'propio', ms: 120, ruta: ruta(10, 20) },
  { recorrido: 'A', proveedor: 'stadia', ms: 900, ruta: ruta(10, 25) },
  { recorrido: 'B', proveedor: 'propio', ms: 300, ruta: ruta(5.5, 12) },
  { recorrido: 'B', proveedor: 'stadia', ms: 700, ruta: ruta(5, 12) },
  { recorrido: 'C', proveedor: 'propio', ms: 10_000, ruta: null },
  { recorrido: 'C', proveedor: 'stadia', ms: 800, ruta: ruta(30, 40) },
];

describe('comparar-rutas', () => {
  it('los recorridos están en CABA y el GBA', () => {
    expect(RECORRIDOS.length).toBeGreaterThanOrEqual(10);
    expect(new Set(RECORRIDOS.map((r) => r.zona))).toEqual(new Set(['CABA', 'GBA']));
    for (const { origen, destino } of RECORRIDOS) {
      for (const { latitude, longitude } of [origen, destino]) {
        // Una caja que encierra el AMBA y La Plata.
        expect(latitude).toBeGreaterThan(-35.1);
        expect(latitude).toBeLessThan(-34.3);
        expect(longitude).toBeGreaterThan(-59);
        expect(longitude).toBeLessThan(-57.8);
      }
    }
  });

  it('calcula percentiles por rango más cercano', () => {
    expect(percentil([], 50)).toBeNull();
    expect(percentil([5], 95)).toBe(5);
    expect(percentil([40, 10, 30, 20], 50)).toBe(20);
    expect(percentil([40, 10, 30, 20], 95)).toBe(40);
    expect(percentil([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 0)).toBe(1);
  });

  it('mide la diferencia en porcentaje y sin signo', () => {
    expect(diferencia(110, 100)).toBe(10);
    expect(diferencia(90, 100)).toBe(10);
    expect(diferencia(0, 0)).toBe(0);
    expect(diferencia(5, 0)).toBe(100);
  });

  it('resume tiempos y fallas por proveedor y compara solo los recorridos con las dos rutas', () => {
    const resumen = resumir(mediciones);
    expect(resumen.porProveedor).toEqual([
      { proveedor: 'propio', total: 3, fallas: 1, p50: 120, p95: 300 },
      { proveedor: 'stadia', total: 3, fallas: 0, p50: 800, p95: 900 },
    ]);
    expect(resumen.comparadas).toBe(2);
    // Distancia: A igual (0 %), B 10 % más larga. Tiempo: A 20 % menos, B igual.
    expect(resumen.distancia).toEqual({ mediana: 0, maxima: 10 });
    expect(resumen.tiempo).toEqual({ mediana: 0, maxima: 20 });
  });

  it('arma el informe en Markdown', () => {
    const texto = informe(mediciones);
    expect(texto).toContain('| A | propio | sí | 10 km | 20 min | 120 ms |');
    expect(texto).toContain('| C | propio | no | — | — | 10000 ms |');
    expect(texto).toContain('**propio**: 2 de 3 rutas; p50 120 ms, p95 300 ms.');
    expect(texto).toContain(
      'distancia, mediana 0 % y máxima 10 %; tiempo, mediana 0 % y máxima 20 %.',
    );
  });
});
