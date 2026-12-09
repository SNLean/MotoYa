import { describe, expect, it } from '@jest/globals';

import {
  agregarFotos,
  archivoDeFotoGuardada,
  lugaresLibres,
  MAX_FOTOS,
  moverFoto,
  portadaDe,
  quitarFoto,
  referenciaDeFotoGuardada,
  validarFotos,
} from '@/lib/fotos';

const muchas = (n: number) => Array.from({ length: n }, (_, i) => `f${i}`);

describe('fotos de un artículo', () => {
  it('la portada es la primera', () => {
    expect(portadaDe(['a', 'b'])).toBe('a');
    expect(portadaDe([])).toBeUndefined();
  });

  it('suma al final, sin repetir ni pasarse del máximo', () => {
    expect(agregarFotos(['a'], ['b', 'a', 'c'])).toEqual(['a', 'b', 'c']);
    expect(agregarFotos(muchas(MAX_FOTOS - 1), ['x', 'y'])).toHaveLength(MAX_FOTOS);
    expect(lugaresLibres(muchas(MAX_FOTOS))).toBe(0);
    expect(lugaresLibres(['a'])).toBe(MAX_FOTOS - 1);
  });

  it('mueve una foto y la que pasa a la primera posición es la nueva portada', () => {
    expect(moverFoto(['a', 'b', 'c'], 1, 0)).toEqual(['b', 'a', 'c']);
    expect(moverFoto(['a', 'b', 'c'], 0, 2)).toEqual(['b', 'c', 'a']);
    expect(moverFoto(['a', 'b'], 0, -1)).toEqual(['a', 'b']);
    expect(moverFoto(['a', 'b'], 1, 2)).toEqual(['a', 'b']);
  });

  it('saca la foto indicada', () => {
    expect(quitarFoto(['a', 'b', 'c'], 1)).toEqual(['a', 'c']);
  });

  it('pide al menos una foto y no más del máximo', () => {
    expect(validarFotos([])).toBe('Sumá al menos una foto.');
    expect(validarFotos(['a'])).toBeNull();
    expect(validarFotos(muchas(MAX_FOTOS + 1))).toMatch(/hasta/);
  });

  it('anota las fotos guardadas por nombre de archivo, sin carpetas', () => {
    expect(archivoDeFotoGuardada(referenciaDeFotoGuardada('foto-abc1.jpg'))).toBe('foto-abc1.jpg');
    expect(archivoDeFotoGuardada('motoya-foto:../secreto.jpg')).toBeNull();
    expect(archivoDeFotoGuardada('file:///cache/x.jpg')).toBeNull();
    expect(archivoDeFotoGuardada('data:image/jpeg;base64,AAAA')).toBeNull();
  });
});
