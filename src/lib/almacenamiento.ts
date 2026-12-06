/**
 * Dónde se guardan en el dispositivo el estado de la app y la sesión de
 * Supabase. Ver `docs/decisiones/0008-perfil-en-almacenamiento-seguro.md`.
 *
 * - Estado de la app: casi todo va a AsyncStorage, pero el perfil propio (`yo`,
 *   con DNI, teléfono, mail y patente) va aparte. En el teléfono va al
 *   almacenamiento seguro del sistema (Keychain en iOS, Keystore en Android),
 *   que además queda fuera de las copias de seguridad; en la web, que no tiene
 *   uno, a `sessionStorage`, que se borra al cerrar la pestaña.
 * - Sesión de Supabase (en el teléfono): se guarda cifrada con AES-256-GCM en
 *   AsyncStorage, y la clave va al almacenamiento seguro. La sesión entera no
 *   va directo ahí porque algunas versiones de iOS no aceptan valores tan
 *   grandes.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  aesDecryptAsync,
  aesEncryptAsync,
  AESEncryptionKey,
  AESKeySize,
  AESSealedData,
} from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import type { StateStorage } from 'zustand/middleware';

/** Lo que guarda zustand (`state` y `version`), más el id del perfil guardado aparte. */
type Guardado = {
  state: { yo?: { id: string } | null } & Record<string, unknown>;
  version?: number;
  /** De quién es el perfil guardado aparte. No está en lo guardado antes de separarlo. */
  perfilId?: string | null;
};

/**
 * Separa el perfil propio del resto del estado guardado. El resto lleva el id
 * del perfil para poder reconocerlo al volver a juntarlos.
 */
export function separarPerfil(valor: string): { resto: string; perfil: string | null } {
  const guardado = JSON.parse(valor) as Guardado;
  const yo = guardado.state.yo ?? null;
  const resto: Guardado = {
    ...guardado,
    state: { ...guardado.state, yo: null },
    perfilId: yo?.id ?? null,
  };
  return { resto: JSON.stringify(resto), perfil: yo ? JSON.stringify(yo) : null };
}

/**
 * Vuelve a juntar el estado con el perfil guardado aparte. El perfil solo vale
 * si es el de la sesión que quedó guardada: si falta, está dañado o es de otra
 * cuenta, no hay sesión y la app vuelve a pedirla.
 */
export function unirPerfil(resto: string, perfil: string | null): string {
  const { perfilId, ...guardado } = JSON.parse(resto) as Guardado;
  if (perfilId === undefined) return resto;
  let yo = null;
  try {
    const leido = perfil === null ? null : (JSON.parse(perfil) as { id?: unknown });
    if (perfilId !== null && leido?.id === perfilId) yo = leido;
  } catch {
    // Perfil dañado: se trata como si no estuviera.
  }
  return JSON.stringify({ ...guardado, state: { ...guardado.state, yo } });
}

/** `true` si el perfil todavía está adentro de lo guardado (antes de esta separación). */
export function tienePerfilAdentro(valor: string): boolean {
  return (JSON.parse(valor) as Guardado).perfilId === undefined;
}

/** Pasa un texto a bytes UTF-8 (lo que cifra `expo-crypto`). */
export function textoABytes(texto: string): Uint8Array {
  const bytes: number[] = [];
  for (const caracter of texto) {
    const c = caracter.codePointAt(0) ?? 0;
    if (c < 0x80) bytes.push(c);
    else if (c < 0x800) bytes.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
    else if (c < 0x10000) {
      bytes.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
    } else {
      bytes.push(
        0xf0 | (c >> 18),
        0x80 | ((c >> 12) & 0x3f),
        0x80 | ((c >> 6) & 0x3f),
        0x80 | (c & 0x3f),
      );
    }
  }
  return Uint8Array.from(bytes);
}

/** Lee bytes UTF-8 como texto (lo inverso de `textoABytes`). */
export function bytesATexto(bytes: Uint8Array): string {
  let texto = '';
  let i = 0;
  while (i < bytes.length) {
    const primero = bytes[i];
    const largo = primero < 0x80 ? 1 : primero < 0xe0 ? 2 : primero < 0xf0 ? 3 : 4;
    let c = largo === 1 ? primero : primero & (0xff >> (largo + 1));
    for (let j = 1; j < largo; j++) c = (c << 6) | (bytes[i + j] & 0x3f);
    texto += String.fromCodePoint(c);
    i += largo;
  }
  return texto;
}

// Solo se lee con el teléfono desbloqueado y no pasa a otro equipo con un backup.
const OPCIONES: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

/** Hace que las tareas corran de a una y en orden: una vieja nunca pisa a una nueva. */
function crearCola() {
  let cola: Promise<unknown> = Promise.resolve();
  return <T>(tarea: () => Promise<T>): Promise<T> => {
    const resultado = cola.then(tarea);
    cola = resultado.catch(() => undefined);
    return resultado;
  };
}

// --- Estado de la app ---

const CLAVE_PERFIL = 'motoya.perfil';

async function leerPerfil(): Promise<string | null> {
  try {
    if (Platform.OS === 'web') return globalThis.sessionStorage?.getItem(CLAVE_PERFIL) ?? null;
    return await SecureStore.getItemAsync(CLAVE_PERFIL, OPCIONES);
  } catch {
    return null;
  }
}

