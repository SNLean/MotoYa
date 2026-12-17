import { describe, expect, it } from '@jest/globals';
import { join, resolve, sep } from 'node:path';

import { archivoPedido } from '../servir-sitio';

const raiz = resolve('sitio');

describe('archivoPedido', () => {
  it('sirve index.html para la raíz y para una carpeta', () => {
    expect(archivoPedido(raiz, '/')).toBe(join(raiz, 'index.html'));
    expect(archivoPedido(raiz, '/eliminar-cuenta')).toBe(join(raiz, 'eliminar-cuenta', 'index.html'));
    expect(archivoPedido(raiz, '/insignias/')).toBe(join(raiz, 'insignias', 'index.html'));
  });

  it('ignora la consulta y decodifica la ruta', () => {
    expect(archivoPedido(raiz, '/fuentes/Archivo-Regular.ttf?v=2')).toBe(
      join(raiz, 'fuentes', 'Archivo-Regular.ttf'),
    );
    expect(archivoPedido(raiz, '/a%20b.svg')).toBe(join(raiz, 'a b.svg'));
  });

  it('no deja salir de sitio/', () => {
    const pedidos = [
      '/../package.json',
      '/%2e%2e/%2e%2e/.env.local',
      '/..%2f..%2f.env.local',
      '/..%5c..%5c.env.local',
      '/insignias/../../.env.local',
    ];
    for (const pedido of pedidos) {
      const archivo = archivoPedido(raiz, pedido);
      expect(archivo === null || archivo.startsWith(raiz + sep)).toBe(true);
    }
  });
});
