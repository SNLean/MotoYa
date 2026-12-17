import { randomUUID } from 'expo-crypto';
import { File } from 'expo-file-system';
import { fetch as enviarArchivo } from 'expo/fetch';
import * as Picker from 'expo-image-picker';
import { Platform } from 'react-native';
import { prepararFoto } from '@/lib/fotos-del-telefono';
import { supabase } from '@/lib/supabase';
import { ErrorDatos } from '@/lib/datos/error';
import { useAppStore } from '@/store/app-store';

export const DIA = 86400000;
const MAX_BYTES = 150 * 1024 * 1024;
const origen = process.env.EXPO_PUBLIC_HISTORIAS_URL?.trim();
const servidor =
  origen && /^https:\/\/[a-z0-9.-]+(:\d+)?\/?$/i.test(origen) ? origen.replace(/\/$/, '') : null;
export const historiasHabilitadas = !supabase || !!servidor;
export type Medio = { uri: string; tipo: 'foto' | 'video'; mime: string };
export type Historia = {
  ruta: string;
  autor: string;
  creada: number;
  tipo: Medio['tipo'];
  vista?: boolean;
  corazon?: boolean;
};
const demo = new Map<string, { historia: Historia; uri: string }>();
const exclusionesDemo = new Map<string, string[]>();

function cuenta() {
  const id = useAppStore.getState().yo?.id;
  if (!id) throw new ErrorDatos('Volvé a iniciar sesión.');
  return id;
}

async function autorizacion() {
  if (!supabase || !historiasHabilitadas) throw new ErrorDatos('Historias no está disponible.');
  const { data, error } = await supabase.auth.getSession();
  if (error || !data.session || data.session.user.id !== cuenta())
    throw new ErrorDatos('Volvé a iniciar sesión.');
  return { Authorization: `Bearer ${data.session.access_token}` };
}

function urlHistoria(ruta: string) {
  if (!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(ruta))
    throw new ErrorDatos('Historia no disponible.');
  return `${servidor}/historias/${ruta}`;
}

export async function elegirHistoria(camara: boolean): Promise<Medio | null> {
  if (camara && Platform.OS !== 'web' && !(await Picker.requestCameraPermissionsAsync()).granted)
    throw new ErrorDatos('Permití usar la cámara o elegí desde la galería.');
  const opciones: Picker.ImagePickerOptions = {
    mediaTypes: ['images', 'videos'],
    videoMaxDuration: 60,
    exif: false,
  };
  const r = camara
    ? await Picker.launchCameraAsync(opciones)
    : await Picker.launchImageLibraryAsync(opciones);
  if (r.canceled) return null;
  const a = r.assets[0];
  if (a.type === 'image' || a.mimeType?.startsWith('image/'))
    return { uri: await prepararFoto(a), tipo: 'foto', mime: 'image/jpeg' };
  if ((a.duration ?? 0) > 60000) throw new ErrorDatos('Elegí un video de hasta 60 segundos.');
  if ((a.fileSize ?? 0) > MAX_BYTES) throw new ErrorDatos('El video supera los 150 MiB.');
  const mime =
    a.mimeType ?? (a.uri.toLowerCase().endsWith('.mov') ? 'video/quicktime' : 'video/mp4');
  if (!['video/mp4', 'video/quicktime', 'video/webm'].includes(mime))
    throw new ErrorDatos('Elegí un video MP4, MOV o WebM.');
  return { uri: a.uri, tipo: 'video', mime };
}

export async function publicarHistoria(autor: string, medio: Medio) {
  if (autor !== cuenta()) throw new ErrorDatos('La cuenta cambió.');
  if (!supabase) {
    const ruta = randomUUID();
    demo.set(ruta, {
      historia: { ruta, autor, creada: Date.now(), tipo: medio.tipo },
      uri: medio.uri,
    });
    return;
  }
  const archivo =
    Platform.OS === 'web' ? await (await fetch(medio.uri)).blob() : new File(medio.uri);
  if (!archivo.size || archivo.size > MAX_BYTES)
    throw new ErrorDatos('El archivo debe pesar hasta 150 MiB.');
  const headers = await autorizacion();
  if (autor !== cuenta()) throw new ErrorDatos('La cuenta cambió.');
  const respuesta = await enviarArchivo(`${servidor}/historias`, {
    method: 'POST',
    headers: { ...headers, 'Content-Type': medio.mime },
    body: archivo,
  });
  if (respuesta.status === 413) throw new ErrorDatos('El archivo supera el límite de subida.');
  if (respuesta.status === 422)
    throw new ErrorDatos('Revisá el formato del archivo y que el video no supere los 60 segundos.');
  if (!respuesta.ok) throw new ErrorDatos('No pudimos publicar la historia. Intentá de nuevo.');
}

