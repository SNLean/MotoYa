/**
 * Publicaciones del inicio, sus «me gusta» y sus comentarios en Supabase
 * (`supabase/schemas/publicaciones.sql`). Las ve cualquier persona con sesión; cada una
 * escribe solo en nombre propio (lo asegura la RLS).
 */
import { ErrorDatos } from '@/lib/datos/error';
import { supabase } from '@/lib/supabase';
import type { Comentario, Id, Publicacion } from '@/types/models';

export type FilaComentario = { id: string; autor_id: string; texto: string; creado_en: string };
export type FilaPublicacion = {
  id: string;
  autor_id: string;
  texto: string;
  creada_en: string;
  repost_de: string | null;
  me_gusta: { persona_id: string }[];
  comentarios: FilaComentario[];
};

const COLUMNAS =
  'id, autor_id, texto, creada_en, repost_de, me_gusta(persona_id), comentarios(id, autor_id, texto, creado_en)';
const SIN_CONEXION = 'No pudimos actualizar el inicio. Revisá tu conexión.';

// shortcut: trae las últimas 200 con todos sus «me gusta» y comentarios; cuando el muro
// crezca, paginar y contar los «me gusta» en la base.
const MAXIMO = 200;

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
    .limit(MAXIMO)
    .returns<FilaPublicacion[]>();
  if (error) throw new ErrorDatos(SIN_CONEXION);
  return data.map(filaAPublicacion);
}

/** Guarda una publicación (o un repost, sin texto) y la devuelve como quedó. */
export async function guardarPublicacion(
  autorId: Id,
  texto: string,
  repostDe?: Id,
): Promise<Publicacion> {
  const { data, error } = await cliente()
    .from('publicaciones')
    .insert({ autor_id: autorId, texto, repost_de: repostDe ?? null })
    .select(COLUMNAS)
    .single<FilaPublicacion>();
  if (error) throw new ErrorDatos('No pudimos publicar. Revisá tu conexión.');
  return filaAPublicacion(data);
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
