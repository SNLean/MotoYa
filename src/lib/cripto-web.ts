/**
 * Lo que usa supabase-js de WebCrypto para el PKCE (ingreso con Google y
 * enlaces del mail), hecho con `expo-crypto`.
 *
 * En el teléfono no hay `crypto` global. Sin él, supabase-js arma el verificador
 * con `Math.random()` y lo manda tal cual (método `plain`), así que queda a la
 * vista en la dirección del pedido y en los registros de Supabase. Con esto, el
 * verificador sale del generador seguro del sistema y viaja solo su SHA-256
 * (método `S256`, RFC 7636). En la web no cambia nada: el navegador ya trae
 * WebCrypto.
 *
 * `crypto.subtle` queda solo con `digest`. Ojo con `supabase.auth.getClaims()`:
 * al ver `crypto.subtle` intenta verificar la firma con `importKey` y `verify`,
 * que acá no existen. En el teléfono hay que seguir usando `getUser()`.
 */
import { CryptoDigestAlgorithm, digest, getRandomValues } from 'expo-crypto';

/** Los SHA de WebCrypto, que `expo-crypto` llama igual. */
const ALGORITMOS: readonly string[] = [
  CryptoDigestAlgorithm.SHA1,
  CryptoDigestAlgorithm.SHA256,
  CryptoDigestAlgorithm.SHA384,
  CryptoDigestAlgorithm.SHA512,
];

/** `crypto.subtle.digest` de WebCrypto: el algoritmo va por nombre o como `{ name }`. */
export async function resumir(
  algoritmo: string | { name: string },
  datos: BufferSource,
): Promise<ArrayBuffer> {
  const nombre = (typeof algoritmo === 'string' ? algoritmo : algoritmo.name).toUpperCase();
  if (!ALGORITMOS.includes(nombre)) {
    throw new Error(`Algoritmo de resumen no soportado: ${nombre}`);
  }
  return digest(nombre as CryptoDigestAlgorithm, datos);
}

type CriptoGlobal = { getRandomValues?: unknown; subtle?: unknown };

/**
 * Completa el `crypto` global con `getRandomValues` y `subtle.digest` si faltan,
 * sin pisar lo que ya trae la plataforma. `destino` es para las pruebas.
 */
export function completarCriptoWeb(
  destino: { crypto?: CriptoGlobal } = globalThis as { crypto?: CriptoGlobal },
): void {
  const cripto = (destino.crypto ??= {});
  if (typeof cripto.getRandomValues !== 'function') cripto.getRandomValues = getRandomValues;
  cripto.subtle ??= { digest: resumir };
}
