import { describe, expect, it } from '@jest/globals';

import { CATALOGO_MOTOS } from '@/data/motos';
import {
  autocompletar,
  coincide,
  MARCAS,
  modelosDe,
  normalizarBusqueda,
  sugerir,
} from '@/lib/sugerencias';

describe('normalizarBusqueda', () => {
  it('compara sin mayúsculas, tildes, espacios ni guiones', () => {
    expect(normalizarBusqueda(' XR-150 l ')).toBe('xr150l');
    expect(normalizarBusqueda('Ñandú Rally')).toBe('nandurally');
  });
});

describe('catálogo', () => {
  it('no repite marcas ni modelos dentro de una marca', () => {
    const marcas = MARCAS.map(normalizarBusqueda);
    expect(new Set(marcas).size).toBe(marcas.length);
    for (const { modelos } of CATALOGO_MOTOS) {
      const normalizados = modelos.map(normalizarBusqueda);
      expect(new Set(normalizados).size).toBe(normalizados.length);
    }
  });
});

describe('coincide', () => {
  it('busca desde el principio de la opción o de cualquiera de sus palabras', () => {
    expect(coincide('CG 150 Titan', 'titan')).toBe(true);
    expect(coincide('CG 150 Titan', '150 tit')).toBe(true);
    expect(coincide('Rouser NS 200', 'ns200')).toBe(true);
    expect(coincide('XR 150L', 'xr15')).toBe(true);
    expect(coincide('KN110-8', 'kn 110 8')).toBe(true);
  });

  it('no busca en el medio de una palabra', () => {
    expect(coincide('Royal Enfield', 'ya')).toBe(false);
    expect(coincide('Z400', '400')).toBe(false);
  });
});

describe('modelosDe', () => {
  it('encuentra la marca aunque esté escrita distinto', () => {
    expect(modelosDe('honda')).toContain('Wave 110 S');
    expect(modelosDe(' HONDA ')).toBe(modelosDe('Honda'));
  });

  it('no sugiere modelos sin marca o con una marca que no está en la lista', () => {
    expect(modelosDe('')).toEqual([]);
    expect(modelosDe('Hond')).toEqual([]);
    expect(modelosDe('Marca Rara')).toEqual([]);
  });
});

describe('sugerir', () => {
  const opciones = ['Wave 110 S', 'CG 150 Titan', 'XR 150L', 'XR 190L'];

  it('muestra todo si no hay nada escrito', () => {
    expect(sugerir('', opciones)).toEqual(opciones);
    expect(sugerir('  ', opciones)).toEqual(opciones);
  });

  it('filtra las que coinciden con lo escrito', () => {
    expect(sugerir('150', opciones)).toEqual(['CG 150 Titan', 'XR 150L']);
    expect(sugerir('titan', opciones)).toEqual(['CG 150 Titan']);
    expect(sugerir('xr1', opciones)).toEqual(['XR 150L', 'XR 190L']);
    expect(sugerir('zzz', opciones)).toEqual([]);
  });

  it('con una opción ya elegida muestra todas, con la elegida primero', () => {
    expect(sugerir('xr 150l', opciones)).toEqual([
      'XR 150L',
      'Wave 110 S',
      'CG 150 Titan',
      'XR 190L',
    ]);
  });
});

describe('autocompletar', () => {
  it('completa cuando al escribir queda una sola opción', () => {
    expect(autocompletar('X', 'Ya', MARCAS)).toBe('Yamaha');
    expect(autocompletar('XR 1', 'XR 15', modelosDe('Honda'))).toBe('XR 150L');
    expect(autocompletar('hond', 'honda', MARCAS)).toBe('Honda');
  });

  it('no completa si quedan varias o ninguna', () => {
    expect(autocompletar('M', 'Mo', MARCAS)).toBe('Mo');
    expect(autocompletar('XR 150L', 'XR 150L R', modelosDe('Honda'))).toBe('XR 150L R');
  });

  it('espera dos letras antes de completar', () => {
    expect(autocompletar('', 'z', MARCAS)).toBe('z');
    expect(autocompletar('z', 'zo', MARCAS)).toBe('Zontes');
  });

  it('nunca completa al borrar', () => {
    expect(autocompletar('Yamah', 'Yama', MARCAS)).toBe('Yama');
    expect(autocompletar('Yamaha', 'Yamah', MARCAS)).toBe('Yamah');
  });
});
