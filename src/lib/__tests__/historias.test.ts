import { afterEach, expect, it, jest } from '@jest/globals';
import * as Picker from 'expo-image-picker';
import {
  actividadHistoria,
  borrarHistoria,
  cargarHistorias,
  cargarOcultos,
  DIA,
  elegirHistoria,
  fuenteHistoria,
  guardarOcultos,
  publicarHistoria,
} from '@/lib/historias';

let mockCuenta = 'ana';
jest.mock('@/store/app-store', () => ({
  useAppStore: { getState: () => ({ yo: { id: mockCuenta } }) },
}));
jest.mock('@/lib/supabase', () => ({ supabase: null }));
jest.mock('expo/fetch', () => ({}));
jest.mock('expo-crypto', () => ({ randomUUID: () => 'demo-id' }));
jest.mock('expo-image-picker', () => ({ launchImageLibraryAsync: jest.fn() }));
jest.mock('@/lib/fotos-del-telefono', () => ({}));

afterEach(() => {
  jest.restoreAllMocks();
  mockCuenta = 'ana';
});

it('acepta 60 segundos exactos y rechaza un video más largo sin recortarlo', async () => {
  const video = (duration: number): Picker.ImagePickerResult => ({
    canceled: false,
    assets: [{ uri: 'clip.mp4', type: 'video', width: 720, height: 1280, duration }],
  });
  jest
    .mocked(Picker.launchImageLibraryAsync)
    .mockResolvedValueOnce(video(60000))
    .mockResolvedValueOnce(video(60001));
  await expect(elegirHistoria(false)).resolves.toMatchObject({ tipo: 'video' });
  await expect(elegirHistoria(false)).rejects.toThrow('60 segundos');
});

it('a las 24 horas la historia pasa al archivo del autor, hasta que la elimina', async () => {
  const reloj = jest.spyOn(Date, 'now').mockReturnValue(100);
  await publicarHistoria('ana', { uri: 'foto.jpg', tipo: 'foto', mime: 'image/jpeg' });
  reloj.mockReturnValue(100 + DIA - 1);
  const [historia] = (await cargarHistorias())!;
  expect(historia.autor).toBe('ana');
  expect(await cargarHistorias(true)).toEqual([]);
  reloj.mockReturnValue(100 + DIA);
  expect(await cargarHistorias()).toEqual([]);
  expect(await cargarHistorias(true)).toEqual([historia]);
  mockCuenta = 'beto';
  expect(await cargarHistorias(true)).toEqual([]);
  await expect(fuenteHistoria(historia, true)).rejects.toThrow();
  await expect(actividadHistoria(historia)).rejects.toThrow();
  await expect(borrarHistoria(historia)).rejects.toThrow();
  mockCuenta = 'ana';
  await borrarHistoria(historia);
  expect(await cargarHistorias(true)).toEqual([]);
});

it('la selección de amigos excluidos es privada, reversible y sin duplicados', async () => {
  await guardarOcultos(['beto', 'beto']);
  mockCuenta = 'beto';
  expect(await cargarOcultos()).toEqual([]);
  mockCuenta = 'ana';
  expect(await cargarOcultos()).toEqual(['beto']);
  await guardarOcultos([]);
  expect(await cargarOcultos()).toEqual([]);
});
