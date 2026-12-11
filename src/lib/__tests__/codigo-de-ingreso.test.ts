import { describe, expect, it } from '@jest/globals';

import { mensajeDeEnvio, mensajeDelCodigo, normalizarCodigo } from '@/lib/codigo-de-ingreso';

describe('normalizarCodigo', () => {
  it('deja solo las cifras, hasta 6', () => {
    expect(normalizarCodigo('123 456')).toBe('123456');
    expect(normalizarCodigo('12-34-56-78')).toBe('123456');
    expect(normalizarCodigo('abc')).toBe('');
  });
});

describe('mensajeDelCodigo', () => {
  it('dice qué hacer en cada caso', () => {
    expect(mensajeDelCodigo('incorrecto')).toMatch(/no es/);
    expect(mensajeDelCodigo('vencido')).toMatch(/Pedí otro/);
    expect(mensajeDelCodigo('sin-intentos')).toMatch(/Pedí otro/);
  });
});

describe('mensajeDeEnvio', () => {
  it('distingue el tope, la falta de configuración y la sesión vencida', () => {
    expect(mensajeDeEnvio(429, { error: 'muchos-codigos' })).toMatch(/una hora/);
    expect(mensajeDeEnvio(503, { error: 'sin-configurar' })).toMatch(/configurado/);
    expect(mensajeDeEnvio(404, null)).toMatch(/configurado/);
    expect(mensajeDeEnvio(401, null)).toMatch(/sesión/);
    expect(mensajeDeEnvio(null, null)).toMatch(/conexión/);
  });
});
