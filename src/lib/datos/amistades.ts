/**
 * Amistades y solicitudes de amistad en Supabase (`supabase/schemas/amistades.sql`).
 * Cada persona ve solo las suyas: la RLS lo asegura.
 */
import { ErrorDatos } from '@/lib/datos/error';
import { supabase } from '@/lib/supabase';
import type { Id, SolicitudAmistad } from '@/types/models';

/** Fila de `solicitudes_amistad`. */
export type FilaSolicitud = { id: string; de_id: string; para_id: string; creada_en: string };
/** Fila de `amistades`: cada par va una vez, con el id menor en `persona_a`. */
export type FilaAmistad = { persona_a: string; persona_b: string };

const SIN_CONEXION = 'No pudimos actualizar tus amistades. Revisá tu conexión.';
const CODIGO_REPETIDO = '23505';
const CODIGO_SIN_PERMISO = '42501';

function cliente() {
  if (!supabase) throw new ErrorDatos('Falta configurar Supabase.');
  return supabase;
}

export function filaASolicitud(fila: FilaSolicitud): SolicitudAmistad {
  return { id: fila.id, deId: fila.de_id, paraId: fila.para_id, creadaEn: fila.creada_en };
}

/** De cada amistad, la otra persona. */
export function amigosDe(yo: Id, filas: FilaAmistad[]): Id[] {
  return filas.map((f) => (f.persona_a === yo ? f.persona_b : f.persona_a));
}

export async function cargarAmistades(
  yo: Id,
): Promise<{ amigos: Id[]; solicitudes: SolicitudAmistad[] }> {
  const [amistades, solicitudes] = await Promise.all([
    cliente().from('amistades').select('persona_a, persona_b').returns<FilaAmistad[]>(),
    cliente()
      .from('solicitudes_amistad')
      .select('id, de_id, para_id, creada_en')
      .returns<FilaSolicitud[]>(),
  ]);
  if (amistades.error || solicitudes.error) throw new ErrorDatos(SIN_CONEXION);
  return {
    amigos: amigosDe(yo, amistades.data),
    solicitudes: solicitudes.data.map(filaASolicitud),
  };
}

export async function mandarSolicitud(deId: Id, paraId: Id): Promise<SolicitudAmistad> {
  const { data, error } = await cliente()
    .from('solicitudes_amistad')
    .insert({ de_id: deId, para_id: paraId })
    .select('id, de_id, para_id, creada_en')
    .single<FilaSolicitud>();
  if (error?.code === CODIGO_REPETIDO) {
    throw new ErrorDatos('Ya hay una solicitud pendiente con esa persona.');
  }
  if (error?.code === CODIGO_SIN_PERMISO) throw new ErrorDatos('Ya son amigos.');
  if (error) throw new ErrorDatos(SIN_CONEXION);
  return filaASolicitud(data);
}

/** Acepta una solicitud recibida y devuelve el id de quien la mandó. */
export async function aceptarSolicitud(solicitudId: Id): Promise<Id> {
  const { data, error } = await cliente().rpc('aceptar_solicitud', { solicitud: solicitudId });
  if (error) throw new ErrorDatos(SIN_CONEXION);
  if (typeof data !== 'string') throw new ErrorDatos('Esa solicitud ya no existe.');
  return data;
}

export async function borrarSolicitud(solicitudId: Id): Promise<void> {
  const { error } = await cliente().from('solicitudes_amistad').delete().eq('id', solicitudId);
  if (error) throw new ErrorDatos(SIN_CONEXION);
}

export async function terminarAmistad(yo: Id, otro: Id): Promise<void> {
  const [a, b] = yo < otro ? [yo, otro] : [otro, yo];
  const { error } = await cliente()
    .from('amistades')
    .delete()
    .eq('persona_a', a)
    .eq('persona_b', b);
  if (error) throw new ErrorDatos(SIN_CONEXION);
}
