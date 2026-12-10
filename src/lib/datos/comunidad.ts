/**
 * Carga desde Supabase los temas de la comunidad que ya pasaron a la base y los pone en el
 * store, que hace de caché (decisión 0028). Sin Supabase no hace nada: el modo de prueba
 * usa la semilla.
 */
import { cargarPerfilesPublicos } from '@/lib/datos/perfiles-publicos';
import { supabase } from '@/lib/supabase';
import { useAppStore } from '@/store/app-store';

export async function cargarComunidad(): Promise<void> {
  if (!supabase) return;
  const perfiles = await cargarPerfilesPublicos();
  useAppStore.getState().recibirUsuarios(perfiles);
}
