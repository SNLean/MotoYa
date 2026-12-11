/**
 * Carga desde Supabase la comunidad y la pone en el store, que hace de caché (decisión 0028). Sin Supabase no hace nada: el modo de prueba
 * usa la semilla.
 */
import { cargarAmistades } from '@/lib/datos/amistades';
import { cargarChats } from '@/lib/datos/chats';
import { cargarArticulos } from '@/lib/datos/market';
import { cargarPedidos } from '@/lib/datos/pedidos';
import { cargarPerfilesPublicos } from '@/lib/datos/perfiles-publicos';
import {
  cargarBloqueados,
  cargarFaltantes,
  cargarGuardados,
  cargarPublicaciones,
} from '@/lib/datos/publicaciones';
import { supabase } from '@/lib/supabase';
import { useAppStore } from '@/store/app-store';

export async function cargarMuro(): Promise<void> {
  const yo = useAppStore.getState().yo?.id;
  if (!supabase || !yo) return;
  const guardadosAnteriores = useAppStore.getState().guardados;
  const [perfiles, publicaciones, bloqueados, guardados] = await Promise.all([
    cargarPerfilesPublicos(),
    cargarPublicaciones(),
    cargarBloqueados(yo),
    cargarGuardados(yo),
  ]);
  const antiguas = await cargarFaltantes(guardados ?? [], publicaciones);
  const conocidas = [...publicaciones, ...antiguas];
  const idsGuardados = new Set(guardados);
  const originales = await cargarFaltantes(
    conocidas.flatMap((p) => (idsGuardados.has(p.id) && p.repostDe ? [p.repostDe] : [])),
    conocidas,
  );
  // Si mientras tanto se cerró la sesión o entró otra cuenta, no sirve.
  if (useAppStore.getState().yo?.id !== yo) return;
  useAppStore.getState().recibirBloqueos(bloqueados);
  useAppStore.getState().recibirUsuarios(perfiles);
  if (useAppStore.getState().guardados === guardadosAnteriores) useAppStore.setState({ guardados });
  useAppStore.getState().recibirPublicaciones([...conocidas, ...originales]);
}

export async function cargarComunidad(): Promise<void> {
  const yo = useAppStore.getState().yo?.id;
  if (!supabase || !yo) return;
  const [amistades, articulos, pedidos, chats] = await Promise.all([
    cargarAmistades(yo),
    cargarArticulos(),
    cargarPedidos(),
    cargarChats(),
    cargarMuro(),
  ]);
  if (useAppStore.getState().yo?.id !== yo) return;
  useAppStore.getState().recibirAmistades(amistades);
  useAppStore.getState().recibirArticulos(articulos);
  useAppStore.getState().recibirPedidos(pedidos);
  useAppStore.getState().recibirChats(chats);
}
