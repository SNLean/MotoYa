import AsyncStorage from '@react-native-async-storage/async-storage';
import { randomUUID } from 'expo-crypto';
import { File } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

import { supabase } from '@/lib/supabase';

const bucket = 'fotos-perfil';
const clave = (id: string) => `foto-perfil:${id}`;
const rutas = (id: string, version: string) => [
  `${id}/${version}.jpg`,
  `${id}/${version}-mini.jpg`,
];
export type FotoPerfil = { version: string; uri?: string; mini?: string };

export async function leerFotos(ids: string[]) {
  const fotos = new Map<string, FotoPerfil>();
  if (!supabase) {
    for (const id of ids) {
      const local = await AsyncStorage.getItem(clave(id));
      if (local) fotos.set(id, JSON.parse(local));
    }
    return fotos;
  }
  // Una consulta acotada a los avatares montados, nunca al directorio de personas.
  const { data, error } = await supabase
    .from('fotos_perfil')
    .select('persona_id,version')
    .in('persona_id', ids);
  if (error) throw error;
  if (!data.length) return fotos;
  const archivos = data.flatMap((f) => rutas(f.persona_id, f.version));
  const firmas = await supabase.storage.from(bucket).createSignedUrls(archivos, 120);
  const urls = new Map<string, string>();
  for (const { path, signedUrl } of firmas.data ?? []) {
    if (path && signedUrl) urls.set(path, signedUrl);
  }
  for (const { persona_id, version } of data) {
    const [foto, mini] = rutas(persona_id, version);
    fotos.set(persona_id, { version, uri: urls.get(foto), mini: urls.get(mini) });
  }
  return fotos;
}

async function preparar({ uri, width, height }: ImagePicker.ImagePickerAsset, maximo: number) {
  const lado = Math.min(width, height);
  const contexto = ImageManipulator.manipulate(uri);
  try {
    contexto.crop({
      originX: Math.floor((width - lado) / 2),
      originY: Math.floor((height - lado) / 2),
      width: lado,
      height: lado,
    });
    if (lado > maximo) contexto.resize({ width: maximo });
    const imagen = await contexto.renderAsync();
    try {
      const base64 = !supabase || Platform.OS === 'web';
      const jpeg = await imagen.saveAsync({ format: SaveFormat.JPEG, compress: 0.8, base64 });
      return base64 ? `data:image/jpeg;base64,${jpeg.base64}` : jpeg.uri;
    } finally {
      imagen.release();
    }
  } finally {
    contexto.release();
  }
}

export async function elegirFotoPerfil() {
  const resultado = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 1,
  });
  if (resultado.canceled) return;
  const foto = resultado.assets[0];
  return { version: randomUUID(), uri: await preparar(foto, 768), mini: await preparar(foto, 144) };
}

export async function borrarFotoLocal(id: string) {
  await AsyncStorage.removeItem(clave(id));
}

export async function guardarFotoPerfil(
  id: string,
  anterior: string | undefined,
  foto: Required<FotoPerfil> | null,
) {
  if (!supabase) {
    if (foto) await AsyncStorage.setItem(clave(id), JSON.stringify(foto));
    else await borrarFotoLocal(id);
    return;
  }
  const storage = supabase.storage.from(bucket);
  const tabla = supabase.from('fotos_perfil');
  if (foto) {
    const nuevas = rutas(id, foto.version);
    try {
      for (const [i, uri] of [foto.uri, foto.mini].entries()) {
        const bytes =
          Platform.OS === 'web'
            ? await (await fetch(uri)).arrayBuffer()
            : await new File(uri).arrayBuffer();
        const { error } = await storage.upload(nuevas[i], bytes, {
          contentType: 'image/jpeg',
          cacheControl: '0',
        });
        if (error) throw error;
      }
      // Comparar la versión vista: otra sesión pudo haber cambiado la foto.
      const cambio = anterior
        ? tabla.update({ version: foto.version }).eq('persona_id', id).eq('version', anterior)
        : tabla.insert({ persona_id: id, version: foto.version });
      const { error } = await cambio.select('version').single();
      if (error) throw error;
    } catch (error) {
      // La RLS impide borrar una versión publicada aun si se perdió la respuesta.
      await storage.remove(nuevas).catch(() => {});
      throw error;
    }
  } else if (anterior) {
    const { error } = await tabla
      .delete()
      .eq('persona_id', id)
      .eq('version', anterior)
      .select('version')
      .single();
    if (error) throw error;
  }
  if (anterior) {
    const { error } = await storage.remove(rutas(id, anterior));
    if (error) throw error;
  }
}
