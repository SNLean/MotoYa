import { describe, expect, it } from '@jest/globals';
import { separarHashtags, tieneHashtag } from '@/lib/hashtags';

describe('hashtags del muro', () => {
  it('conserva espacios, puntuación y texto sin etiquetas', () => {
    expect(separarHashtags('🏍️ #Ruta_40, #Córdoba! moto#no')).toEqual([
      '🏍️ ',
      '#Ruta_40',
      ', ',
      '#Córdoba',
      '! moto#no',
    ]);
  });
  it('filtra por etiqueta completa sin distinguir mayúsculas ni composición del acento', () => {
    expect(tieneHashtag('#Co\u0301rdoba', '#CÓRDOBA')).toBe(true);
    expect(tieneHashtag('#Ruta_40', '#Ruta')).toBe(false);
  });
});
