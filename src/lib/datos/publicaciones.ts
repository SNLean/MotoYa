/**
 * Publicaciones del inicio, sus «me gusta» y sus comentarios en Supabase
 * (`supabase/schemas/publicaciones.sql`). Las ve cualquier persona con sesión; cada una
 * escribe solo en nombre propio (lo asegura la RLS).
 */
import { ErrorDatos } from '@/lib/datos/error';
import { firmarFotos } from '@/lib/datos/market';
import { referenciaDeFotoEnServidor, rutaDeFotoEnServidor } from '@/lib/fotos';
import type { RutaCompartida } from '@/lib/ruta-compartida';
import { supabase } from '@/lib/supabase';
import type { Comentario, Id, Publicacion } from '@/types/models';

export type FilaComentario = { id: string; autor_id: string; texto: string; creado_en: string };
export type FilaPublicacion = {
  id: string;
  autor_id: string;
  texto: string;
  creada_en: string;
  repost_de: string | null;
  fotos?: string[];
  ruta?: RutaCompartida | null;
  me_gusta: { persona_id: string }[];
  comentarios: FilaComentario[];
};

const COLUMNAS = '*, me_gusta(persona_id), comentarios(id, autor_id, texto, creado_en)';
const SIN_CONEXION = 'No pudimos actualizar el inicio. Revisá tu conexión.';

export async function reportarPublicacion(id: Id, reportante: Id) {
  const { error } = await cliente().from('reportes_publicaciones').insert({
    publicacion_id: id,
    reportante_id: reportante,
  });
  if (error && error.code !== '23505')
    throw new ErrorDatos('No pudimos enviar el reporte. Probá de nuevo.');
}

export async function eliminarPublicacion(id: Id) {
  const { error } = await cliente()
    .from('publicaciones')
    .delete()
    .eq('id', id)
    .select('id')
    .single();
  if (error) throw new ErrorDatos('No pudimos eliminar la publicación.');
}

export async function bloquearPersona(de: Id, hacia: Id) {
  const { error } = await cliente().from('bloqueos').insert({ de, hacia });
  if (error && error.code !== '23505') throw new ErrorDatos('No pudimos bloquear la cuenta.');
}

export async function cargarMisBloqueados(yo: Id): Promise<Id[]> {
  const { data, error } = await cliente().from('bloqueos').select('hacia').eq('de', yo);
  if (error) throw new ErrorDatos(SIN_CONEXION);
  return data.map((b) => b.hacia);
}

export async function cargarBloqueados(yo: Id): Promise<Id[]> {
  const { data, error } = await cliente().from('bloqueos').select('de,hacia');
  // Durante el despliegue, el muro anterior sigue disponible hasta aplicar la migración.
  if (error?.code === 'PGRST205') return [];
  if (error) throw new ErrorDatos(SIN_CONEXION);
  return data.map((b) => (b.de === yo ? b.hacia : b.de));
}

// shortcut: trae las últimas 200 con todos sus «me gusta» y comentarios; cuando el muro
// crezca, paginar y contar los «me gusta» en la base.
export const MAXIMO_INICIO = 200;

// PostCard y sus pantallas necesitan la misma caché para reaccionar, guardar y comentar.
// Las filas auxiliares no ocupan lugares del inicio, aunque tenga menos de 200 entradas.
export function paraInicio(p: Publicacion) {
  return !('soloPerfil' in p);
}

export async function cargarPaginaPerfil(autor: Id, desde: number, conocidas: Publicacion[]) {
  const { data, count, error } = await cliente()
    .from('publicaciones')
    .select('id,repost_de', { count: 'exact' })
    .eq('autor_id', autor)
    .order('creada_en', { ascending: false })
    .order('id', { ascending: false })
    .range(desde, desde + 19);
  if (error || count == null) throw new ErrorDatos('No pudimos cargar las publicaciones.');
  const ids = data.map((p) => p.id as Id);
  const originales = data.flatMap((p) => (p.repost_de ? [p.repost_de as Id] : []));
  const faltantes = await cargarFaltantes([...ids, ...originales], conocidas);
  return { ids, total: count, faltantes: faltantes.map((p) => ({ ...p, soloPerfil: true })) };
}

function cliente() {
  if (!supabase) throw new ErrorDatos('Falta configurar Supabase.');
  return supabase;
}

export function filaAComentario(fila: FilaComentario): Comentario {
  return { id: fila.id, autorId: fila.autor_id, texto: fila.texto, creadoEn: fila.creado_en };
}

export function filaAPublicacion(fila: FilaPublicacion): Publicacion {
  const publicacion: Publicacion = {
    id: fila.id,
    autorId: fila.autor_id,
    texto: fila.texto,
    ...(fila.fotos?.length ? { fotos: fila.fotos.map(referenciaDeFotoEnServidor) } : {}),
    ...(fila.ruta ? { ruta: fila.ruta } : {}),
    creadaEn: fila.creada_en,
    meGusta: fila.me_gusta.map((m) => m.persona_id),
    comentarios: fila.comentarios
      .map(filaAComentario)
      .sort((a, b) => a.creadoEn.localeCompare(b.creadoEn)),
  };
  return fila.repost_de ? { ...publicacion, repostDe: fila.repost_de } : publicacion;
}

