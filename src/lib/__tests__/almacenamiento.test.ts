import { describe, expect, it } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

import {
  almacenamientoDelEstado,
  separarPerfil,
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
    });
    await esperarEscrituras();
    const enAsyncStorage = (await AsyncStorage.getItem('motoya')) ?? '';
    expect(enAsyncStorage).toContain('"perfilId"');
    expect(enAsyncStorage).not.toContain(yo.dni);
    expect(await SecureStore.getItemAsync('motoya.perfil')).toContain(yo.dni);
    useAppStore.getState().cerrarSesion();
  });
});
