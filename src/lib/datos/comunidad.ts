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
import type { Promocion } from '@/lib/promociones';
import { useAppStore } from '@/store/app-store';

export async function cargarMuro(): Promise<void> {
  const yo = useAppStore.getState().yo?.id;
  if (!supabase || !yo) return;
  const guardadosAnteriores = useAppStore.getState().guardados;
  const [perfiles, publicaciones, bloqueados, guardados, anuncios] = await Promise.all([
    cargarPerfilesPublicos(),
    cargarPublicaciones(),
    cargarBloqueados(yo),
    cargarGuardados(yo),
    supabase.rpc('promociones_visibles'),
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
  // Un servidor anterior a las promociones sigue ofreciendo el muro habitual.
  const promociones: Promocion[] | undefined = Array.isArray(anuncios.data)
    ? anuncios.data.filter(
        (p) =>
          typeof p?.id === 'string' && typeof p.marca === 'string' && typeof p.autor === 'string',
      )
    : undefined;
  useAppStore.setState({ promociones });
  if (useAppStore.getState().guardados === guardadosAnteriores) useAppStore.setState({ guardados });
  useAppStore.getState().recibirPublicaciones([...conocidas, ...originales]);
}

export async function cargarComunidad(): Promise<void> {
  const yo = useAppStore.getState().yo?.id;
  if (!supabase || !yo) return;
  const [articulos, pedidos, chats] = await Promise.all([
    cargarArticulos(),
    cargarPedidos(),
    cargarChats(),
    cargarMuro(),
  ]);
  if (useAppStore.getState().yo?.id !== yo) return;
  useAppStore.getState().recibirArticulos(articulos);
  useAppStore.getState().recibirPedidos(pedidos);
  useAppStore.getState().recibirChats(chats);
}

/** Una carga vieja no puede sobrescribir una aceptación más reciente. */
export function sincronizarAmistades(yo: string) {
  if (!supabase) return;
  const cliente = supabase;
  let version = 0;
  let activo = true;
  async function actualizar() {
    if (!activo) return;
    const turno = ++version;
    const datos = await cargarAmistades(yo);
    const estado = useAppStore.getState();
    if (!activo || turno !== version || estado.yo?.id !== yo) return;
    estado.recibirAmistades(datos);
    const ids = [...datos.amigos, ...datos.solicitudes.flatMap((s) => [s.deId, s.paraId])];
    if (ids.some((id) => id !== yo && !estado.usuarios[id])) {
      const perfiles = await cargarPerfilesPublicos();
      if (activo && turno === version && useAppStore.getState().yo?.id === yo)
        estado.recibirUsuarios(perfiles);
    }
  }
  let reintento: ReturnType<typeof setTimeout> | undefined;
  function cargar() {
    clearTimeout(reintento);
    const consulta = actualizar();
    const turno = version;
    void consulta.catch(() => {
      if (activo && turno === version) reintento = setTimeout(cargar, 15000);
    });
  }
  const canal = cliente
    .channel(`amistades-${yo}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'cambios_amistad',
        filter: `persona=eq.${yo}`,
      },
      ({ new: fila }) => {
        if ('persona' in fila && fila.persona === yo) cargar();
      },
    )
    .subscribe((estado) => {
      if (estado === 'SUBSCRIBED') cargar();
    });
  return {
    cargar,
    cerrar() {
      activo = false;
      clearTimeout(reintento);
      void cliente.removeChannel(canal);
    },
  };
}
