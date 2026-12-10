import { useEffect } from 'react';
import { AppState } from 'react-native';

import { cargarComunidad } from '@/lib/datos/comunidad';

/**
 * Trae la comunidad de Supabase al entrar a la app y cada vez que vuelve al frente. Si
 * falla (por ejemplo, sin conexión), queda lo que ya había y se reintenta la próxima vez.
 */
export function useCargaDeLaComunidad() {
  useEffect(() => {
    const cargar = () => void cargarComunidad().catch(() => {});
    cargar();
    const suscripcion = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') cargar();
    });
    return () => suscripcion.remove();
  }, []);
}
