/**
 * El viaje o envío que estás llevando, en la isla dinámica y en la pantalla
 * bloqueada del iPhone: una Live Activity de `expo-widgets`
 * (decisión docs/decisiones/0013). Las funciones de arriba son puras y tienen
 * pruebas; `mostrarEnLaIsla` es la única que toca el teléfono.
 */
import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';

import { formatearPrecio, primerNombre } from '@/lib/formato';
import type { Id, Pedido } from '@/types/models';

/** Lo que muestra la isla. Lo arma la app: la isla corre aparte y no puede calcular nada. */
export type DatosDeLaIsla = {
  /** Símbolo de iOS: la moto para un viaje, la caja para un paquete. */
  icono: 'motorcycle' | 'shippingbox.fill';
  /** «Llevás a Sofía» o «Llevás el paquete de Sofía». */
  titulo: string;
  /** «Hasta Nueva Córdoba». */
  destino: string;
  /** Lo que entra al lado de la cámara: «Viaje» o «Envío». */
  corto: string;
  /** «$ 3.500». */
  precio: string;
};

/** Adónde lleva tocar la isla: la pestaña Viajes. */
const DIRECCION_DE_VIAJES = 'motoya://viajes';

/** El pedido que estás llevando ahora: lo aceptaste vos y todavía no terminó. */
export function viajeEnCurso(pedidos: readonly Pedido[], miId: Id | undefined): Pedido | undefined {
  if (!miId) return undefined;
  return pedidos.find((p) => p.estado === 'aceptado' && p.conductorId === miId);
}

/**
 * Qué se muestra de un pedido. La pantalla bloqueada la puede ver cualquiera,
 * así que va solo el primer nombre de quien pidió, el destino y el precio:
 * nada de apellido, DNI, teléfono ni patente.
 */
export function datosDeLaIsla(
  pedido: Pedido,
  solicitante: { nombreCompleto: string } | undefined,
): DatosDeLaIsla {
  const nombre = solicitante ? primerNombre(solicitante) : '';
  const esViaje = pedido.tipo === 'viaje';
  let titulo: string;
  if (esViaje) titulo = nombre ? `Llevás a ${nombre}` : 'Viaje en curso';
  else titulo = nombre ? `Llevás el paquete de ${nombre}` : 'Envío en curso';
  return {
    icono: esViaje ? 'motorcycle' : 'shippingbox.fill',
    titulo,
    destino: `Hasta ${pedido.destino.trim()}`,
    corto: esViaje ? 'Viaje' : 'Envío',
    precio: formatearPrecio(pedido.precioOfrecido),
  };
}

/**
 * Si este teléfono puede mostrar la isla: un iPhone con la app de prueba o la
 * de la tienda. Expo Go no trae el módulo, y sin esta pregunta la app se caería
 * al cargarlo.
 */
export function islaDisponible(): boolean {
  return Platform.OS === 'ios' && requireOptionalNativeModule('ExpoWidgets') !== null;
}

/**
 * Deja la isla como tiene que estar: con este viaje, o sin ninguno (`null`).
 * Si quedó una de antes (la app se cerró con un viaje en curso), la actualiza o
 * la termina. Es un extra: si iOS no la deja (por ejemplo, porque la persona
 * apagó las actividades en vivo en Ajustes), la app sigue igual.
 */
export async function mostrarEnLaIsla(datos: DatosDeLaIsla | null): Promise<void> {
  if (!islaDisponible()) return;
  try {
    // Se carga recién acá: importarlo en Expo Go o en Android hace caer la app.
    const { default: ViajeEnCurso } = await import('@/widgets/viaje-en-curso');
    const [actual, ...sobran] = ViajeEnCurso.getInstances();
    await Promise.all(sobran.map((actividad) => actividad.end('immediate')));
    if (!datos) await actual?.end('immediate');
    else if (actual) await actual.update(datos);
    else ViajeEnCurso.start(datos, DIRECCION_DE_VIAJES);
  } catch {
    // Sin isla no se pierde nada: el viaje sigue a la vista en la pestaña Viajes.
  }
}
