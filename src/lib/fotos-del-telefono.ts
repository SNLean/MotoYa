import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

import {
  borrarFotosDelServidor,
  direccionFirmada,
  firmarFotos,
  subirFoto,
} from '@/lib/datos/market';
import {
  archivoDeFotoGuardada,
  referenciaDeFotoEnServidor,
  referenciaDeFotoGuardada,
  rutaDeFotoEnServidor,
} from '@/lib/fotos';
import { nuevoId } from '@/lib/ids';
import { supabase } from '@/lib/supabase';

/**
 * Fotos de los artículos del Market: elegirlas de la galería o sacarlas con la cámara,
 * achicarlas y guardarlas: en el teléfono (modo de prueba) o en Supabase Storage
 * (docs/market-y-fotos.md, decisiones 0025 y 0028).
 *
 * Cada foto se vuelve a codificar en JPEG: así pesa menos y pierde los metadatos EXIF,
 * que pueden traer la ubicación donde se sacó.
 */

/** Lado más largo, en píxeles. En la web van más chicas porque se guardan en `localStorage`. */
const LADO_MAXIMO = Platform.OS === 'web' ? 800 : 1600;
const CALIDAD = Platform.OS === 'web' ? 0.6 : 0.8;
const CARPETA = 'fotos-articulos';

export class ErrorFotos extends Error {
  constructor(
    message: string,
    /** `sin-permiso`: la persona negó la cámara; conviene ofrecer abrir los ajustes. */
    readonly motivo: 'sin-permiso' | 'otro' = 'otro',
  ) {
    super(message);
    this.name = 'ErrorFotos';
  }
}

/** Abre la galería para elegir hasta `cuantas` fotos, en el orden en que se tocan. */
export async function elegirDeLaGaleria(cuantas: number): Promise<string[]> {
  if (cuantas <= 0) return [];
  const resultado = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: cuantas > 1,
    selectionLimit: cuantas,
    orderedSelection: true,
    quality: 1,
    exif: false,
  });
  if (resultado.canceled) return [];
  return prepararFotos(resultado.assets.slice(0, cuantas));
}

/** Abre la cámara para sacar una foto. `null` si la persona no sacó ninguna. */
export async function sacarFoto(): Promise<string | null> {
  // En la web el navegador pide el permiso solo, y la cámara tiene que abrirse
  // enseguida después del toque: no se puede esperar a pedir permiso antes.
  if (Platform.OS !== 'web') {
    const permiso = await ImagePicker.requestCameraPermissionsAsync();
    if (!permiso.granted) {
      throw new ErrorFotos(
        'Para sacar fotos, MotoYa necesita permiso para usar la cámara.',
        'sin-permiso',
      );
    }
  }
  const resultado = await ImagePicker.launchCameraAsync({
    mediaTypes: ['images'],
    quality: 1,
    exif: false,
  });
  if (resultado.canceled) return null;
  const [foto] = await prepararFotos(resultado.assets.slice(0, 1));
  return foto ?? null;
}

async function prepararFotos(assets: ImagePicker.ImagePickerAsset[]): Promise<string[]> {
  try {
    const fotos: string[] = [];
    // De a una, para no tener varias fotos grandes en memoria a la vez.
    for (const asset of assets) fotos.push(await prepararFoto(asset));
    return fotos;
  } catch {
    throw new ErrorFotos('No pudimos abrir esa foto. Probá con otra.');
  }
}

/** Achica la foto y la vuelve a codificar en JPEG (sin EXIF). Queda en la caché. */
export async function prepararFoto(asset: ImagePicker.ImagePickerAsset): Promise<string> {
  const contexto = ImageManipulator.manipulate(asset.uri);
  const { width, height } = asset;
  if (Math.max(width, height) > LADO_MAXIMO) {
    contexto.resize(width >= height ? { width: LADO_MAXIMO } : { height: LADO_MAXIMO });
  }
  const imagen = await contexto.renderAsync();
  const web = Platform.OS === 'web';
  const guardada = await imagen.saveAsync({
    compress: CALIDAD,
    format: SaveFormat.JPEG,
    base64: web,
  });
  contexto.release();
  imagen.release();
  // En la web la URL `blob:` muere al recargar: se guarda la foto entera como `data:`.
  return web ? `data:image/jpeg;base64,${guardada.base64}` : guardada.uri;
}

