import { describe, expect, it } from '@jest/globals';

import { estaRebajado, precioAnteriorTrasCambio } from '@/lib/rebaja';

describe('rebajas', () => {
  it('al bajar el precio, tacha el que tenía', () => {
    expect(precioAnteriorTrasCambio({ precio: 100 }, 80)).toBe(100);
  });

  it('al bajar otra vez, sigue tachado el más alto', () => {
    expect(precioAnteriorTrasCambio({ precio: 80, precioAnterior: 100 }, 60)).toBe(100);
  });

  it('si sube pero sigue debajo del anterior, sigue rebajado', () => {
    expect(precioAnteriorTrasCambio({ precio: 60, precioAnterior: 100 }, 90)).toBe(100);
  });

  it('si llega o pasa el anterior, o no cambia, no hay rebaja', () => {
    expect(precioAnteriorTrasCambio({ precio: 60, precioAnterior: 100 }, 100)).toBeUndefined();
    expect(precioAnteriorTrasCambio({ precio: 60, precioAnterior: 100 }, 120)).toBeUndefined();
    expect(precioAnteriorTrasCambio({ precio: 100 }, 100)).toBeUndefined();
    expect(precioAnteriorTrasCambio({ precio: 100 }, 150)).toBeUndefined();
  });

  it('solo se muestra rebajado si el anterior es mayor', () => {
    expect(estaRebajado({ precio: 80, precioAnterior: 100 })).toBe(true);
    expect(estaRebajado({ precio: 80 })).toBe(false);
    expect(estaRebajado({ precio: 100, precioAnterior: 100 })).toBe(false);
  });
});