export async function cargarHistorias(archivo = false): Promise<Historia[] | null> {
  if (!historiasHabilitadas) return null;
  if (!supabase) {
    const yo = cuenta();
    return Array.from(demo.values(), (h) => h.historia).filter((h) => {
      const vencida = h.creada + DIA <= Date.now();
      return h.autor === yo && vencida === archivo;
    });
  }
  const historias: Historia[] = [];
  for (let desde = 0; ; desde += 200) {
    const { data, error } = await supabase
      .rpc('historias_listar', { archivo })
      .order('creada', { ascending: !archivo })
      .order('id')
      .range(desde, desde + 199);
    if (error) throw new ErrorDatos('No pudimos cargar las historias.');
    const filas = data as (Omit<Historia, 'ruta' | 'creada'> & { id: string; creada: string })[];
    for (const { id, creada, ...fila } of filas)
      historias.push({ ...fila, ruta: id, creada: Date.parse(creada) });
    if (filas.length < 200) return historias;
  }
}

export async function fuenteHistoria(
  h: Pick<Historia, 'ruta'>,
  miniatura = false,
): Promise<{ uri: string; headers?: Record<string, string> }> {
  if (!supabase) {
    const local = demo.get(h.ruta);
    if (!local || local.historia.autor !== cuenta())
      throw new ErrorDatos('Historia no disponible.');
    return { uri: local.uri };
  }
  const uri = urlHistoria(h.ruta) + (miniatura ? '/miniatura' : '');
  const headers = await autorizacion();
  if (Platform.OS !== 'web') {
    // En el chat una URI estable puede seguir montada tras cambiar los permisos.
    if (miniatura) {
      const { data, error } = await supabase.rpc('historias_permitida', { historia: h.ruta });
      if (error || data !== true) throw new ErrorDatos('Historia no disponible.');
    }
    return { uri, headers };
  }
  // Los elementos HTML de imagen/video no envían encabezados personalizados.
  const respuesta = await fetch(uri, { headers, cache: 'no-store' });
  if (!respuesta.ok) throw new ErrorDatos('Historia no disponible.');
  const blob = await respuesta.blob();
  return new Promise((resolve, reject) => {
    const lector = new FileReader();
    lector.onload = () => resolve({ uri: String(lector.result) });
    lector.onerror = () => reject(new ErrorDatos('No se pudo leer la historia.'));
    lector.readAsDataURL(blob);
  });
}

export async function borrarHistoria(h: Historia) {
  if (h.autor !== cuenta()) throw new ErrorDatos('Solo podés eliminar tus propias historias.');
  if (!supabase) {
    demo.delete(h.ruta);
    return;
  }
  const respuesta = await fetch(urlHistoria(h.ruta), {
    method: 'DELETE',
    headers: await autorizacion(),
  });
  if (!respuesta.ok) throw new ErrorDatos('No pudimos eliminar tu historia.');
}

export async function cargarOcultos(): Promise<string[]> {
  if (!supabase) return exclusionesDemo.get(cuenta()) ?? [];
  const { data, error } = await supabase.rpc('historias_ocultos');
  if (error) throw new ErrorDatos('No pudimos consultar la privacidad de tus historias.');
  return data ?? [];
}

export async function guardarOcultos(ids: string[]) {
  const personas = [...new Set(ids)];
  if (!supabase) {
    exclusionesDemo.set(cuenta(), personas);
    return;
  }
  const { error } = await supabase.rpc('historias_ocultar', { personas });
  if (error) throw new ErrorDatos('No se guardaron los cambios. Volvé a intentarlo.');
}

export async function verHistoria(h: Historia) {
  if (!supabase) {
    const local = demo.get(h.ruta);
    if (local && local.historia.autor === cuenta())
      local.historia = { ...local.historia, vista: true };
    return;
  }
  if (h.autor === cuenta() || h.vista) return;
  const { error } = await supabase.rpc('historias_ver', { historia: h.ruta });
  if (error) throw new ErrorDatos('No pudimos registrar la visualización.');
}

export async function reaccionarHistoria(h: Historia, activo: boolean) {
  if (!supabase) return;
  const { error } = await supabase.rpc('historias_reaccionar', { historia: h.ruta, activo });
  if (error) throw new ErrorDatos('No pudimos actualizar tu reacción.');
}

export async function actividadHistoria(
  h: Historia,
): Promise<{ persona: string; corazon: boolean }[]> {
  if (h.autor !== cuenta()) throw new ErrorDatos('La actividad es privada.');
  if (!supabase) return [];
  const { data, error } = await supabase.rpc('historias_actividad', { historia: h.ruta });
  if (error) throw new ErrorDatos('No pudimos consultar la actividad.');
  return data ?? [];
}
