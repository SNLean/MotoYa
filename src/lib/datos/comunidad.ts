/**
 * Carga desde Supabase la comunidad y la pone en el store, que hace de caché (decisión 0028). Sin Supabase no hace nada: el modo de prueba
 * usa la semilla.
 */
import { cargarAmistades } from '@/lib/datos/amistades';
import { cargarChats } from '@/lib/datos/chats';
import { cargarArticulos } from '@/lib/datos/market';
import { cargarPedidos } from '@/lib/datos/pedidos';
import { cargarPerfilesPublicos } from '@/lib/datos/perfiles-publicos';
import { cargarPublicaciones } from '@/lib/datos/publicaciones';
import { supabase } from '@/lib/supabase';
import { useAppStore } from '@/store/app-store';

export async function cargarComunidad(): Promise<void> {
  const yo = useAppStore.getState().yo?.id;
  if (!supabase || !yo) return;
  const [perfiles, amistades, publicaciones, articulos, pedidos, chats] = await Promise.all([
    cargarPerfilesPublicos(),
    cargarAmistades(yo),
    cargarPublicaciones(),
    cargarArticulos(),
    cargarPedidos(),
    cargarChats(),
  ]);
  // Si mientras tanto se cerró la sesión o entró otra cuenta, no sirve.
  if (useAppStore.getState().yo?.id !== yo) return;
  useAppStore.getState().recibirUsuarios(perfiles);
  useAppStore.getState().recibirAmistades(amistades);
  useAppStore.getState().recibirPublicaciones(publicaciones);
  useAppStore.getState().recibirArticulos(articulos);
  useAppStore.getState().recibirPedidos(pedidos);
  useAppStore.getState().recibirChats(chats);
}
