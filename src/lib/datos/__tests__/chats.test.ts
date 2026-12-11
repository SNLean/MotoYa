import { describe, expect, it } from '@jest/globals';

import { filaAChat, sumarMensaje } from '@/lib/datos/chats';

const mensaje = (id: string, enviado_en: string) => ({
  id,
  autor_id: 'ana',
  texto: id,
  enviado_en,
});

describe('chats de Supabase', () => {
  it('traduce la fila con los mensajes del más viejo al más nuevo', () => {
    const chat = filaAChat({
      id: 'c1',
      tipo: 'directo',
      nombre: null,
      chat_miembros: [{ persona_id: 'ana' }, { persona_id: 'beto' }],
      mensajes: [mensaje('b', '2026-12-10T10:01:00Z'), mensaje('a', '2026-12-10T10:00:00Z')],
    });
    expect(chat.miembros).toEqual(['ana', 'beto']);
    expect(chat.mensajes.map((m) => m.id)).toEqual(['a', 'b']);
    expect(chat).not.toHaveProperty('nombre');
  });

  it('un grupo trae su nombre', () => {
    const grupo = filaAChat({
      id: 'g1',
      tipo: 'grupo',
      nombre: 'Rodada',
      chat_miembros: [],
      mensajes: [],
    });
    expect(grupo.nombre).toBe('Rodada');
  });

  it('no repite un mensaje que ya está', () => {
    const chats = [
      filaAChat({ id: 'c1', tipo: 'directo', nombre: null, chat_miembros: [], mensajes: [] }),
    ];
    const m = { id: 'm1', autorId: 'ana', texto: 'Hola', enviadoEn: '2026-12-10T10:00:00Z' };
    const una = sumarMensaje(chats, 'c1', m);
    expect(sumarMensaje(una, 'c1', m)[0].mensajes).toHaveLength(1);
    expect(sumarMensaje(chats, 'otro', m)).toEqual(chats);
  });
});
