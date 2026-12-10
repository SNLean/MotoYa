import { describe, expect, it } from '@jest/globals';

import { filaAPedido } from '@/lib/datos/pedidos';

const fila = {
  id: 'pd1',
  tipo: 'viaje' as const,
  solicitante_id: 'ana',
  origen: 'Palermo',
  destino: 'Belgrano',
  detalle: '',
  precio_ofrecido: 3000,
  estado: 'buscando' as const,
  conductor_id: null,
  creado_en: '2026-12-10T10:00:00Z',
};

describe('pedidos de Supabase', () => {
  it('traduce la fila; sin conductor no hay conductorId', () => {
    const pedido = filaAPedido(fila);
    expect(pedido).toMatchObject({
      solicitanteId: 'ana',
      precioOfrecido: 3000,
      estado: 'buscando',
    });
    expect(pedido).not.toHaveProperty('conductorId');
  });

  it('un pedido aceptado trae a quien lo lleva', () => {
    expect(filaAPedido({ ...fila, estado: 'aceptado', conductor_id: 'beto' }).conductorId).toBe(
      'beto',
    );
  });
});
