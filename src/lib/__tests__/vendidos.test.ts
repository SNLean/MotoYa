import { describe, expect, it } from '@jest/globals';

import { estaVencido, proximoVencimiento, seBorraEn, VENDIDO_A_LA_VISTA_MS } from '@/lib/vendidos';

const vendido = '2026-12-09T12:00:00.000Z';
const momento = Date.parse(vendido);

describe('artículos vendidos', () => {
  it('se borran 10 minutos después de marcarlos', () => {
    expect(VENDIDO_A_LA_VISTA_MS).toBe(10 * 60 * 1000);
    expect(seBorraEn({ vendidoEn: vendido })).toBe(momento + VENDIDO_A_LA_VISTA_MS);
    expect(seBorraEn({})).toBeNull();
    expect(seBorraEn({ vendidoEn: 'cualquier cosa' })).toBeNull();
  });

  it('siguen a la vista hasta el último instante', () => {
    expect(estaVencido({ vendidoEn: vendido }, momento + VENDIDO_A_LA_VISTA_MS - 1)).toBe(false);
    expect(estaVencido({ vendidoEn: vendido }, momento + VENDIDO_A_LA_VISTA_MS)).toBe(true);
    expect(estaVencido({}, momento + 10 * VENDIDO_A_LA_VISTA_MS)).toBe(false);
  });

  it('el próximo vencimiento es el del vendido más viejo', () => {
    const despues = '2026-12-09T12:05:00.000Z';
    expect(proximoVencimiento([{}, { vendidoEn: despues }, { vendidoEn: vendido }])).toBe(
      momento + VENDIDO_A_LA_VISTA_MS,
    );
    expect(proximoVencimiento([{}, {}])).toBeNull();
  });
});
