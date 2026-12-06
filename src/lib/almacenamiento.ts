/**
 * Dónde se guarda el estado de la app en el dispositivo. Casi todo va a
 * AsyncStorage, pero el perfil propio (`yo`, con DNI, teléfono, mail y patente)
 * va aparte: en el teléfono, al almacenamiento seguro del sistema (Keychain en
 * iOS, Keystore en Android), que además queda fuera de las copias de
 * seguridad; en la web, que no tiene uno, a `sessionStorage`, que se borra al
 * cerrar la pestaña. Ver `docs/decisiones/0008-perfil-en-almacenamiento-seguro.md`.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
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

const CLAVE_PERFIL = 'motoya.perfil';
// Solo se lee con el teléfono desbloqueado y no pasa a otro equipo con un backup.
const OPCIONES: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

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

// Las escrituras van de a una y en orden: una vieja nunca pisa a una nueva.
let cola: Promise<unknown> = Promise.resolve();
// Último perfil escrito, para no tocar el almacenamiento seguro en cada cambio
// del estado (`undefined`: no se sabe qué hay guardado).
let perfilEscrito: string | null | undefined;

function enCola<T>(tarea: () => Promise<T>): Promise<T> {
  const resultado = cola.then(tarea);
  cola = resultado.catch(() => undefined);
  return resultado;
}

function setItem(nombre: string, valor: string): Promise<void> {
  const { resto, perfil } = separarPerfil(valor);
  return enCola(async () => {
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
      await setItem(nombre, resto);
      return resto;
    }
    const perfil = await enCola(leerPerfil);
    perfilEscrito = perfil;
    return unirPerfil(resto, perfil);
  },
  setItem,
  removeItem: (nombre) =>
    enCola(async () => {
      perfilEscrito = (await escribirPerfil(null)) ? null : undefined;
      await AsyncStorage.removeItem(nombre);
    }),
};