/** Devuelve `false` si no se pudo guardar (el perfil queda solo en memoria). */
async function escribirPerfil(perfil: string | null): Promise<boolean> {
  try {
    if (Platform.OS === 'web') {
      const sesion = globalThis.sessionStorage;
      if (!sesion) return false;
      if (perfil === null) sesion.removeItem(CLAVE_PERFIL);
      else sesion.setItem(CLAVE_PERFIL, perfil);
    } else if (perfil === null) {
      await SecureStore.deleteItemAsync(CLAVE_PERFIL, OPCIONES);
    } else {
      await SecureStore.setItemAsync(CLAVE_PERFIL, perfil, OPCIONES);
    }
    return true;
  } catch {
    return false;
  }
}

const enColaEstado = crearCola();
// Último perfil escrito, para no tocar el almacenamiento seguro en cada cambio
// del estado (`undefined`: no se sabe qué hay guardado).
let perfilEscrito: string | null | undefined;

function guardarEstado(nombre: string, valor: string): Promise<void> {
  const { resto, perfil } = separarPerfil(valor);
  return enColaEstado(async () => {
    // Primero el perfil: si la app se cierra en el medio, el resto todavía
    // apunta al perfil anterior y no se mezclan cuentas.
    if (perfil !== perfilEscrito) {
      perfilEscrito = (await escribirPerfil(perfil)) ? perfil : undefined;
    }
    await AsyncStorage.setItem(nombre, resto);
  });
}

/** Almacenamiento del estado de la app para `persist` de zustand. */
export const almacenamientoDelEstado: StateStorage = {
  getItem: async (nombre) => {
    const resto = await AsyncStorage.getItem(nombre);
    if (resto === null) return null;
    // Guardado por una versión anterior, con el perfil adentro: se separa ahora.
    if (tienePerfilAdentro(resto)) {
      await guardarEstado(nombre, resto);
      return resto;
    }
    const perfil = await enColaEstado(leerPerfil);
    perfilEscrito = perfil;
    return unirPerfil(resto, perfil);
  },
  setItem: guardarEstado,
  removeItem: (nombre) =>
    enColaEstado(async () => {
      perfilEscrito = (await escribirPerfil(null)) ? null : undefined;
      await AsyncStorage.removeItem(nombre);
    }),
};

// --- Sesión de Supabase ---

const CLAVE_SESION = 'motoya.clave-sesion';
/** Marca lo cifrado. Lo guardado antes de cifrar no la tiene (y el base64 no usa `:`). */
const PREFIJO_CIFRADO = 'cifrado-v1:';

const enColaSesion = crearCola();
let claveEnMemoria: AESEncryptionKey | null = null;

/**
 * La clave con la que se cifra la sesión. Con `crear`, si no hay una la genera
 * y la guarda; sin `crear`, devuelve `null`. Falla si el almacenamiento seguro
 * no responde (por ejemplo, con el teléfono bloqueado).
 */
async function claveDeSesion(crear: boolean): Promise<AESEncryptionKey | null> {
  if (claveEnMemoria) return claveEnMemoria;
  const guardada = await SecureStore.getItemAsync(CLAVE_SESION, OPCIONES);
  if (guardada) {
    claveEnMemoria = (await AESEncryptionKey.import(guardada, 'hex')) as AESEncryptionKey;
  } else if (crear) {
    const nueva = (await AESEncryptionKey.generate(AESKeySize.AES256)) as AESEncryptionKey;
    await SecureStore.setItemAsync(CLAVE_SESION, await nueva.encoded('hex'), OPCIONES);
    claveEnMemoria = nueva;
  }
  return claveEnMemoria;
}

async function guardarCifrado(nombre: string, valor: string): Promise<void> {
  const clave = await claveDeSesion(true);
  if (!clave) throw new Error('No se pudo crear la clave de la sesión.');
  const sellado = await aesEncryptAsync(textoABytes(valor), clave);
  await AsyncStorage.setItem(nombre, PREFIJO_CIFRADO + (await sellado.combined('base64')));
}

async function leerCifrado(nombre: string): Promise<string | null> {
  const guardado = await AsyncStorage.getItem(nombre);
  if (guardado === null) return null;
  // Guardado sin cifrar por una versión anterior: se cifra ahora.
  if (!guardado.startsWith(PREFIJO_CIFRADO)) {
    await guardarCifrado(nombre, guardado);
    return guardado;
  }
  let clave: AESEncryptionKey | null;
  try {
    clave = await claveDeSesion(false);
  } catch {
    // No se pudo leer la clave, pero puede seguir ahí: no se borra nada.
    return null;
  }
  try {
    if (!clave) throw new Error('Falta la clave de la sesión.');
    const sellado = AESSealedData.fromCombined(guardado.slice(PREFIJO_CIFRADO.length));
    return bytesATexto(await aesDecryptAsync(sellado, clave, { output: 'bytes' }));
  } catch {
    // Sin la clave (por ejemplo, un backup restaurado en otro teléfono) o con el
    // dato dañado, la sesión no se puede recuperar: se borra y hay que ingresar.
    await AsyncStorage.removeItem(nombre);
    return null;
  }
}

/** Almacenamiento de la sesión de Supabase en el teléfono (tokens y verificador de PKCE). */
export const almacenamientoDeSesion = {
  getItem: (nombre: string) => enColaSesion(() => leerCifrado(nombre)),
  setItem: (nombre: string, valor: string) => enColaSesion(() => guardarCifrado(nombre, valor)),
  removeItem: (nombre: string) => enColaSesion(() => AsyncStorage.removeItem(nombre)),
};
