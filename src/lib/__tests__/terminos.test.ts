import { describe, expect, it } from '@jest/globals';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  aceptarTerminos,
  leerAceptacion,
  URL_PRIVACIDAD,
  URL_TERMINOS,
  validarAceptacion,
  VERSION_TERMINOS,
} from '@/lib/terminos';

/** La versión que dice la página publicada (`sitio-fuente/paginas/<id>.html`). */
function versionDeLaPagina(id: 'privacidad' | 'terminos'): number {
  const html = readFileSync(join(__dirname, '../../../sitio-fuente/paginas', `${id}.html`), 'utf8');
  const version = /Versión (\d+)(?:,| ·)/.exec(html)?.[1];
  if (!version) throw new Error(`La página ${id} no dice su versión`);
  return Number(version);
}

describe('versión de la política y los términos', () => {
  it('hoy es la 1', () => {
    expect(VERSION_TERMINOS).toBe(1);
  });

  it('coincide con la que dicen las páginas publicadas', () => {
    expect(versionDeLaPagina('privacidad')).toBe(VERSION_TERMINOS);
    expect(versionDeLaPagina('terminos')).toBe(VERSION_TERMINOS);
  });

  it('los enlaces van a las páginas de la landing', () => {
    expect(URL_PRIVACIDAD).toBe('https://motosargentina.com/privacidad/');
    expect(URL_TERMINOS).toBe('https://motosargentina.com/terminos/');
  });
});

describe('aceptación', () => {
  it('guarda la versión vigente y el momento', () => {
    const ahora = new Date('2026-12-10T15:30:00.000Z');
    expect(aceptarTerminos(ahora)).toEqual({
      version: VERSION_TERMINOS,
      aceptadosEn: '2026-12-10T15:30:00.000Z',
    });
  });

  it('lee una aceptación guardada', () => {
    const guardada = { version: 1, aceptadosEn: '2026-12-10T15:30:00.000Z' };
    expect(leerAceptacion(guardada)).toEqual(guardada);
    // Las fechas con otra zona horaria quedan en UTC.
    expect(leerAceptacion({ version: 1, aceptadosEn: '2026-12-10T12:30:00-03:00' })).toEqual(
      guardada,
    );
  });

  it('descarta lo que no es una aceptación válida', () => {
    expect(leerAceptacion(undefined)).toBeNull();
    expect(leerAceptacion(null)).toBeNull();
    expect(leerAceptacion('1')).toBeNull();
    expect(leerAceptacion({ version: 1 })).toBeNull();
    expect(leerAceptacion({ version: 0, aceptadosEn: '2026-12-10T15:30:00Z' })).toBeNull();
    expect(leerAceptacion({ version: 1.5, aceptadosEn: '2026-12-10T15:30:00Z' })).toBeNull();
    expect(leerAceptacion({ version: '1', aceptadosEn: '2026-12-10T15:30:00Z' })).toBeNull();
    expect(leerAceptacion({ version: 1, aceptadosEn: 'ayer' })).toBeNull();
  });

  it('sin la casilla marcada no se puede crear la cuenta', () => {
    expect(validarAceptacion(false)).toBe(
      'Para crear tu cuenta tenés que aceptar la política de privacidad y los términos.',
    );
    expect(validarAceptacion(true)).toBeNull();
  });
});
