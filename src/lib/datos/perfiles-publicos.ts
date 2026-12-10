/**
 * Perfiles públicos de la comunidad, desde la tabla `perfiles_publicos` de Supabase
 * (`supabase/schemas/perfiles_publicos.sql`). Esa tabla no tiene DNI, teléfono, mail ni
 * patente: los datos privados quedan en `perfiles` (decisión 0004).
 */
import { supabase } from '@/lib/supabase';
import type { PerfilPublico } from '@/types/models';

/** Fila de `perfiles_publicos`. */
export type FilaPerfilPublico = {
  id: string;
  nombre_completo: string;
  ciudad: string | null;
  bio: string | null;
  moto_marca: string | null;
  moto_modelo: string | null;
  moto_anio: number | null;
};

/** Las columnas que se piden, nombradas: nunca `*`. */
const COLUMNAS = 'id, nombre_completo, ciudad, bio, moto_marca, moto_modelo, moto_anio';

// shortcut: trae a toda la comunidad de una vez; cuando pase de unos miles de perfiles,
// pedir solo los que aparecen en pantalla.
const MAXIMO = 1000;

/** Todos los perfiles públicos. Sin Supabase, ninguno. */
export async function cargarPerfilesPublicos(): Promise<PerfilPublico[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('perfiles_publicos')
    .select(COLUMNAS)
    .limit(MAXIMO)
    .returns<FilaPerfilPublico[]>();
  if (error) throw new Error('No pudimos cargar los perfiles de la comunidad.');
  return data.map(filaAPerfilPublico);
}

export function filaAPerfilPublico(fila: FilaPerfilPublico): PerfilPublico {
  return {
    id: fila.id,
    nombreCompleto: fila.nombre_completo,
    ciudad: fila.ciudad ?? undefined,
    bio: fila.bio ?? undefined,
    moto:
      fila.moto_marca && fila.moto_modelo && fila.moto_anio
        ? { marca: fila.moto_marca, modelo: fila.moto_modelo, anio: fila.moto_anio }
        : null,
  };
}
