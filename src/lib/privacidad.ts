import * as Device from 'expo-device';
import { Platform } from 'react-native';

import { ErrorCuenta } from '@/lib/cuenta';
import { nacimientoISO } from '@/lib/nacimiento';
import { supabase } from '@/lib/supabase';
import { aceptarTerminos, VERSION_TERMINOS } from '@/lib/terminos';

function dispositivo() {
  return {
    modelo: Device.modelName?.trim().slice(0, 120) || 'No disponible',
    sistema: [Device.osName || Platform.OS, Device.osVersion]
      .filter(Boolean)
      .join(' ')
      .slice(0, 120),
  };
}

export async function prepararRegistro(fecha: string, email: string) {
  if (!supabase) return aceptarTerminos();
  const { data, error } = await supabase.rpc('preparar_registro', {
    correo: email,
    nacimiento: nacimientoISO(fecha),
    version_aceptada: VERSION_TERMINOS,
    ...dispositivo(),
  });
  if (error || typeof data !== 'string')
    throw new ErrorCuenta('No pudimos validar el registro. Revisá tu fecha y volvé a intentar.');
  // Solo el comprobante opaco viaja con los metadatos de Auth.
  return { ...aceptarTerminos(), comprobante: data };
}

export type Pendientes = { fecha: boolean; aceptar: boolean; version: number };

export async function consultarPrivacidad(): Promise<Pendientes> {
  const resultado = await supabase?.rpc('mi_privacidad');
  const datos = resultado?.data;
  if (
    !datos ||
    typeof datos.fecha !== 'boolean' ||
    typeof datos.aceptar !== 'boolean' ||
    !Number.isSafeInteger(datos.version)
  ) {
    throw new ErrorCuenta('No pudimos verificar tus datos. Revisá tu conexión.');
  }
  if (datos.aceptar && datos.version !== VERSION_TERMINOS)
    throw new ErrorCuenta('Actualizá MotoYa para leer y aceptar la versión vigente.');
  return datos;
}

export async function guardarPrivacidad(pendientes: Pendientes, fecha: string) {
  if (!pendientes.fecha && !pendientes.aceptar) return;
  const resultado = await supabase?.rpc('completar_privacidad', {
    nacimiento: pendientes.fecha ? nacimientoISO(fecha) : null,
    version_aceptada: pendientes.aceptar ? VERSION_TERMINOS : null,
    ...dispositivo(),
  });
  if (!resultado || resultado.error)
    throw new ErrorCuenta('No pudimos guardar tus datos. Revisá la fecha y tu conexión.');
}
