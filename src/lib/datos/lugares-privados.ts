import { ErrorDatos } from '@/lib/datos/error';
import type { Coordenada } from '@/lib/paradas';
import { supabase } from '@/lib/supabase';

export const etiquetas = { hogar: 'Hogar', trabajo: 'Trabajo' };
export type TipoLugar = keyof typeof etiquetas;
export type DireccionPrivada = { nombre: string; coordenada: Coordenada };
export type Lugares = Partial<Record<TipoLugar, DireccionPrivada>>;

export async function cargarLugares(persona: string): Promise<Lugares> {
  if (!supabase) return {};
  const { data, error } = await supabase
    .from('lugares_privados')
    .select('tipo,direccion,latitud,longitud')
    .eq('persona_id', persona)
    .returns<{ tipo: TipoLugar; direccion: string; latitud: number; longitud: number }[]>();
  if (error) throw new ErrorDatos('No pudimos cargar tus lugares.');
  const lugares: Lugares = {};
  for (const fila of data)
    lugares[fila.tipo] = {
      nombre: fila.direccion,
      coordenada: { latitude: fila.latitud, longitude: fila.longitud },
    };
  return lugares;
}

export async function cambiarLugar(
  persona: string,
  tipo: TipoLugar,
  lugar: DireccionPrivada | null,
) {
  if (!supabase) throw new ErrorDatos('Necesitás una cuenta para guardar direcciones.');
  const tabla = supabase.from('lugares_privados');
  const { error } = lugar
    ? await tabla.upsert({
        persona_id: persona,
        tipo,
        direccion: lugar.nombre,
        latitud: lugar.coordenada.latitude,
        longitud: lugar.coordenada.longitude,
      })
    : await tabla.delete().eq('persona_id', persona).eq('tipo', tipo);
  if (error) throw new ErrorDatos('No pudimos actualizar tus lugares. Volvé a intentarlo.');
}
