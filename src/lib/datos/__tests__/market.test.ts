import { describe, expect, it } from '@jest/globals';

import { datosAColumnas, filaAArticulo } from '@/lib/datos/market';
import { referenciaDeFotoEnServidor, rutaDeFotoEnServidor } from '@/lib/fotos';

const cuenta = '0b1c2d3e-0000-4000-8000-00000000000a';
const ruta = `${cuenta}/foto-1.jpg`;

const fila = {
  id: 'a1',
  vendedor_id: cuenta,
  titulo: 'Casco',
  precio: 50000,
  precio_anterior: null,
  categoria: 'Indumentaria' as const,
  estado: 'Usado' as const,
  descripcion: '',
  ubicacion: 'Córdoba',
  fotos: [ruta],
  creado_en: '2026-12-10T10:00:00Z',
  vendido_en: null,
};

describe('fotos subidas', () => {
  it('ida y vuelta entre la ruta del bucket y la referencia', () => {
    expect(rutaDeFotoEnServidor(referenciaDeFotoEnServidor(ruta))).toBe(ruta);
  });

  it('no acepta rutas raras ni fotos del teléfono', () => {
    expect(rutaDeFotoEnServidor(`motoya-servidor:${cuenta}/../otra.jpg`)).toBeNull();
    expect(rutaDeFotoEnServidor('motoya-servidor:foto.jpg')).toBeNull();
    expect(rutaDeFotoEnServidor('motoya-foto:a.jpg')).toBeNull();
  });
});

describe('artículos de Supabase', () => {
  it('traduce la fila, con las fotos como referencias', () => {
    const articulo = filaAArticulo(fila);
    expect(articulo.fotos).toEqual([referenciaDeFotoEnServidor(ruta)]);
    expect(articulo).not.toHaveProperty('precioAnterior');
    expect(articulo).not.toHaveProperty('vendidoEn');
  });

  it('lee la rebaja y la venta', () => {
    const articulo = filaAArticulo({
      ...fila,
      precio_anterior: 60000,
      vendido_en: '2026-12-10T11:00:00Z',
    });
    expect(articulo.precioAnterior).toBe(60000);
    expect(articulo.vendidoEn).toBe('2026-12-10T11:00:00Z');
  });

  it('para guardar, las fotos tienen que estar subidas', () => {
    const { id: _, vendedorId: __, creadoEn: ___, ...datos } = filaAArticulo(fila);
    expect(datosAColumnas(datos, 60000)).toMatchObject({ fotos: [ruta], precio_anterior: 60000 });
    expect(() => datosAColumnas({ ...datos, fotos: ['motoya-foto:a.jpg'] })).toThrow();
  });
});
