/**
 * Pedidos de viaje o de envío en Supabase (`supabase/schemas/pedidos.sql`). La base valida
 * quién cancela, acepta y termina; acá se pide el cambio y se devuelve cómo quedó.
 */
import { ErrorDatos } from '@/lib/datos/error';
import { supabase } from '@/lib/supabase';
import type { DatosPedido } from '@/store/app-store';
import type { EstadoPedido, Id, Pedido, TipoPedido } from '@/types/models';

export type FilaPedido = {
  id: string;
  tipo: TipoPedido;
  solicitante_id: string;
  origen: string;
  destino: string;
  detalle: string;
  precio_ofrecido: number;
  estado: EstadoPedido;
  conductor_id: string | null;
  creado_en: string;
};

const COLUMNAS =
  'id, tipo, solicitante_id, origen, destino, detalle, precio_ofrecido, estado, conductor_id, creado_en';
const SIN_CONEXION = 'No pudimos actualizar los pedidos. Revisá tu conexión.';

// shortcut: trae los últimos 200 que se ven; cuando haya muchos, filtrar por zona en la base.
const MAXIMO = 200;

function cliente() {
  if (!supabase) throw new ErrorDatos('Falta configurar Supabase.');
  return supabase;
}

export function filaAPedido(fila: FilaPedido): Pedido {
  const pedido: Pedido = {
    id: fila.id,
    tipo: fila.tipo,
    solicitanteId: fila.solicitante_id,
    origen: fila.origen,
    destino: fila.destino,
    detalle: fila.detalle,
    precioOfrecido: Number(fila.precio_ofrecido),
    estado: fila.estado,
    creadoEn: fila.creado_en,
  };
  return fila.conductor_id ? { ...pedido, conductorId: fila.conductor_id } : pedido;
}

export async function cargarPedidos(): Promise<Pedido[]> {
  const { data, error } = await cliente()
    .from('pedidos')
    .select(COLUMNAS)
    .order('creado_en', { ascending: false })
    .limit(MAXIMO)
    .returns<FilaPedido[]>();
  if (error) throw new ErrorDatos(SIN_CONEXION);
  return data.map(filaAPedido);
}

export async function guardarPedido(solicitanteId: Id, datos: DatosPedido): Promise<Pedido> {
  const { data, error } = await cliente()
    .from('pedidos')
    .insert({
      tipo: datos.tipo,
      solicitante_id: solicitanteId,
      origen: datos.origen,
      destino: datos.destino,
      detalle: datos.detalle,
      precio_ofrecido: datos.precioOfrecido,
    })
    .select(COLUMNAS)
    .single<FilaPedido>();
  if (error) throw new ErrorDatos('No pudimos guardar el pedido. Revisá tu conexión.');
  return filaAPedido(data);
}

/**
 * Cambia el estado de un pedido. Si la base no lo deja (por ejemplo, otra persona lo aceptó
 * primero), avisa con un mensaje claro.
 */
export async function cambiarEstado(
  pedidoId: Id,
  cambio: { estado: EstadoPedido; conductor_id?: string | null },
): Promise<Pedido> {
  const { data, error } = await cliente()
    .from('pedidos')
    .update(cambio)
    .eq('id', pedidoId)
    .select(COLUMNAS)
    .maybeSingle<FilaPedido>();
  if (error?.code === '23514' || (!error && !data)) {
    throw new ErrorDatos('Ese pedido ya cambió. Actualizá la lista y probá de nuevo.');
  }
  if (error || !data) throw new ErrorDatos(SIN_CONEXION);
  return filaAPedido(data);
}
