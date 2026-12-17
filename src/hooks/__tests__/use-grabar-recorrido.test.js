import { afterEach, beforeEach, expect, it, jest } from '@jest/globals';
import { JSDOM } from 'jsdom';
import { act, createElement, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { AppState } from 'react-native';
import * as Location from 'expo-location';

import { useGrabarRecorrido } from '../use-grabar-recorrido';

jest.mock('expo-router', () => ({
  useFocusEffect: (effect) => require('react').useEffect(effect, [effect]),
}));
jest.mock('react-native', () => ({
  AppState: { currentState: 'active', addEventListener: jest.fn() },
}));
jest.mock('expo-location', () => ({
  Accuracy: { High: 4 },
  requestForegroundPermissionsAsync: jest.fn(),
  watchPositionAsync: jest.fn(),
}));

let root, hook;
function Pantalla() {
  const resultado = useGrabarRecorrido();
  useEffect(() => {
    hook = resultado;
  });
  return null;
}

beforeEach(() => {
  jest.clearAllMocks();
  AppState.addEventListener.mockReturnValue({ remove: jest.fn() });
  Location.requestForegroundPermissionsAsync.mockResolvedValue({ granted: true });
  root = createRoot(new JSDOM().window.document.createElement('div'));
  act(() => root.render(createElement(Pantalla)));
});

afterEach(() => {
  act(() => root.unmount());
  jest.restoreAllMocks();
});

it('no abre el GPS sin permiso', async () => {
  Location.requestForegroundPermissionsAsync.mockResolvedValueOnce({ granted: false });
  await act(() => hook.iniciar());
  expect(Location.watchPositionAsync).not.toHaveBeenCalled();
  expect(hook.grabando).toBe(false);
  expect(hook.error).toBeTruthy();
});

it('filtra el GPS y cierra el tramo al pasar a segundo plano', async () => {
  const remove = jest.fn();
  Location.watchPositionAsync.mockResolvedValue({ remove });
  const reloj = jest.spyOn(Date, 'now').mockReturnValue(10000);
  await act(() => hook.iniciar());
  const recibir = Location.watchPositionAsync.mock.calls[0][1];
  const punto = (latitude, accuracy = 4) => {
    const timestamp = reloj() + 1000;
    reloj.mockReturnValue(timestamp);
    recibir({ timestamp, coords: { latitude, longitude: 0, accuracy, altitude: 150, speed: 10 } });
  };
  act(() => {
    punto(0);
    punto(0.00001);
    punto(0.0001, 100);
    punto(1);
    punto(0.0002);
    AppState.addEventListener.mock.calls[0][1]('background');
    punto(0.0003);
  });
  expect(remove).toHaveBeenCalledTimes(1);
  expect(hook.metros).toBe(22);
  expect(hook.error).toBeTruthy();
  let ruta;
  act(() => {
    ruta = hook.detener();
  });
  expect(ruta).toMatchObject({
    tipo: 'recorrida',
    distanciaMetros: 22,
    duracionSegundos: 5,
  });
  expect(ruta.puntos).toEqual([
    { latitude: 0, longitude: 0 },
    { latitude: 0.0002, longitude: 0 },
  ]);
});

it('libera una suscripción que termina de abrirse después de salir', async () => {
  let resolver;
  Location.watchPositionAsync.mockReturnValue(
    new Promise((resolve) => {
      resolver = resolve;
    }),
  );
  const remove = jest.fn();
  await act(async () => {
    const inicio = hook.iniciar();
    await Promise.resolve();
    root.unmount();
    resolver({ remove });
    await inicio;
  });
  expect(remove).toHaveBeenCalledTimes(1);
});
