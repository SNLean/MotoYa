import { randomUUID } from 'expo-crypto';
import { File } from 'expo-file-system';

import { guardarMensaje } from '@/lib/datos/chats';
import { ErrorDatos } from '@/lib/datos/error';
import { supabase } from '@/lib/supabase';
import type { AdjuntoChat, Mensaje } from '@/types/models';

const MAX_BYTES = 20 * 1024 * 1024;
const formatos = new Map<string, [AdjuntoChat['tipo'], string]>([
  ['image/jpeg', ['foto', 'jpg']],
  ['image/png', ['foto', 'png']],
  ['image/webp', ['foto', 'webp']],
  ['video/mp4', ['video', 'mp4']],
  ['video/quicktime', ['video', 'mov']],
  ['video/webm', ['video', 'webm']],
  ['audio/mp4', ['audio', 'm4a']],
  ['audio/webm', ['audio', 'webm']],
  ['audio/mpeg', ['audio', 'mp3']],
]);

function bucket() {
  if (!supabase) throw new ErrorDatos('Falta configurar Supabase.');
  return supabase.storage.from('adjuntos-chat');
}

function validarTamano(bytes: number) {
  if (!bytes || bytes > MAX_BYTES)
    throw new ErrorDatos('El archivo debe pesar entre 1 byte y 20 MB.');
}

export async function enviarAdjuntoChat(
  chatId: string,
  autorId: string,
  uri: string,
  mime: string,
): Promise<Mensaje> {
  const contentType = mime
    .split(';')[0]
    .trim()
    .toLowerCase()
    .replace(/^audio\/(?:x-)?m4a$/, 'audio/mp4')
    .replace(/^image\/jpg$/, 'image/jpeg');
  const formato = formatos.get(contentType);
  if (!formato) throw new ErrorDatos('Ese formato de archivo no está admitido.');
  const [tipo, extension] = formato;
  const ruta = `${autorId}/${chatId}/${randomUUID()}.${extension}`;
  const archivos = bucket();
  const archivo = process.env.EXPO_OS === 'web' ? await (await fetch(uri)).blob() : new File(uri);
  validarTamano(archivo.size);
  const bytes = await archivo.arrayBuffer();
  validarTamano(bytes.byteLength);
  const { error } = await archivos.upload(ruta, bytes, { contentType, cacheControl: '0' });
  if (error) throw new ErrorDatos('No pudimos subir el archivo.');
  try {
    const texto = { foto: 'Foto', video: 'Video', audio: 'Audio' }[tipo];
    return await guardarMensaje(chatId, autorId, texto, undefined, { tipo, ruta });
  } catch (e) {
    // Si se perdió la respuesta pero se guardó el mensaje, RLS impide borrarlo.
    await archivos.remove([ruta]).catch(() => undefined);
    throw e;
  }
}

export async function urlAdjuntoChat(adjunto: AdjuntoChat): Promise<string> {
  const { data, error } = await bucket().createSignedUrl(adjunto.ruta, 60);
  if (error || !data) throw new ErrorDatos('No pudimos abrir el archivo.');
  return data.signedUrl;
}
