import { useCallback, useSyncExternalStore } from 'react';

import { borrarFotoLocal, leerFotos, type FotoPerfil } from '@/lib/datos/fotos-perfil';
import { supabase } from '@/lib/supabase';
import { useAppStore } from '@/store/app-store';

type Entrada = {
  foto?: FotoPerfil;
  avisos: Set<() => void>;
  renovar?: ReturnType<typeof setTimeout>;
  vencer?: ReturnType<typeof setTimeout>;
};

const cache = new Map<string, Entrada>();
const pendientes = new Set<string>();
let lote: ReturnType<typeof setTimeout> | undefined;

function pedir(id: string) {
  pendientes.add(id);
  lote ??= setTimeout(() => {
    lote = undefined;
    const ids = [...pendientes];
    pendientes.clear();
    for (let i = 0; i < ids.length; i += 60) void cargar(ids.slice(i, i + 60));
  }, 24);
}

async function cargar(ids: string[]) {
  const entradas = ids.map((id) => cache.get(id));
  const inicio = Date.now();
  const fotos = await leerFotos(ids).catch(() => null);
  ids.forEach((id, i) => {
    const entrada = entradas[i];
    // Ignorar respuestas de otra sesión, de antes de un bloqueo o de una edición.
    if (!entrada || entrada !== cache.get(id)) return;
    clearTimeout(entrada.vencer);
    const vigencia = 120000 - (Date.now() - inicio);
    entrada.foto = supabase && vigencia <= 0 ? undefined : fotos?.get(id);
    if (supabase && entrada.foto) {
      // Incluso si la renovación queda colgada, volver a iniciales al vencer la firma.
      entrada.vencer = setTimeout(() => {
        entrada.foto = undefined;
        entrada.avisos.forEach((avisar) => avisar());
      }, vigencia);
    }
    entrada.avisos.forEach((avisar) => avisar());
    if (supabase || !fotos) {
      entrada.renovar = setTimeout(
        () => {
          if (entrada.avisos.size) pedir(id);
          else {
            clearTimeout(entrada.vencer);
            cache.delete(id);
          }
        },
        fotos ? 90000 : 15000,
      );
    }
  });
}

export function refrescarFotoPerfil(id: string) {
  const entrada = cache.get(id);
  if (!entrada) return;
  clearTimeout(entrada.renovar);
  clearTimeout(entrada.vencer);
  cache.set(id, { avisos: entrada.avisos });
  entrada.avisos.forEach((avisar) => avisar());
  pedir(id);
}

useAppStore.subscribe((actual, previo) => {
  const cambio = actual.yo?.id !== previo.yo?.id;
  if (!cambio && actual.bloqueados === previo.bloqueados) return;
  if (cambio && !supabase && previo.yo) void borrarFotoLocal(previo.yo.id).catch(() => {});
  for (const [id, entrada] of cache) {
    if (!cambio && !actual.bloqueados?.includes(id)) continue;
    clearTimeout(entrada.renovar);
    clearTimeout(entrada.vencer);
    cache.delete(id);
    pendientes.delete(id);
    entrada.avisos.forEach((avisar) => avisar());
  }
});

export function useImagenPerfil(id: string | undefined) {
  const yo = useAppStore((s) => s.yo?.id);
  const bloqueado = useAppStore((s) => !!id && s.bloqueados?.includes(id));
  const activo =
    yo &&
    id &&
    !bloqueado &&
    (supabase ? /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(id) : yo === id)
      ? id
      : undefined;
  const suscribir = useCallback(
    (avisar: () => void) => {
      if (!activo || !yo) return () => {};
      let entrada = cache.get(activo);
      if (!entrada) {
        entrada = { avisos: new Set() };
        cache.set(activo, entrada);
        pedir(activo);
      }
      const avisos = entrada.avisos;
      avisos.add(avisar);
      return () => {
        avisos.delete(avisar);
      };
    },
    [activo, yo],
  );
  const leer = () => (activo ? cache.get(activo)?.foto : undefined);
  return useSyncExternalStore(suscribir, leer, leer);
}

export function useFotoPerfil(id: string | undefined): string | undefined {
  return useImagenPerfil(id)?.mini;
}
