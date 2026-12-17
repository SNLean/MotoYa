import { beforeEach, expect, it, jest } from '@jest/globals';

import { enviarAdjuntoChat, urlAdjuntoChat } from '@/lib/datos/adjuntos-chat';

const mockSubir = jest.fn(async (..._args: unknown[]) => ({ error: null }));
const mockBorrar = jest.fn(async (..._args: unknown[]) => ({ error: null }));
const mockFirmar = jest.fn(async (..._args: unknown[]) => ({
  data: { signedUrl: 'privada' },
  error: null,
}));
const mockInsertar = jest.fn((fila: object) => ({
  select: () => ({ single: async () => ({ data: { id: 'm', ...fila }, error: null }) }),
}));
let mockTamano = 10;
jest.mock('expo-crypto', () => ({ randomUUID: () => 'archivo' }));
jest.mock('expo-file-system', () => ({
  File: class {
    size = mockTamano;
    async arrayBuffer() {
      return new ArrayBuffer(this.size);
    }
  },
}));
jest.mock('@/lib/supabase', () => ({
  supabase: {
    storage: {
      from: (bucket: string) => {
        if (bucket !== 'adjuntos-chat') throw new Error(bucket);
        return { upload: mockSubir, remove: mockBorrar, createSignedUrl: mockFirmar };
      },
    },
    from: () => ({ insert: mockInsertar }),
  },
}));

beforeEach(() => {
  jest.clearAllMocks();
  mockTamano = 10;
});

it.each([
  ['image/jpeg', 'foto', 'jpg'],
  ['image/png', 'foto', 'png'],
  ['image/webp', 'foto', 'webp'],
  ['video/mp4', 'video', 'mp4'],
  ['video/quicktime', 'video', 'mov'],
  ['video/webm', 'video', 'webm'],
  ['audio/x-m4a', 'audio', 'm4a'],
  ['audio/mp4', 'audio', 'm4a'],
  ['audio/webm;codecs=opus', 'audio', 'webm'],
  ['audio/mpeg', 'audio', 'mp3'],
])('envía %s sin incluir el medio en el texto', async (mime, tipo, extension) => {
  const mensaje = await enviarAdjuntoChat('chat', 'ana', 'file:///personal.mp4', mime);
  const ruta = `ana/chat/archivo.${extension}`;
  expect(mensaje.adjunto).toEqual({ tipo, ruta });
  expect(mensaje.texto.toLowerCase()).toBe(tipo);
  expect(mockSubir).toHaveBeenCalledWith(ruta, expect.any(ArrayBuffer), {
    contentType: mime.split(';')[0].replace('x-m4a', 'mp4'),
    cacheControl: '0',
  });
  expect(mockFirmar).not.toHaveBeenCalled();
});

it('limita tamaño y formato antes de subir', async () => {
  await expect(enviarAdjuntoChat('chat', 'ana', 'archivo', 'image/svg+xml')).rejects.toThrow();
  mockTamano = 20 * 1024 * 1024 + 1;
  await expect(enviarAdjuntoChat('chat', 'ana', 'archivo', 'video/mp4')).rejects.toThrow();
  expect(mockSubir).not.toHaveBeenCalled();
});

it('descarta la carga si falla la escritura y conserva el error original', async () => {
  mockInsertar.mockImplementationOnce(() => {
    throw new Error('sin red');
  });
  mockBorrar.mockRejectedValueOnce(new Error('no disponible'));
  await expect(enviarAdjuntoChat('chat', 'ana', 'archivo', 'image/png')).rejects.toThrow('sin red');
  expect(mockBorrar).toHaveBeenCalledWith(['ana/chat/archivo.png']);
});

it('firma solo al abrir, por un minuto', async () => {
  const ruta = 'ana/chat/archivo.png';
  await expect(urlAdjuntoChat({ tipo: 'foto', ruta })).resolves.toBe('privada');
  expect(mockFirmar).toHaveBeenCalledWith(ruta, 60);
});
