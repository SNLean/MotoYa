import { loadPartialConfig, transformSync } from '@babel/core';
import { describe, expect, it } from '@jest/globals';
import { readFileSync } from 'node:fs';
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

  it('se carga sin nombre de archivo, como hace Expo para su caché al arrancar', () => {
    // La misma carga que `getCacheKey` de @expo/metro-config (babel-transformer.js), que usa
    // `loadPartialConfigSync`; sin callback, `loadPartialConfig` es esa misma función.
    const cargar = () =>
      loadPartialConfig({
        cwd: RAIZ,
        root: RAIZ,
        extends: path.join(RAIZ, 'babel.config.js'),
        configFile: false,
        babelrc: false,
      });
    expect(cargar).not.toThrow();
  });

  it('sigue convirtiendo el código de la app', () => {
    expect(convertir('src/components/mapa/mapa-de-paradas.tsx')).not.toBeNull();
  });

  it('el preset que usa está en package.json, no llega solo como parte de expo', () => {
    const paquete = JSON.parse(readFileSync(path.join(RAIZ, 'package.json'), 'utf8')) as {
      devDependencies?: Record<string, string>;
    };
    expect(paquete.devDependencies).toHaveProperty('babel-preset-expo');
  });
});
