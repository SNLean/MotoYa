import { transformSync } from '@babel/core';
import { describe, expect, it } from '@jest/globals';
import path from 'node:path';

const RAIZ = path.resolve(__dirname, '../../../..');

/** Así le pide Metro a Babel el código de un componente DOM, como el mapa. */
const COMPONENTE_DOM = {
  name: 'metro',
  bundler: 'metro',
  platform: 'web',
  isDomComponent: true,
  isDev: true,
};

const convertir = (archivo: string) =>
  transformSync('export const a = 1;', {
    filename: path.join(RAIZ, archivo),
    cwd: RAIZ,
    root: RAIZ,
    caller: COMPONENTE_DOM,
  });

describe('babel.config.js', () => {
  it('deja MapLibre como viene, porque sus hilos copian su propio código como texto', () => {
    expect(convertir('node_modules/maplibre-gl/dist/maplibre-gl.js')).toBeNull();
  });

  it('sigue convirtiendo el código de la app', () => {
    expect(convertir('src/components/mapa/mapa-de-paradas.tsx')).not.toBeNull();
  });
});
