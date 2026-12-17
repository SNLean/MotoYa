/**
 * Chats y mensajes en Supabase (`supabase/schemas/chats.sql`). La RLS deja ver solo los
 * chats propios; los mensajes nuevos llegan en vivo por Realtime, que respeta esa RLS.
 */
import { ErrorDatos } from '@/lib/datos/error';
import { supabase } from '@/lib/supabase';
import type { AdjuntoChat, Chat, Id, Mensaje } from '@/types/models';

export type FilaMensaje = {
  id: string;
  chat_id?: string;
  autor_id: string;
  texto: string;
  enviado_en: string;
  historia_id?: string | null;
  adjunto_tipo?: AdjuntoChat['tipo'] | null;
  adjunto_ruta?: string | null;
};
export type FilaChat = {
  id: string;
  tipo: 'directo' | 'grupo';
  nombre: string | null;
  chat_miembros: { persona_id: string }[];
  mensajes: FilaMensaje[];
};

const SIN_CONEXION = 'No pudimos actualizar tus chats. Revisá tu conexión.';
// shortcut: trae los últimos 200 mensajes de cada chat; si hiciera falta más, paginar hacia atrás.
const MENSAJES_POR_CHAT = 200;

function cliente() {
  if (!supabase) throw new ErrorDatos('Falta configurar Supabase.');
  return supabase;
}

export function filaAMensaje(fila: FilaMensaje): Mensaje {
  return {
    id: fila.id,
    autorId: fila.autor_id,
    texto: fila.texto,
    enviadoEn: fila.enviado_en,
    ...(fila.historia_id ? { historiaId: fila.historia_id } : {}),
    ...(fila.adjunto_tipo && fila.adjunto_ruta
      ? { adjunto: { tipo: fila.adjunto_tipo, ruta: fila.adjunto_ruta } }
      : {}),
  };
}

export function filaAChat(fila: FilaChat, inactivos?: ReadonlySet<Id>): Chat {
  const chat: Chat = {
    id: fila.id,
    tipo: fila.tipo,
    miembros: fila.chat_miembros.map((m) => m.persona_id),
    mensajes: fila.mensajes
      .map(filaAMensaje)
      .sort((a, b) => a.enviadoEn.localeCompare(b.enviadoEn)),
  };
  if (inactivos?.size) chat.desactivados = chat.miembros.filter((id) => inactivos.has(id));
  return fila.nombre ? { ...chat, nombre: fila.nombre } : chat;
}

/** Suma un mensaje a su chat, sin repetirlo (el propio vuelve también por Realtime). */
export function sumarMensaje(chats: Chat[], chatId: Id, mensaje: Mensaje): Chat[] {
  return chats.map((c) =>
    c.id !== chatId || c.mensajes.some((m) => m.id === mensaje.id)
      ? c
      : { ...c, mensajes: [...c.mensajes, mensaje] },
  );
}

export async function cargarChats(): Promise<Chat[]> {
  const { data, error } = await cliente()
    .from('chats')
    .select('id, tipo, nombre, chat_miembros(persona_id), mensajes(*)')
    .order('enviado_en', { referencedTable: 'mensajes', ascending: false })
    .limit(MENSAJES_POR_CHAT, { referencedTable: 'mensajes' })
    .order('creado_en', { ascending: false })
    .returns<FilaChat[]>();
  if (error) throw new ErrorDatos(SIN_CONEXION);
  if (!data.length) return [];
  const estado = await cliente().rpc('miembros_desactivados');
  if (estado.error) throw new ErrorDatos(SIN_CONEXION);
  const inactivos = new Set<Id>(estado.data ?? []);
  return data.map((fila) => filaAChat(fila, inactivos));
}

/** Devuelve el chat directo con esa persona, o lo crea. */
export async function abrirChatDirecto(personaId: Id): Promise<Id> {
  const { data, error } = await cliente().rpc('abrir_chat_directo', { persona: personaId });
  if (error || !data) throw new ErrorDatos('No pudimos abrir el chat. Revisá tu conexión.');
  return data as string;
}

export async function crearGrupo(nombre: string, miembros: Id[]): Promise<Id> {
  const { data, error } = await cliente().rpc('crear_grupo', { nombre, miembros });
  if (error?.code === '23514') throw new ErrorDatos('Solo podés sumar a tus amigos.');
  if (error || !data) throw new ErrorDatos('No pudimos crear el grupo. Revisá tu conexión.');
  return data as string;
}

export async function guardarMensaje(
  chatId: Id,
  autorId: Id,
  texto: string,
  historiaId?: Id,
  adjunto?: AdjuntoChat,
): Promise<Mensaje> {
  const { data, error } = await cliente()
    .from('mensajes')
    .insert({
      chat_id: chatId,
      autor_id: autorId,
      texto,
      ...(historiaId ? { historia_id: historiaId } : {}),
      ...(adjunto ? { adjunto_tipo: adjunto.tipo, adjunto_ruta: adjunto.ruta } : {}),
    })
    .select('*')
    .single<FilaMensaje>();
  if (error) throw new ErrorDatos('No pudimos enviar el mensaje. Revisá tu conexión.');
  return filaAMensaje(data);
}

/**
 * Escucha los mensajes nuevos de los chats propios. Devuelve cómo dejar de escuchar.
 */
export function escucharMensajes(alLlegar: (chatId: Id, mensaje: Mensaje) => void): () => void {
  const cli = cliente();
  const canal = cli
    .channel('mensajes-nuevos')
    .on<FilaMensaje>(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'mensajes' },
      (cambio) => {
        const fila = cambio.new;
        if (fila.chat_id) alLlegar(fila.chat_id, filaAMensaje(fila));
      },
    )
    .subscribe();
  return () => void cli.removeChannel(canal);
}
