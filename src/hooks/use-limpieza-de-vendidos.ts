import { useEffect } from 'react';

import { borrarArticuloDelServidor } from '@/lib/datos/market';
import { borrarFotos } from '@/lib/fotos-del-telefono';
import { supabase } from '@/lib/supabase';
import { proximoVencimiento } from '@/lib/vendidos';
import { useAppStore } from '@/store/app-store';

/**
 * Borra los artículos vendidos cuando pasan sus 10 minutos a la vista, con sus fotos.
 * Al abrir la app borra los que vencieron mientras estaba cerrada, y mientras está abierta
 * espera justo hasta el próximo vencimiento (no revisa cada tantos segundos).
 */
export function useLimpiezaDeVendidos() {
  const articulos = useAppStore((s) => s.articulos);
  const quitarVendidos = useAppStore((s) => s.quitarVendidos);

  useEffect(() => {
    const limpiar = () => {
      const yo = useAppStore.getState().yo?.id;
      for (const articulo of quitarVendidos(Date.now())) {
        // Con Supabase, los propios se borran también de la base (los ajenos los borra su
        // vendedor; mientras tanto la base ya no los muestra).
        if (articulo.vendedorId !== yo) continue;
        if (supabase) void borrarArticuloDelServidor(articulo.id).catch(() => {});
        borrarFotos(articulo.fotos);
      }
    };
    limpiar();
    const proximo = proximoVencimiento(useAppStore.getState().articulos);
    if (proximo === null) return;
    // `setTimeout` no acepta esperas de más de ~24 días; acá son, como mucho, 10 minutos.
    const espera = setTimeout(limpiar, Math.max(0, proximo - Date.now()));
    return () => clearTimeout(espera);
  }, [articulos, quitarVendidos]);
}