export async function cargarPublicaciones(): Promise<Publicacion[]> {
  const { data, error } = await cliente()
    .from('publicaciones')
    .select(COLUMNAS)
    .order('creada_en', { ascending: false })
    .limit(MAXIMO_INICIO)
    .returns<FilaPublicacion[]>();
  if (error) throw new ErrorDatos(SIN_CONEXION);
  const publicaciones = data.map(filaAPublicacion);
  await firmarFotos(publicaciones.flatMap((p) => p.fotos ?? []));
  return publicaciones;
}

/** Guarda una publicación (o un repost, sin texto) y la devuelve como quedó. */
export async function guardarPublicacion(
  autorId: Id,
  texto: string,
  repostDe?: Id,
  fotos: string[] = [],
  ruta?: RutaCompartida,
): Promise<Publicacion> {
  const rutas = fotos.map((foto) => {
    const ruta = rutaDeFotoEnServidor(foto);
    if (!ruta) throw new ErrorDatos('No pudimos guardar las fotos.');
    return ruta;
  });
  const { data, error } = await cliente()
    .from('publicaciones')
    .insert({
      autor_id: autorId,
      texto,
      repost_de: repostDe ?? null,
      ...(rutas.length ? { fotos: rutas } : {}),
      ...(ruta ? { ruta } : {}),
    })
    .select(COLUMNAS)
    .single<FilaPublicacion>();
  if (error) {
    if (fotos.length && (error.code === 'PGRST204' || error.code === '42703')) {
      throw new ErrorDatos(
        'El servidor todavía no admite fotos en el muro. Tu borrador sigue acá.',
      );
    }
    throw new ErrorDatos('No pudimos publicar. Tu borrador sigue acá para reintentar.');
  }
  return filaAPublicacion(data);
}

export async function cambiarGuardado(publicacionId: Id, personaId: Id, guardar: boolean) {
  const tabla = cliente().from('guardados');
  const { error } = guardar
    ? await tabla.upsert(
        { persona_id: personaId, publicacion_id: publicacionId },
        { ignoreDuplicates: true },
      )
    : await tabla.delete().eq('persona_id', personaId).eq('publicacion_id', publicacionId);
  if (error) throw new ErrorDatos('No pudimos actualizar tus guardados. Probá de nuevo.');
}

// No limitar los guardados a las 200 publicaciones recientes del inicio.
export async function cargarGuardados(yo: Id): Promise<Id[] | null> {
  const ids: Id[] = [];
  const pagina = 200;
  for (let desde = 0; ; desde += pagina) {
    const { data, error } = await cliente()
      .from('guardados')
      .select('publicacion_id')
      .eq('persona_id', yo)
      .order('guardado_en', { ascending: false })
      .order('publicacion_id')
      .range(desde, desde + pagina - 1);
    if (error?.code === 'PGRST205') return null;
    if (error) throw new ErrorDatos('No pudimos cargar tus guardados.');
    ids.push(...data.map((fila) => fila.publicacion_id));
    if (data.length < pagina) return [...new Set(ids)];
  }
}

export async function cargarFaltantes(ids: Id[], conocidas: Publicacion[]) {
  const existentes = new Set(conocidas.map((p) => p.id));
  const faltan = [...new Set(ids)].filter((id) => !existentes.has(id));
  const publicaciones: Publicacion[] = [];
  for (let i = 0; i < faltan.length; i += 50) {
    const { data, error } = await cliente()
      .from('publicaciones')
      .select(COLUMNAS)
      .in('id', faltan.slice(i, i + 50))
      .returns<FilaPublicacion[]>();
    if (error) throw new ErrorDatos(SIN_CONEXION);
    publicaciones.push(...data.map(filaAPublicacion));
  }
  if (publicaciones.length) await firmarFotos(publicaciones.flatMap((p) => p.fotos ?? []));
  return publicaciones;
}

export async function guardarMeGusta(publicacionId: Id, personaId: Id, poner: boolean) {
  const tabla = cliente().from('me_gusta');
  const { error } = poner
    ? await tabla.upsert(
        { publicacion_id: publicacionId, persona_id: personaId },
        { ignoreDuplicates: true },
      )
    : await tabla.delete().eq('publicacion_id', publicacionId).eq('persona_id', personaId);
  if (error) throw new ErrorDatos('No pudimos guardar tu «me gusta». Revisá tu conexión.');
}

export async function guardarComentario(
  publicacionId: Id,
  autorId: Id,
  texto: string,
): Promise<Comentario> {
  const { data, error } = await cliente()
    .from('comentarios')
    .insert({ publicacion_id: publicacionId, autor_id: autorId, texto })
    .select('id, autor_id, texto, creado_en')
    .single<FilaComentario>();
  if (error) throw new ErrorDatos('No pudimos guardar tu comentario. Revisá tu conexión.');
  return filaAComentario(data);
}
