import { useEffect } from 'react';
import { AppState } from 'react-native';

import { escucharMensajes } from '@/lib/datos/chats';
import { cargarComunidad, sincronizarAmistades } from '@/lib/datos/comunidad';
import { supabase } from '@/lib/supabase';
import { useAppStore } from '@/store/app-store';

/**
 * Trae la comunidad de Supabase al entrar a la app y cada vez que vuelve al frente. Si
 * falla (por ejemplo, sin conexión), queda lo que ya había y se reintenta la próxima vez.
 * Mientras la app está abierta, los mensajes de los chats propios llegan en vivo.
 */
export function useCargaDeLaComunidad() {
  const yo = useAppStore((s) => s.yo?.id);
  useEffect(() => {
    if (!yo) return;
    const amistades = sincronizarAmistades(yo);
    const cargar = () => {
      amistades?.cargar();
      void cargarComunidad().catch(() => {});
    };
    cargar();
    const bloqueos =
      yo &&
      supabase
        ?.channel(`bloqueos-${yo}`)
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'bloqueos' },
          ({ new: b }) => {
            if (useAppStore.getState().yo?.id === yo && (b.de === yo || b.hacia === yo)) {
              useAppStore.getState().recibirBloqueos([b.de === yo ? b.hacia : b.de]);
            }
          },
        )
        .subscribe();
    const suscripcion = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') cargar();
    });
    const dejarDeEscuchar = supabase
      ? escucharMensajes((chatId, mensaje) =>
          useAppStore.getState().recibirMensaje(chatId, mensaje),
        )
      : null;
    return () => {
      suscripcion.remove();
      amistades?.cerrar();
      dejarDeEscuchar?.();
      if (bloqueos) void supabase?.removeChannel(bloqueos);
    };
  }, [yo]);
}
