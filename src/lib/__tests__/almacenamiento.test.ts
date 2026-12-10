import { describe, expect, it } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

import {
  almacenamientoDeSesion,
  almacenamientoDelEstado,
  bytesATexto,
  separarPerfil,
  textoABytes,
  tienePerfilAdentro,
  unirPerfil,
} from '@/lib/almacenamiento';
import { useAppStore } from '@/store/app-store';

const yo = {
  id: 'u1',
  nombreCompleto: 'Ana López',
  dni: '35123456',
  telefono: '1123456789',
  email: 'ana@gmail.com',
  moto: { marca: 'Honda', modelo: 'Wave 110', anio: 2020, patente: 'A123BCD' },
  creadoEn: '2026-12-05T00:00:00.000Z',
  terminos: { version: 1, aceptadosEn: '2026-12-05T00:00:00.000Z' },
};

const guardado = (perfil: unknown) =>
  JSON.stringify({ state: { yo: perfil, amigos: ['u2'] }, version: 2 });

/** Deja terminar las escrituras pendientes (los mocks responden enseguida). */
const esperarEscrituras = () => new Promise((listo) => setTimeout(listo, 0));

describe('separar el perfil del resto del estado', () => {
  it('saca el perfil y deja solo su id', () => {
    const { resto, perfil } = separarPerfil(guardado(yo));
    expect(resto).not.toContain('35123456');
    expect(resto).not.toContain('A123BCD');
    expect(JSON.parse(resto)).toEqual({
      state: { yo: null, amigos: ['u2'] },
      version: 2,
      perfilId: 'u1',
    });
    expect(JSON.parse(perfil ?? 'null')).toEqual(yo);
  });

  it('sin sesión no hay perfil', () => {
    const { resto, perfil } = separarPerfil(guardado(null));
    expect(perfil).toBeNull();
    expect(JSON.parse(resto).perfilId).toBeNull();
  });

  it('vuelve a juntarlos', () => {
    const { resto, perfil } = separarPerfil(guardado(yo));
    expect(JSON.parse(unirPerfil(resto, perfil))).toEqual(JSON.parse(guardado(yo)));
  });

  it('un perfil que falta, está dañado o es de otra cuenta no inicia sesión', () => {
    const { resto } = separarPerfil(guardado(yo));
    const yoAlUnir = (perfil: string | null) => JSON.parse(unirPerfil(resto, perfil)).state.yo;
    expect(yoAlUnir(null)).toBeNull();
    expect(yoAlUnir('{dañado')).toBeNull();
    expect(yoAlUnir(JSON.stringify({ ...yo, id: 'otra-cuenta' }))).toBeNull();
  });

  it('reconoce lo guardado antes, con el perfil adentro', () => {
    expect(tienePerfilAdentro(guardado(yo))).toBe(true);
    expect(tienePerfilAdentro(separarPerfil(guardado(yo)).resto)).toBe(false);
    expect(unirPerfil(guardado(yo), null)).toBe(guardado(yo));
  });
});