function carpeta(): Directory {
  return new Directory(Paths.document, CARPETA);
}

/**
 * Pasa las fotos del borrador (en la caché, que el sistema puede vaciar) a donde quedan, y
 * devuelve cómo anotarlas en el artículo. Con Supabase se suben a la carpeta de quien vende;
 * sin Supabase van a la carpeta de la app (en la web ya están listas).
 */
export async function guardarFotos(fotos: readonly string[], duenoId: string): Promise<string[]> {
  if (supabase) return subirFotos(fotos, duenoId);
  if (Platform.OS === 'web') return [...fotos];
  const destino = carpeta();
  destino.create({ intermediates: true, idempotent: true });
  const guardadas: string[] = [];
  for (const foto of fotos) {
    if (archivoDeFotoGuardada(foto)) {
      guardadas.push(foto);
      continue;
    }
    const archivo = `${nuevoId('foto')}.jpg`;
    await new File(foto).copy(new File(destino, archivo));
    guardadas.push(referenciaDeFotoGuardada(archivo));
  }
  return guardadas;
}

async function subirFotos(fotos: readonly string[], duenoId: string): Promise<string[]> {
  const subidas: string[] = [];
  const rutasNuevas: string[] = [];
  try {
    for (const foto of fotos) {
      if (rutaDeFotoEnServidor(foto)) {
        subidas.push(foto);
        continue;
      }
      // Ya está recodificada en JPEG y sin EXIF (`prepararFoto`): se sube tal cual.
      const bytes =
        Platform.OS === 'web'
          ? await (await fetch(foto)).arrayBuffer()
          : await new File(foto).arrayBuffer();
      const ruta = await subirFoto(duenoId, bytes, `${nuevoId('foto')}.jpg`);
      rutasNuevas.push(ruta);
      subidas.push(referenciaDeFotoEnServidor(ruta));
    }
    // Para poder mostrarlas enseguida.
    await firmarFotos(subidas);
    return subidas;
  } catch (error) {
    await borrarFotosDelServidor(rutasNuevas).catch(() => {});
    throw error;
  }
}

/** Dirección para mostrar una foto con `expo-image`. */
export function uriDeFoto(foto: string): string {
  const ruta = rutaDeFotoEnServidor(foto);
  if (ruta) return direccionFirmada(ruta) ?? '';
  const archivo = archivoDeFotoGuardada(foto);
  if (!archivo || Platform.OS === 'web') return foto;
  return new File(carpeta(), archivo).uri;
}

/**
 * Borra las fotos de un artículo que ya no está (por ejemplo, un vendido): las del teléfono
 * y, con Supabase, las subidas (solo las de la carpeta propia: la base no deja otras).
 */
export function borrarFotos(fotos: readonly string[]): void {
  const subidas = fotos.map(rutaDeFotoEnServidor).filter((r): r is string => r !== null);
  if (supabase && subidas.length) void borrarFotosDelServidor(subidas).catch(() => {});
  if (Platform.OS === 'web') return;
  for (const foto of fotos) {
    const archivo = archivoDeFotoGuardada(foto);
    if (!archivo) continue;
    try {
      const guardada = new File(carpeta(), archivo);
      if (guardada.exists) guardada.delete();
    } catch {
      // Si no se pudo, queda en la carpeta de la app hasta cerrar sesión.
    }
  }
}

/** Borra todas las fotos guardadas en el teléfono (al cerrar sesión). */
export function borrarFotosGuardadas(): void {
  if (Platform.OS === 'web') return;
  try {
    const destino = carpeta();
    if (destino.exists) destino.delete();
  } catch {
    // Si no se pudo, quedan en la carpeta de la app; se borran al desinstalarla.
  }
}
