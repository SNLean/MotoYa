import { describe, expect, it } from '@jest/globals';

import { filaAPublicacion } from '@/lib/datos/publicaciones';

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
