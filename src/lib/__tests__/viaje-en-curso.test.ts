import { describe, expect, it } from '@jest/globals';

import { datosDeLaIsla, islaDisponible, viajeEnCurso } from '@/lib/viaje-en-curso';
import type { Pedido } from '@/types/models';

const pedido = (cambios: Partial<Pedido>): Pedido => ({
  id: 'pd-1',
  tipo: 'viaje',
  solicitanteId: 'u-sofia',
  origen: 'Centro',
  destino: 'Nueva Córdoba',
  detalle: '',
  precioOfrecido: 3500,
  estado: 'buscando',
  creadoEn: '2026-12-06T12:00:00.000Z',
  ...cambios,
});

describe('viajeEnCurso', () => {
  it('es el pedido que aceptaste y todavía no terminó', () => {
    const pedidos = [
      pedido({ id: 'pd-1', estado: 'buscando' }),
      pedido({ id: 'pd-2', estado: 'aceptado', conductorId: 'u-otro' }),
      pedido({ id: 'pd-3', estado: 'terminado', conductorId: 'u-yo' }),
      pedido({ id: 'pd-4', estado: 'aceptado', conductorId: 'u-yo' }),
    ];
    expect(viajeEnCurso(pedidos, 'u-yo')?.id).toBe('pd-4');
  });

  it('no hay ninguno sin sesión ni sin pedidos aceptados por vos', () => {
    const pedidos = [pedido({ estado: 'aceptado', conductorId: 'u-yo' })];
    expect(viajeEnCurso(pedidos, undefined)).toBeUndefined();
    expect(viajeEnCurso([pedido({ estado: 'terminado', conductorId: 'u-yo' })], 'u-yo')).toBe(
      undefined,
    );
  });
});

describe('datosDeLaIsla', () => {
  it('muestra el primer nombre, el destino y el precio de un viaje', () => {
    const datos = datosDeLaIsla(pedido({ destino: ' Nueva Córdoba ' }), {
      nombreCompleto: 'Sofía Romero',
    });
    expect(datos).toEqual({
      icono: 'motorcycle',
      titulo: 'Llevás a Sofía',
      destino: 'Hasta Nueva Córdoba',
      corto: 'Viaje',
      precio: '$ 3.500',
    });
  });

  it('distingue los paquetes y se arregla sin el nombre', () => {
    const paquete = pedido({ tipo: 'paquete' });
    expect(datosDeLaIsla(paquete, { nombreCompleto: 'Sofía Romero' })).toMatchObject({
      icono: 'shippingbox.fill',
      titulo: 'Llevás el paquete de Sofía',
      corto: 'Envío',
    });
    expect(datosDeLaIsla(paquete, undefined).titulo).toBe('Envío en curso');
    expect(datosDeLaIsla(pedido({}), undefined).titulo).toBe('Viaje en curso');
  });

  it('nunca lleva el apellido ni datos privados', () => {
    const texto = JSON.stringify(datosDeLaIsla(pedido({}), { nombreCompleto: 'Sofía Romero' }));
    expect(texto).not.toContain('Romero');
  });
});

describe('islaDisponible', () => {
  it('no está fuera del iPhone con la app propia (en las pruebas no hay módulo nativo)', () => {
    expect(islaDisponible()).toBe(false);
  });
});
