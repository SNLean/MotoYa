import { FunctionsHttpError } from '@supabase/supabase-js';

import { ErrorDelCodigo, mensajeDeEnvio, mensajeDelCodigo } from '@/lib/codigo-de-ingreso';
import { supabase } from '@/lib/supabase';

export type AccionDeCuenta = 'desactivar' | 'eliminar' | 'recuperar';

/** Sin código solo pide el mail. La confirmación corresponde a esa misma acción. */
export async function gestionarCuenta(accion: AccionDeCuenta, email: string, codigo?: string) {
  if (!supabase || !email) throw new ErrorDelCodigo('Volvé a ingresar para confirmar tu mail.');
  const { data, error } = await supabase.functions.invoke('gestion-cuenta', {
    method: 'POST',
    body: codigo === undefined ? { accion, email } : { accion, email, codigo },
  });
  if (!error && data?.ok === true) return;

  const respuesta: Response | undefined =
    error instanceof FunctionsHttpError ? error.context : undefined;
  const cuerpo = respuesta ? await respuesta.json().catch(() => null) : data;
  if (codigo === undefined || respuesta?.status === 401) {
    throw new ErrorDelCodigo(mensajeDeEnvio(respuesta?.status ?? null, cuerpo));
  }
  switch (cuerpo?.error) {
    case 'incorrecto':
    case 'vencido':
    case 'sin-intentos':
    case 'sin-codigo':
      throw new ErrorDelCodigo(mensajeDelCodigo(cuerpo.error));
    default:
      throw new ErrorDelCodigo(
        'No pudimos confirmar la operación. Revisá el código y tu conexión.',
      );
  }
}
