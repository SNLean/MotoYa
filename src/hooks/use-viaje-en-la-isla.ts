import { useEffect } from 'react';

import { datosDeLaIsla, mostrarEnLaIsla, viajeEnCurso } from '@/lib/viaje-en-curso';
import { useAppStore, useHidratado, usePerfil } from '@/store/app-store';

/**
 * Mantiene la isla dinámica al día con el viaje que estás llevando: aparece al
 * aceptar un pedido, cambia si cambia y se va al terminarlo o al cerrar sesión.
 * Va en el layout raíz, que está siempre montado.
 */
export function useViajeEnLaIsla() {
  const hidratado = useHidratado();
  const pedido = useAppStore((s) => viajeEnCurso(s.pedidos, s.yo?.id));
  const solicitante = usePerfil(pedido?.solicitanteId);
  // Los datos van como texto para que el efecto corra solo cuando cambia lo que se ve.
  const datos = JSON.stringify(pedido ? datosDeLaIsla(pedido, solicitante) : null);

  useEffect(() => {
    // Antes de cargar lo guardado todavía no hay sesión: terminaría un viaje que sigue.
    if (!hidratado) return;
    void mostrarEnLaIsla(JSON.parse(datos));
  }, [hidratado, datos]);
}
