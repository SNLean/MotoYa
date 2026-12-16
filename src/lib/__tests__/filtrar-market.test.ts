import { describe, expect, it } from '@jest/globals';

import { filtrarMarket } from '@/lib/filtrar-market';
import type { Articulo } from '@/types/models';

const casco: Articulo = {
  id: 'a',
  vendedorId: 'yo',
  titulo: 'CASCO (réplica)',
  descripcion: 'Visor fotocromático',
  ubicacion: 'Córdoba capital',
  categoria: 'Accesorios',
  estado: 'Usado',
  precio: 200,
  fotos: [],
  creadoEn: '2026-01-01T10:00:00Z',
};

const articulos: Articulo[] = [
  casco,
  {
    ...casco,
    id: 'b',
    vendedorId: 'otro',
    titulo: 'Par de cascos',
    categoria: 'Indumentaria',
    estado: 'Nuevo',
    precio: 350,
    creadoEn: '2026-01-03T10:00:00Z',
  },
  {
    ...casco,
    id: 'c',
    titulo: 'Portacascos',
    descripcion: 'Para un casco',
    ubicacion: 'Rosario',
    precio: 90,
    creadoEn: '2026-01-02T10:00:00Z',
  },
];

function ids(filtros: Partial<Parameters<typeof filtrarMarket>[1]>) {
  return filtrarMarket(articulos, {
    busqueda: '',
    categoria: null,
    estado: null,
    ubicacion: '',
    orden: 'recientes',
    vista: 'todos',
    favoritos: new Set(['b', 'c']),
    ...filtros,
  }).map((a) => a.id);
}

describe('filtrarMarket', () => {
  it('busca en título, descripción y ubicación sin distinguir tildes ni mayúsculas', () => {
    expect(ids({ busqueda: ' REPLICA ' })).toEqual(['a']);
    expect(ids({ busqueda: 'fotocromatico' })).toEqual(['b', 'a']);
    expect(ids({ busqueda: 'cordoba' })).toEqual(['b', 'a']);
  });

  it('reconoce casco y cascos como palabras del título y conserva la categoría original', () => {
    expect(ids({ categoria: 'Cascos' })).toEqual(['b', 'a']);
    expect(ids({ categoria: 'Accesorios' })).toEqual(['c', 'a']);
  });

  it('combina ubicación parcial, estado y vista', () => {
    expect(ids({ vista: 'favoritos' })).toEqual(['b', 'c']);
    expect(ids({ ubicacion: 'ORDOB', estado: 'Usado' })).toEqual(['a']);
    expect(ids({ vista: 'favoritos', ubicacion: 'ORDOB', estado: 'Nuevo' })).toEqual(['b']);
    expect(ids({ vista: 'propios', cuenta: 'yo' })).toEqual(['c', 'a']);
    expect(ids({ vista: 'propios' })).toEqual([]);
  });

  it('ordena por fecha o precio sin reordenar la entrada', () => {
    expect(ids({})).toEqual(['b', 'c', 'a']);
    expect(ids({ orden: 'menor' })).toEqual(['c', 'a', 'b']);
    expect(ids({ orden: 'mayor' })).toEqual(['b', 'a', 'c']);
    expect(articulos.map((a) => a.id)).toEqual(['a', 'b', 'c']);
  });
});
