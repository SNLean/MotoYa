jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

// Almacenamiento seguro en memoria: en las pruebas no hay Keychain ni Keystore.
jest.mock('expo-secure-store', () => {
  const datos = new Map();
  return {
    WHEN_UNLOCKED_THIS_DEVICE_ONLY: 'WHEN_UNLOCKED_THIS_DEVICE_ONLY',
    getItemAsync: jest.fn(async (clave) => datos.get(clave) ?? null),
    setItemAsync: jest.fn(async (clave, valor) => {
      datos.set(clave, valor);
    }),
    deleteItemAsync: jest.fn(async (clave) => {
      datos.delete(clave);
    }),
  };
});

// AES-GCM de verdad con el `crypto` de Node, con la misma forma que `expo-crypto`
// (lo combinado es IV de 12 bytes + cifrado + etiqueta de 16; los textos son base64).
// También los resúmenes SHA y `getRandomValues`, que usa `cripto-web.ts`.
jest.mock('expo-crypto', () => {
  const nodeCrypto = require('crypto');
  const aBuffer = (entrada) =>
    typeof entrada === 'string' ? Buffer.from(entrada, 'base64') : Buffer.from(entrada);

  class AESEncryptionKey {
    constructor(bytes) {
      this.datos = Buffer.from(bytes);
    }
    static async generate() {
      return new AESEncryptionKey(nodeCrypto.randomBytes(32));
    }
    static async import(entrada, codificacion) {
      return new AESEncryptionKey(
        typeof entrada === 'string' ? Buffer.from(entrada, codificacion) : entrada,
      );
    }
    async encoded(codificacion) {
      return this.datos.toString(codificacion);
    }
  }

  class AESSealedData {
    constructor(combinado) {
      this.datos = combinado;
    }
    static fromCombined(combinado) {
      return new AESSealedData(aBuffer(combinado));
    }
    async combined(codificacion) {
      return codificacion === 'base64' ? this.datos.toString('base64') : new Uint8Array(this.datos);
    }
  }

  return {
    CryptoDigestAlgorithm: {
      SHA1: 'SHA-1',
      SHA256: 'SHA-256',
      SHA384: 'SHA-384',
      SHA512: 'SHA-512',
      MD5: 'MD5',
    },
    digest: jest.fn(async (algoritmo, datos) => {
      const bytes = ArrayBuffer.isView(datos)
        ? new Uint8Array(datos.buffer, datos.byteOffset, datos.byteLength)
        : new Uint8Array(datos);
      const hash = nodeCrypto
        .createHash(algoritmo.replace('-', '').toLowerCase())
        .update(bytes)
        .digest();
      return hash.buffer.slice(hash.byteOffset, hash.byteOffset + hash.byteLength);
    }),
    getRandomValues: jest.fn((arreglo) => nodeCrypto.randomFillSync(arreglo)),
    AESKeySize: { AES128: 128, AES192: 192, AES256: 256 },
    AESEncryptionKey,
    AESSealedData,
    aesEncryptAsync: jest.fn(async (texto, clave) => {
      const iv = nodeCrypto.randomBytes(12);
      const cifrador = nodeCrypto.createCipheriv('aes-256-gcm', clave.datos, iv);
      const cifrado = Buffer.concat([cifrador.update(aBuffer(texto)), cifrador.final()]);
      return new AESSealedData(Buffer.concat([iv, cifrado, cifrador.getAuthTag()]));
    }),
    aesDecryptAsync: jest.fn(async (sellado, clave, opciones) => {
      const datos = sellado.datos;
      const descifrador = nodeCrypto.createDecipheriv(
        'aes-256-gcm',
        clave.datos,
        datos.subarray(0, 12),
      );
      descifrador.setAuthTag(datos.subarray(datos.length - 16));
      const plano = Buffer.concat([
        descifrador.update(datos.subarray(12, datos.length - 16)),
        descifrador.final(),
      ]);
      return opciones?.output === 'base64' ? plano.toString('base64') : new Uint8Array(plano);
    }),
  };
});