describe('almacenamiento del estado', () => {
  it('el DNI, el teléfono, el mail y la patente no quedan en AsyncStorage', async () => {
    await almacenamientoDelEstado.setItem('prueba', guardado(yo));
    const enAsyncStorage = (await AsyncStorage.getItem('prueba')) ?? '';
    for (const dato of [yo.dni, yo.telefono, yo.email, yo.moto.patente]) {
      expect(enAsyncStorage).not.toContain(dato);
    }
    expect(SecureStore.setItemAsync).toHaveBeenLastCalledWith(
      'motoya.perfil',
      JSON.stringify(yo),
      expect.anything(),
    );
    expect(JSON.parse((await almacenamientoDelEstado.getItem('prueba')) as string)).toEqual(
      JSON.parse(guardado(yo)),
    );
  });

  it('al cerrar sesión borra el perfil del almacenamiento seguro', async () => {
    await almacenamientoDelEstado.setItem('prueba', guardado(yo));
    await almacenamientoDelEstado.setItem('prueba', guardado(null));
    expect(await SecureStore.getItemAsync('motoya.perfil')).toBeNull();
  });

  it('pasa al formato nuevo lo guardado por una versión anterior', async () => {
    await AsyncStorage.setItem('prueba', guardado(yo));
    expect(await almacenamientoDelEstado.getItem('prueba')).toBe(guardado(yo));
    expect(await AsyncStorage.getItem('prueba')).not.toContain(yo.dni);
    expect(await SecureStore.getItemAsync('motoya.perfil')).toBe(JSON.stringify(yo));
  });

  it('borrar el estado borra también el perfil', async () => {
    await almacenamientoDelEstado.setItem('prueba', guardado(yo));
    await almacenamientoDelEstado.removeItem('prueba');
    expect(await AsyncStorage.getItem('prueba')).toBeNull();
    expect(await SecureStore.getItemAsync('motoya.perfil')).toBeNull();
  });

  it('el store de la app guarda el perfil propio fuera de AsyncStorage', async () => {
    useAppStore.getState().registrar({
      nombreCompleto: yo.nombreCompleto,
      dni: yo.dni,
      telefono: yo.telefono,
      email: yo.email,
      moto: yo.moto,
      terminos: yo.terminos,
    });
    await esperarEscrituras();
    const enAsyncStorage = (await AsyncStorage.getItem('motoya')) ?? '';
    expect(enAsyncStorage).toContain('"perfilId"');
    expect(enAsyncStorage).not.toContain(yo.dni);
    expect(await SecureStore.getItemAsync('motoya.perfil')).toContain(yo.dni);
    useAppStore.getState().cerrarSesion();
  });
});

describe('texto y bytes UTF-8', () => {
  it('ida y vuelta con acentos, eñes y emojis', () => {
    const texto = '{"nombre":"Ana López Muñoz 🏍️","ok":true}';
    expect(bytesATexto(textoABytes(texto))).toBe(texto);
  });

  it('codifica igual que el estándar', () => {
    const texto = 'Ñandú 🏍️ — 100 $';
    expect(Array.from(textoABytes(texto))).toEqual(Array.from(new TextEncoder().encode(texto)));
  });
});

describe('almacenamiento de la sesión de Supabase', () => {
  const CLAVE = 'sb-proyecto-auth-token';
  const sesion = JSON.stringify({
    // Valores inventados y sin forma de token real, para que no parezcan secretos.
    access_token: 'token-de-acceso-de-prueba',
    refresh_token: 'token-de-renovacion-de-prueba',
    user: { id: 'u1', user_metadata: { full_name: 'Ana López' } },
  });

  it('la guarda cifrada: los tokens no quedan legibles en AsyncStorage', async () => {
    await almacenamientoDeSesion.setItem(CLAVE, sesion);
    const enAsyncStorage = (await AsyncStorage.getItem(CLAVE)) ?? '';
    expect(enAsyncStorage.startsWith('cifrado-v1:')).toBe(true);
    expect(enAsyncStorage).not.toContain('token-de-acceso');
    expect(enAsyncStorage).not.toContain('token-de-renovacion');
    expect(await SecureStore.getItemAsync('motoya.clave-sesion')).toMatch(/^[0-9a-f]{64}$/);
    expect(await almacenamientoDeSesion.getItem(CLAVE)).toBe(sesion);
  });

  it('cifra lo guardado sin cifrar por una versión anterior', async () => {
    await AsyncStorage.setItem(CLAVE, sesion);
    expect(await almacenamientoDeSesion.getItem(CLAVE)).toBe(sesion);
    expect(await AsyncStorage.getItem(CLAVE)).not.toContain('token-de-acceso');
    expect(await almacenamientoDeSesion.getItem(CLAVE)).toBe(sesion);
  });

  it('una sesión dañada se borra y hay que volver a ingresar', async () => {
    await AsyncStorage.setItem(CLAVE, 'cifrado-v1:AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA');
    expect(await almacenamientoDeSesion.getItem(CLAVE)).toBeNull();
    expect(await AsyncStorage.getItem(CLAVE)).toBeNull();
  });

  it('cerrar sesión la borra', async () => {
    await almacenamientoDeSesion.setItem(CLAVE, sesion);
    await almacenamientoDeSesion.removeItem(CLAVE);
    expect(await almacenamientoDeSesion.getItem(CLAVE)).toBeNull();
  });
});
