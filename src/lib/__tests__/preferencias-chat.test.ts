import { expect, it, jest } from '@jest/globals';

import { estaBorrado, mensajesVisibles } from '@/hooks/use-preferencias-chat';
import type { Chat } from '@/types/models';

jest.mock('@/store/app-store', () => ({ useAppStore: jest.fn() }));

const anterior = { id: '1', enviadoEn: '2026-12-16T10:20:00-03:00', texto: 'Antes', autorId: 'b' };
const nuevo = { ...anterior, id: '2', enviadoEn: '2026-12-16T13:21:00Z', texto: 'Después' };
const chat: Chat = { id: 'c', miembros: ['a', 'b'], tipo: 'directo', mensajes: [anterior] };

it('al llegar un mensaje reaparece el chat sin mostrar el historial oculto ni borrar el original', () => {
  const p = { borradoHasta: '2026-12-16T13:20:00.000Z' };
  expect(estaBorrado(chat, p)).toBe(true);
  const recibido = { ...chat, mensajes: [anterior, nuevo] };
  expect(estaBorrado(recibido, p)).toBe(false);
  expect(mensajesVisibles(recibido, p)).toEqual([nuevo]);
  expect(mensajesVisibles(recibido, { archivado: true })).toEqual([anterior, nuevo]);
});
