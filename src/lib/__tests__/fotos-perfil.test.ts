import { expect, it, jest } from '@jest/globals';

import { guardarFotoPerfil, leerFotos } from '@/lib/datos/fotos-perfil';

const mockFilas = jest.fn(async () => ({
  data: [
    { persona_id: 'a', version: 'uno' },
    { persona_id: 'b', version: 'dos' },
  ],
  error: null,
}));
const mockFirmas = jest.fn(async () => ({
  data: [
    { path: 'b/dos-mini.jpg', signedUrl: 'mini-b' },
    { path: 'a/uno.jpg', signedUrl: 'grande-a' },
    { path: 'a/uno-mini.jpg', signedUrl: null },
  ],
}));
const mockSubir = jest.fn<() => Promise<{ error: Error | null }>>();
const mockBorrar = jest
  .fn<(rutas: string[]) => Promise<{ error: null }>>()
  .mockResolvedValue({ error: null });
const mockCambiar = jest.fn();

jest.mock('@/lib/supabase', () => ({
  supabase: {
    from: () => ({ select: () => ({ in: mockFilas }), update: mockCambiar }),
    storage: {
      from: () => ({ createSignedUrls: mockFirmas, upload: mockSubir, remove: mockBorrar }),
    },
  },
}));
jest.mock('expo-file-system', () => ({
  File: class {
    async arrayBuffer() {
      return new ArrayBuffer(8);
    }
  },
}));
jest.mock('expo-image-manipulator', () => ({}));
jest.mock('expo-image-picker', () => ({}));

it('resuelve un lote por ruta aunque falten firmas, cambie el orden o RLS oculte una persona', async () => {
  const fotos = await leerFotos(['a', 'b', 'c']);
  expect(mockFilas).toHaveBeenCalledTimes(1);
  expect(mockFirmas).toHaveBeenCalledTimes(1);
  expect(fotos.get('a')?.uri).toBe('grande-a');
  expect(fotos.get('a')?.mini).toBeUndefined();
  expect(fotos.get('b')?.mini).toBe('mini-b');
  expect(fotos.has('c')).toBe(false);
});

it('si falla la miniatura conserva la versión publicada y limpia sólo la carga nueva', async () => {
  mockSubir
    .mockResolvedValueOnce({ error: null })
    .mockResolvedValueOnce({ error: new Error('red') });
  await expect(
    guardarFotoPerfil('a', 'uno', { version: 'dos', uri: 'foto', mini: 'mini' }),
  ).rejects.toThrow('red');
  expect(mockCambiar).not.toHaveBeenCalled();
  expect(mockBorrar).toHaveBeenCalledWith(['a/dos.jpg', 'a/dos-mini.jpg']);
});
