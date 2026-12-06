import { describe, expect, it } from '@jest/globals';

import { completarCriptoWeb, resumir } from '@/lib/cripto-web';

type Destino = NonNullable<Parameters<typeof completarCriptoWeb>[0]>;

type CriptoCompletado = {
  getRandomValues: <T extends ArrayBufferView>(arreglo: T) => T;
  subtle: { digest: typeof resumir };
};

function enHex(bytes: ArrayBuffer): string {
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** El desafío PKCE `S256` tal como lo arma supabase-js: SHA-256 en base64url. */
async function desafioPkce(cripto: CriptoCompletado, verificador: string): Promise<string> {
  const hash = await cripto.subtle.digest('SHA-256', new TextEncoder().encode(verificador));
  return btoa(String.fromCharCode(...new Uint8Array(hash)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

describe('completarCriptoWeb', () => {
  it('agrega getRandomValues y subtle.digest donde no hay crypto (el teléfono)', () => {
    const destino: Destino = {};
    completarCriptoWeb(destino);
    const cripto = destino.crypto as CriptoCompletado;
    expect(typeof cripto.getRandomValues).toBe('function');
    expect(typeof cripto.subtle.digest).toBe('function');
  });

  it('no pisa el crypto que ya trae la plataforma (la web)', () => {
    const getRandomValues = () => undefined;
    const subtle = {};
    const destino = { crypto: { getRandomValues, subtle } };
    completarCriptoWeb(destino);
    expect(destino.crypto.getRandomValues).toBe(getRandomValues);
    expect(destino.crypto.subtle).toBe(subtle);
  });

  it('getRandomValues llena el arreglo que le pasan, como lo usa supabase-js', () => {
    const destino: Destino = {};
    completarCriptoWeb(destino);
    const arreglo = new Uint32Array(56);
    const devuelto = (destino.crypto as CriptoCompletado).getRandomValues(arreglo);
    expect(devuelto).toBe(arreglo);
    expect(arreglo.some((n) => n !== 0)).toBe(true);
  });

  it('arma el desafío S256 del ejemplo del RFC 7636', async () => {
    const destino: Destino = {};
    completarCriptoWeb(destino);
    const desafio = await desafioPkce(
      destino.crypto as CriptoCompletado,
      'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk',
    );
    expect(desafio).toBe('E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM');
  });
});

describe('resumir', () => {
  it('calcula SHA-256 con el nombre o con { name }', async () => {
    const abc = new TextEncoder().encode('abc');
    const esperado = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';
    expect(enHex(await resumir('SHA-256', abc))).toBe(esperado);
    expect(enHex(await resumir({ name: 'sha-256' }, abc))).toBe(esperado);
  });

  it('rechaza lo que no es SHA', async () => {
    await expect(resumir('MD5', new Uint8Array())).rejects.toThrow('no soportado');
  });
});
