/**
 * Carga desde Supabase los temas de la comunidad que ya pasaron a la base y los pone en el
 * store, que hace de caché (decisión 0028). Sin Supabase no hace nada: el modo de prueba
 * usa la semilla.
 */
import { cargarAmistades } from '@/lib/datos/amistades';
import { cargarPerfilesPublicos } from '@/lib/datos/perfiles-publicos';
import { supabase } from '@/lib/supabase';
import { useAppStore } from '@/store/app-store';

export async function cargarComunidad(): Promise<void> {
  const yo = useAppStore.getState().yo?.id;
  if (!supabase || !yo) return;
  const [perfiles, amistades] = await Promise.all([cargarPerfilesPublicos(), cargarAmistades(yo)]);
  // Si mientras tanto se cerró la sesión o entró otra cuenta, no sirve.
  if (useAppStore.getState().yo?.id !== yo) return;
  useAppStore.getState().recibirUsuarios(perfiles);
  useAppStore.getState().recibirAmistades(amistades);
}
