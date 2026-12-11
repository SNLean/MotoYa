import { randomUUID } from 'expo-crypto';
import { File } from 'expo-file-system';
import * as Picker from 'expo-image-picker';
import { Platform } from 'react-native';
import { prepararFoto } from '@/lib/fotos-del-telefono';
import { supabase } from '@/lib/supabase';

export const DIA = 86400000;
const MAX_BYTES = 25 * 1024 * 1024;
export type Medio = { uri: string; tipo: 'foto' | 'video'; mime: string };
export type Historia = { ruta: string; autor: string; creada: number; tipo: Medio['tipo'] };
const demo = new Map<string, { historia: Historia; uri: string }>();

export async function elegirHistoria(camara: boolean): Promise<Medio | null> {
  if (camara && Platform.OS !== 'web' && !(await Picker.requestCameraPermissionsAsync()).granted)
    throw new Error('Permití usar la cámara o elegí desde la galería.');
  const opciones: Picker.ImagePickerOptions = {
    mediaTypes: ['images', 'videos'],
    videoMaxDuration: 30,
    exif: false,
  };
  const r = camara
    ? await Picker.launchCameraAsync(opciones)
    : await Picker.launchImageLibraryAsync(opciones);
  if (r.canceled) return null;
  const a = r.assets[0];
  if (a.type === 'image' || a.mimeType?.startsWith('image/'))
    return { uri: await prepararFoto(a), tipo: 'foto', mime: 'image/jpeg' };
  if ((a.duration ?? 0) > 30000) throw new Error('Elegí un video de hasta 30 segundos.');
  if ((a.fileSize ?? 0) > MAX_BYTES) throw new Error('El video supera los 25 MB.');
  const mime =
    a.mimeType ?? (a.uri.toLowerCase().endsWith('.mov') ? 'video/quicktime' : 'video/mp4');
  if (!['video/mp4', 'video/quicktime', 'video/webm'].includes(mime))
    throw new Error('Elegí un video MP4, MOV o WebM.');
  return { uri: a.uri, tipo: 'video', mime };
}

export async function publicarHistoria(autor: string, medio: Medio) {
  const ext =
    medio.tipo === 'foto'
      ? 'jpg'
      : medio.mime === 'video/quicktime'
        ? 'mov'
        : medio.mime === 'video/webm'
          ? 'webm'
          : 'mp4';
  const ruta = `${autor}/${randomUUID()}.${ext}`;
  if (!supabase) {
    demo.set(ruta, {
      historia: { ruta, autor, creada: Date.now(), tipo: medio.tipo },
      uri: medio.uri,
    });
    return;
  }
  const archivo =
    Platform.OS === 'web' ? await (await fetch(medio.uri)).blob() : new File(medio.uri);
  if (!archivo.size || archivo.size > MAX_BYTES)
    throw new Error('El archivo debe pesar hasta 25 MB.');
  const { error } = await supabase.storage
    .from('historias')
    .upload(ruta, await archivo.arrayBuffer(), { contentType: medio.mime, cacheControl: '0' });
  if (error) throw new Error('No pudimos publicar la historia. Intentá de nuevo.');
}

export async function cargarHistorias(): Promise<Historia[] | null> {
  if (!supabase) {
    for (const [id, h] of demo) if (h.historia.creada + DIA <= Date.now()) demo.delete(id);
    return Array.from(demo.values(), (h) => h.historia);
  }
  const { data, error } = await supabase.rpc('historias_activas');
  if (error?.code === 'PGRST202') return null;
  if (error) throw new Error('No pudimos cargar las historias.');
  return (data as { ruta: string; creada: string }[]).map(({ ruta, creada }) => ({
    ruta,
    creada: Date.parse(creada),
    autor: ruta.split('/')[0],
    tipo: ruta.endsWith('.jpg') ? 'foto' : 'video',
  }));
}

export async function abrirHistoria(h: Historia) {
  const vigencia = Math.min(60, Math.floor((h.creada + DIA - Date.now()) / 1000));
  if (vigencia <= 0) throw new Error('Esta historia venció.');
  if (!supabase) {
    const uri = demo.get(h.ruta)?.uri;
    if (!uri) throw new Error('Historia no disponible.');
    return uri;
  }
  const { data, error } = await supabase.storage
    .from('historias')
    .createSignedUrl(h.ruta, vigencia);
  if (error) throw new Error('Historia no disponible.');
  return data.signedUrl;
}

export async function borrarHistoria(h: Historia) {
  if (!supabase) {
    demo.delete(h.ruta);
    return;
  }
  const { error } = await supabase.storage.from('historias').remove([h.ruta]);
  if (error) throw new Error('No pudimos eliminar tu historia.');
}
