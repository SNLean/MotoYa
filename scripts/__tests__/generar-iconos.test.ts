import { describe, expect, it } from '@jest/globals';

import {
  archivos,
  colorIconComposer,
  iconJson,
  lienzo,
  LIMA_CHALECO,
  simbolo,
  VERDE_TALLER,
} from '../generar-iconos';

describe('simbolo', () => {
  it('dibuja la Y en lima, girada 25°, y sin sombra salvo que se pida', () => {
    const svg = simbolo();
    expect(svg).toContain(`stroke="${LIMA_CHALECO}"`);
    expect(svg).toContain('rotate(25 50 50)');
    expect(svg).not.toContain('stroke-opacity');
    expect(simbolo({ sombra: true })).toContain('stroke="#000" stroke-opacity=".2"');
  });

  it('achica desde el centro cuando se pide otra escala', () => {
    expect(simbolo({ escala: 0.5 })).toContain('translate(50 50) scale(0.5) translate(-50 -50)');
    expect(simbolo()).not.toContain('scale(');
  });
});

describe('lienzo', () => {
  it('pone el fondo con o sin puntas redondeadas, o lo deja transparente', () => {
    expect(lienzo('', { lado: 48, fondo: VERDE_TALLER, redondeo: 23 })).toContain(
      `<rect width="100" height="100" rx="23" fill="${VERDE_TALLER}"/>`,
    );
    expect(lienzo('', { lado: 48, fondo: VERDE_TALLER })).not.toContain('rx=');
    expect(lienzo('', { lado: 48 })).not.toContain('<rect');
    expect(lienzo('', { lado: 48 })).toContain('width="48" height="48"');
  });
});

describe('archivos', () => {
  const todos = archivos();

  it('el ícono general llena el cuadrado hasta el borde: la forma la pone el sistema', () => {
    expect(todos['assets/images/icon.png']).toContain(`fill="${VERDE_TALLER}"`);
    expect(todos['assets/images/icon.png']).not.toContain('rx=');
  });

  it('el monocromo de Android es blanco, sin sombra ni fondo', () => {
    const mono = todos['assets/images/android-icon-monochrome.png'];
    expect(mono).toContain('stroke="#FFFFFF"');
    expect(mono).not.toContain('stroke-opacity');
    expect(mono).not.toContain('<rect');
  });

  it('el frente de Android queda dentro de la zona segura (72 de 108 dp)', () => {
    expect(todos['assets/images/android-icon-foreground.png']).toContain(`scale(${72 / 108})`);
  });

  it('nada usa el naranja del ícono de ejemplo', () => {
    for (const svg of Object.values(todos)) expect(svg).not.toMatch(/#C2410C/i);
  });
});

describe('ícono de iOS', () => {
  it('escribe el verde como lo guarda Icon Composer', () => {
    expect(colorIconComposer('#0F6B45')).toBe('srgb:0.05882,0.41961,0.27059,1.00000');
  });

  it('tiene una sola capa, la Y, y el fondo verde lleno', () => {
    const json = iconJson();
    expect(json.fill.solid).toBe(colorIconComposer(VERDE_TALLER));
    expect(json.groups[0].layers).toEqual([{ 'image-name': 'saludo.svg', name: 'saludo' }]);
  });
});
