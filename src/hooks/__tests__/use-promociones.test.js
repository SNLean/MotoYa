import { afterEach, beforeEach, expect, it, jest } from '@jest/globals';
import { JSDOM } from 'jsdom';
import { act, createElement, useEffect } from 'react';
import { createRoot } from 'react-dom/client';

import { supabase } from '@/lib/supabase';
import { armarMuro } from '@/lib/promociones';
import { useAppStore } from '@/store/app-store';
import { usePromociones } from '../use-promociones';

jest.mock('expo-router', () => ({
  useFocusEffect: (effect) => require('react').useEffect(effect, [effect]),
}));
jest.mock('react-native', () => ({
  AppState: { currentState: 'active', addEventListener: () => ({ remove() {} }) },
}));
jest.mock('@/lib/datos/publicaciones', () => ({ cargarFaltantes: jest.fn() }));
jest.mock('@/lib/supabase', () => ({ supabase: { rpc: jest.fn() } }));
jest.mock('@/store/app-store', () => {
  const estado = { yo: { id: 'lector' }, promociones: [] };
  const store = (selector) => selector(estado);
  store.getState = () => estado;
  return { useAppStore: store };
});

let root, hook;
function Inicio({ filtrado }) {
  const valor = usePromociones(filtrado);
  useEffect(() => {
    hook = valor;
  });
  return null;
}
const octava = { posicion: 8, publicacion: { id: 'normal' } };
const anuncio = { id: 'banco', marca: 'Taller', texto: 'Oferta' };
const respuesta = { data: { id: anuncio.id, marca: anuncio.marca, anuncio } };
const ver = (item) => act(async () => hook.alVer({ viewableItems: [{ item }] }));

beforeEach(() => {
  useAppStore.getState().yo = { id: 'lector' };
  supabase.rpc.mockReset().mockResolvedValue(respuesta);
  root = createRoot(new JSDOM().window.document.createElement('div'));
  act(() => root.render(createElement(Inicio, { filtrado: false })));
});
afterEach(() => act(() => root.unmount()));

it('en desarrollo muestra primero el aviso propio vigente sin contabilizar la vista', async () => {
  const anterior = process.env.EXPO_PUBLIC_SUPABASE_URL;
  try {
    process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://dymrcirmlvkwwowwixls.supabase.co';
    const propio = { ...anuncio, solicitante: 'lector', estado: 'activo' };
    supabase.rpc.mockResolvedValue({
      data: [
        { ...propio, id: 'otro', solicitante: 'otra' },
        { ...propio, id: 'pausa', estado: 'pausado' },
        { ...propio, id: 'futuro', inicio: '2099-01-01' },
        propio,
      ],
    });
    act(() => root.render(createElement(Inicio, { filtrado: true })));
    await act(async () => root.render(createElement(Inicio, { filtrado: false })));
    const filas = armarMuro([octava.publicacion], [], hook.asignadas, 200);
    expect(filas[0].anuncio).toMatchObject({ id: 'banco', vistaPrevia: true });
    expect(filas[1].posicion).toBe(1);
    await ver(filas[0]);
    await act(async () => hook.ocultar(0));
    expect(hook.asignadas.size).toBe(0);
    expect(supabase.rpc.mock.calls).toEqual([['banco_anuncios']]);
  } finally {
    if (anterior === undefined) delete process.env.EXPO_PUBLIC_SUPABASE_URL;
    else process.env.EXPO_PUBLIC_SUPABASE_URL = anterior;
  }
});

it('sirve el banco sin promociones originales y solo mide una vista efectiva', async () => {
  await ver(octava);
  await ver(octava);
  expect(supabase.rpc).toHaveBeenCalledTimes(1);
  const fila = { posicion: 8, anuncio: hook.asignadas.get(8), marca: anuncio.marca };
  expect(fila.anuncio).toMatchObject(anuncio);
  await ver(fila);
  await ver(fila);
  expect(supabase.rpc).toHaveBeenCalledTimes(2);
  expect(supabase.rpc).toHaveBeenLastCalledWith('registrar_promocion', {
    publicacion: 'banco',
    clic: false,
  });
});

it('ocultar retira la pieza de la ronda sin reservar un reemplazo', async () => {
  await ver(octava);
  await act(async () => hook.ocultar(8));
  await ver(octava);
  expect(hook.asignadas.size).toBe(0);
  expect(supabase.rpc).toHaveBeenLastCalledWith('ocultar_promocion', { publicacion: 'banco' });
  expect(supabase.rpc).toHaveBeenCalledTimes(2);
});

it('no reserva espacios en un hashtag ni antes de la octava publicación', async () => {
  await ver({ ...octava, posicion: 7 });
  act(() => root.render(createElement(Inicio, { filtrado: true })));
  await ver(octava);
  expect(supabase.rpc).not.toHaveBeenCalled();
});

it('descarta una respuesta que llega después de cerrar sesión', async () => {
  supabase.rpc.mockImplementationOnce(async () => {
    useAppStore.getState().yo = null;
    return respuesta;
  });
  await ver(octava);
  expect(hook.asignadas.size).toBe(0);
});
