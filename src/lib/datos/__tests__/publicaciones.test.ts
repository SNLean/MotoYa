import { describe, expect, it, jest } from '@jest/globals';

import { cargarPaginaPerfil, filaAPublicacion, paraInicio } from '@/lib/datos/publicaciones';
import { supabase } from '@/lib/supabase';

jest.mock('@/lib/supabase', () => ({ supabase: { from: jest.fn() } }));

const fila = {
  id: 'p1',
  autor_id: 'ana',
  texto: 'Hola',
  creada_en: '2026-12-10T10:00:00Z',
  repost_de: null,
  me_gusta: [{ persona_id: 'beto' }],
  comentarios: [
    { id: 'c2', autor_id: 'ana', texto: 'Segundo', creado_en: '2026-12-10T12:00:00Z' },
    { id: 'c1', autor_id: 'beto', texto: 'Primero', creado_en: '2026-12-10T11:00:00Z' },
  ],
};

describe('publicaciones de Supabase', () => {
  it('recupera una página antigua y su original sin agregarlos a un inicio corto', async () => {
    const inicio = filaAPublicacion(fila);
    const repost = { ...fila, id: 'viejo', repost_de: 'original' };
    const original = { ...fila, id: 'original', autor_id: 'beto' };
    const consulta = {
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      order: jest.fn().mockReturnThis(),
      range: jest.fn((_desde: number, _hasta: number) => ({ data: [repost], count: 21 })),
      in: jest.fn().mockReturnThis(),
      returns: () => ({ data: [original, repost] }),
    };
    jest.mocked(supabase!.from).mockReturnValue(consulta as never);
    const pagina = await cargarPaginaPerfil('ana', 20, [inicio]);
    expect(consulta.eq).toHaveBeenCalledWith('autor_id', 'ana');
    expect(consulta.range).toHaveBeenCalledWith(20, 39);
    expect(consulta.in).toHaveBeenCalledWith('id', ['viejo', 'original']);
    expect(pagina.ids).toEqual(['viejo']);
    expect(pagina.total).toBe(21);
    expect(pagina.faltantes.map((p) => p.id)).toEqual(['original', 'viejo']);
    expect([inicio, ...pagina.faltantes].filter(paraInicio)).toEqual([inicio]);
  });
  it('lee rutas junto con fotos y omite la ruta nula de publicaciones anteriores', () => {
    const puntos = [{ latitude: -34, longitude: -58 }, { latitude: -35, longitude: -59 }];
    const ruta = {
      tipo: 'recorrida' as const,
      puntos,
      paradas: puntos.map((coordenada, i) => ({ nombre: `Parada ${i}`, coordenada })),
      distanciaMetros: 150000,
      duracionSegundos: 7200,
    };
    expect(filaAPublicacion({ ...fila, ruta, fotos: ['ana/a.jpg'] })).toMatchObject({
      ruta,
      fotos: ['motoya-servidor:ana/a.jpg'],
    });
    expect(filaAPublicacion({ ...fila, ruta: null })).toEqual(filaAPublicacion(fila));
  });

  it('conserva el orden de las fotos compartidas', () => {
    expect(filaAPublicacion({ ...fila, fotos: ['ana/b.jpg', 'ana/a.jpg'] }).fotos).toEqual([
      'motoya-servidor:ana/b.jpg',
      'motoya-servidor:ana/a.jpg',
    ]);
  });
  it('traduce la fila, con los comentarios en orden', () => {
    expect(filaAPublicacion(fila)).toEqual({
      id: 'p1',
      autorId: 'ana',
      texto: 'Hola',
      creadaEn: '2026-12-10T10:00:00Z',
      meGusta: ['beto'],
      comentarios: [
        { id: 'c1', autorId: 'beto', texto: 'Primero', creadoEn: '2026-12-10T11:00:00Z' },
        { id: 'c2', autorId: 'ana', texto: 'Segundo', creadoEn: '2026-12-10T12:00:00Z' },
      ],
    });
  });

  it('un repost apunta a la original; una publicación no tiene repostDe', () => {
    expect(filaAPublicacion(fila)).not.toHaveProperty('repostDe');
    expect(filaAPublicacion({ ...fila, texto: '', repost_de: 'p0' }).repostDe).toBe('p0');
  });
});
