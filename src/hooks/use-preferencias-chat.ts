import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect } from 'react';
import { create } from 'zustand';

import { avisarError } from '@/lib/avisos';
import { ErrorDatos } from '@/lib/datos/error';
import { useAppStore } from '@/store/app-store';
import type { Chat } from '@/types/models';

export type PreferenciaChat = {
  archivado?: boolean;
  silenciado?: boolean;
  apodo?: string;
  leidoHasta?: string;
  borradoHasta?: string;
};

type Preferencias = Record<string, PreferenciaChat>;
const vacias: Preferencias = {};
const useEstado = create<{ cuenta?: string; datos: Preferencias }>(() => ({ datos: vacias }));

export function mensajesVisibles(chat: Chat, p?: PreferenciaChat) {
  if (!p?.borradoHasta) return chat.mensajes;
  const corte = Date.parse(p.borradoHasta);
  return chat.mensajes.filter((m) => Date.parse(m.enviadoEn) > corte);
}

export function estaBorrado(chat: Chat, p?: PreferenciaChat) {
  return !!p?.borradoHasta && !mensajesVisibles(chat, p).length;
}

// La bandeja y la conversación pueden seguir montadas a la vez. Serializar también
// la lectura inicial evita que una marca de lectura pise un archivo o un apodo.
let cola = Promise.resolve();
function actualizar(cuenta: string, chat?: string, parche?: PreferenciaChat) {
  const tarea = cola
    .then(async () => {
      if (useAppStore.getState().yo?.id !== cuenta) return;
      const clave = `motoya:chats:v1:${cuenta}`;
      const actual = useEstado.getState();
      let datos = actual.datos;
      if (actual.cuenta !== cuenta) {
        datos = JSON.parse((await AsyncStorage.getItem(clave)) ?? '{}');
        if (!datos || typeof datos !== 'object' || Array.isArray(datos)) throw new Error();
      } else if (!chat) return;
      if (chat && parche) {
        const antes = datos[chat];
        if (
          parche.leidoHasta &&
          antes?.leidoHasta &&
          Date.parse(antes.leidoHasta) >= Date.parse(parche.leidoHasta)
        )
          return;
        datos = { ...datos, [chat]: { ...antes, ...parche } };
        await AsyncStorage.setItem(clave, JSON.stringify(datos));
      }
      if (useAppStore.getState().yo?.id === cuenta) useEstado.setState({ cuenta, datos });
    })
    .catch(() => {
      throw new ErrorDatos('No pudimos acceder a tus preferencias de chat en este dispositivo.');
    });
  cola = tarea.catch(() => {});
  return tarea;
}

export function usePreferenciasChat() {
  const cuenta = useAppStore((s) => s.yo?.id);
  const estado = useEstado();
  useEffect(() => {
    if (cuenta) void actualizar(cuenta).catch(avisarError);
  }, [cuenta]);
  const cambiar = useCallback(
    async (id: string, parche: PreferenciaChat) => {
      if (cuenta) await actualizar(cuenta, id, parche);
    },
    [cuenta],
  );
  const listo = !!cuenta && estado.cuenta === cuenta;
  return { listo, preferencias: listo ? estado.datos : vacias, cambiar };
}
