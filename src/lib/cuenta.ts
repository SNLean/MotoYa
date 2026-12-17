/**
 * Cuenta de la persona: crear cuenta, ingresar (mail y contraseña o Google),
 * recuperar la contraseña, cerrar sesión y guardar el perfil en Supabase. Sin
 * Supabase configurado (modo de prueba) el perfil se guarda solo en el teléfono.
 */
import type { AuthError, User } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';

import { olvidarDireccionesFirmadas } from '@/lib/datos/market';
import { borrarFotosGuardadas } from '@/lib/fotos-del-telefono';
import { supabase } from '@/lib/supabase';
import { leerAceptacion } from '@/lib/terminos';
import { useAppStore, type DatosRegistro } from '@/store/app-store';
import type { MiPerfil, Moto } from '@/types/models';

/** Error con un mensaje listo para mostrar en pantalla. */
export class ErrorCuenta extends Error {
  constructor(
    mensaje: string,
    readonly motivo?: 'dni-repetido',
  ) {
    super(mensaje);
  }
}

/** Datos del registro que viajan con la cuenta hasta que se crea el perfil. */
export type DatosPerfil = Omit<DatosRegistro, 'email'>;

/** Fila de la tabla `perfiles` (ver `supabase/schemas/perfiles.sql`). */
type FilaPerfil = {
  id: string;
  nombre_completo: string;
  dni: string;
  telefono: string;
  moto_marca: string | null;
  moto_modelo: string | null;
  moto_anio: number | null;
  moto_patente: string | null;
  ciudad: string | null;
  bio: string | null;
  creado_en: string;
  /** `null` solo en perfiles creados antes de pedir el consentimiento. */
  terminos_version: number | null;
  terminos_aceptados_en: string | null;
};

const CODIGO_DNI_REPETIDO = '23505';

/**
 * Para qué vuelve la app desde un enlace. El de recuperar la contraseña lo
 * marca, así la pantalla de regreso sabe qué explicar si el enlace no sirve.
 */
export type TipoDeRegreso = 'recuperar';

/** Dirección a la que vuelve la app después de Google o de un enlace del mail. */
export function direccionDeRegreso(tipo?: TipoDeRegreso): string {
  return Linking.createURL('auth-callback', tipo ? { queryParams: { tipo } } : undefined);
}

function requerirSupabase() {
  if (!supabase) throw new ErrorCuenta('Falta configurar Supabase para usar cuentas.');
  return supabase;
}

export async function crearCuenta(
  datos: DatosRegistro & { contrasena: string },
): Promise<'lista' | 'confirmar-mail'> {
  const { contrasena, email, ...perfil } = datos;
  if (!supabase) {
    useAppStore.getState().registrar({ ...perfil, email });
    return 'lista';
  }
  const registro: DatosPerfil = perfil;
  const { data, error } = await supabase.auth.signUp({
    email,
    password: contrasena,
    // El perfil se crea al primer ingreso (ver `sesion.ts`), con estos datos.
    options: { data: { registro }, emailRedirectTo: direccionDeRegreso() },
  });
  if (error) throw traducir(error);
  return data.session ? 'lista' : 'confirmar-mail';
}

export async function ingresar(email: string, contrasena: string): Promise<void> {
  const { error } = await requerirSupabase().auth.signInWithPassword({
    email,
    password: contrasena,
  });
  if (error) throw traducir(error);
}

/** Devuelve `false` si la persona cerró la ventana de Google sin ingresar. */
export async function ingresarConGoogle(): Promise<boolean> {
  const cliente = requerirSupabase();
  const redirectTo = direccionDeRegreso();

  if (Platform.OS === 'web') {
    // En la web se va a Google y se vuelve a la app con un código en la dirección.
    const { error } = await cliente.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo },
    });
    if (error) throw traducir(error);
    return true;
  }

  const { data, error } = await cliente.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo, skipBrowserRedirect: true },
  });
  if (error) throw traducir(error);

  const resultado = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (resultado.type !== 'success') return false;

  const { queryParams } = Linking.parse(resultado.url);
  if (queryParams?.error) {
    throw new ErrorCuenta('Google no confirmó el ingreso. Probá de nuevo.');
  }
  const codigo = queryParams?.code;
  if (typeof codigo !== 'string') throw new ErrorCuenta('Google no devolvió el ingreso.');
  await canjearCodigo(codigo);
  return true;
}

const canjesEnCurso = new Map<string, Promise<void>>();

/**
 * Cambia el código que devuelven Google o el mail de confirmación por una
 * sesión. El mismo código puede llegar dos veces (por la ventana de Google y
 * por el enlace que abre la app), así que se canjea una sola vez.
 */
export function canjearCodigo(codigo: string): Promise<void> {
  const enCurso = canjesEnCurso.get(codigo);
  if (enCurso) return enCurso;
  const canje = (async () => {
    const cliente = requerirSupabase();
    const { error } = await cliente.auth.exchangeCodeForSession(codigo);
    if (!error) return;
    const { data } = await cliente.auth.getSession();
    if (!data.session) throw traducir(error);
  })();
  canjesEnCurso.set(codigo, canje);
  return canje;
}

/**
 * Manda el mail para elegir una contraseña nueva. Responde
 * igual exista o no una cuenta con ese mail (ver `errorDeRecuperacion`).
 */
export async function pedirRecuperacion(email: string): Promise<void> {
  const { error } = await requerirSupabase().auth.resetPasswordForEmail(email, {
    redirectTo: direccionDeRegreso('recuperar'),
  });
  const errorCuenta = errorDeRecuperacion(error);
  if (errorCuenta) throw errorCuenta;
}

/**
 * Qué error mostrar al pedir el mail de recuperación. Supabase contesta lo
 * mismo a un mail sin cuenta, pero frena los pedidos repetidos solo a las
 * cuentas que existen (`over_email_send_rate_limit`, el mismo código que usa
 * cuando el proyecto llega a su tope de mails). Avisarlo revelaría la cuenta,
 * así que se responde como un envío.
 */
export function errorDeRecuperacion(error: AuthError | null): ErrorCuenta | null {
  if (!error || error.code === 'over_email_send_rate_limit') return null;
  return traducir(error);
}

/** Auth emite PASSWORD_RECOVERY en el dispositivo que verifica el código. */
export async function verificarRecuperacion(email: string, token: string): Promise<void> {
  const { error } = await requerirSupabase().auth.verifyOtp({ email, token, type: 'recovery' });
  if (error) throw traducir(error);
}

/** Guarda la contraseña nueva de la sesión de recuperación. */
export async function cambiarContrasena(contrasena: string): Promise<void> {
  const { error } = await requerirSupabase().auth.updateUser({ password: contrasena });
  if (error) throw traducir(error);
}

export async function cerrarSesion(): Promise<void> {
  if (supabase) {
    const { error } = await supabase.auth.signOut();
    // Sin conexión no se puede avisar al servidor, pero igual se sale en este teléfono.
    if (error) await supabase.auth.signOut({ scope: 'local' });
  }
  useAppStore.getState().cerrarSesion();
  // Las fotos de los artículos son datos de esta cuenta: no quedan en el teléfono.
  borrarFotosGuardadas();
  olvidarDireccionesFirmadas();
}

export async function cargarPerfil(usuario: User): Promise<MiPerfil | null> {
  const { data, error } = await requerirSupabase()
    .from('perfiles')
    .select('*')
    .eq('id', usuario.id)
    .maybeSingle<FilaPerfil>();
  if (error) throw new ErrorCuenta('No pudimos cargar tu perfil. Revisá tu conexión.');
  return data ? filaAPerfil(data, usuario.email ?? '') : null;
}

/** Crea el perfil de una cuenta nueva y lo devuelve. */
export async function crearPerfil(usuario: User, datos: DatosPerfil): Promise<MiPerfil> {
  const fila: Omit<FilaPerfil, 'ciudad' | 'bio' | 'creado_en'> = {
    id: usuario.id,
    nombre_completo: datos.nombreCompleto,
    dni: datos.dni,
    telefono: datos.telefono,
    ...motoAColumnas(datos.moto),
    terminos_version: datos.terminos.version,
    terminos_aceptados_en: datos.terminos.aceptadosEn,
  };
  const { data, error } = await requerirSupabase()
    .from('perfiles')
    .insert(fila)
    .select('*')
    .single<FilaPerfil>();
  if (error) {
    if (error.code === CODIGO_DNI_REPETIDO) {
      throw new ErrorCuenta(
        'Ya hay una cuenta con ese DNI. Ingresá con esa cuenta.',
        'dni-repetido',
      );
    }
    throw new ErrorCuenta('No pudimos guardar tu perfil. Revisá tu conexión.');
  }
  return filaAPerfil(data, usuario.email ?? '');
}

export async function guardarMoto(moto: Moto | null): Promise<void> {
  const yo = useAppStore.getState().yo;
  if (!yo) return;
  if (supabase) {
    const { error } = await supabase.from('perfiles').update(motoAColumnas(moto)).eq('id', yo.id);
    if (error) throw new ErrorCuenta('No pudimos guardar tu moto. Revisá tu conexión.');
  }
  useAppStore.getState().actualizarMoto(moto);
}

/**
 * Borra de la cuenta los datos del registro (DNI, teléfono y moto) cuando el
 * perfil ya existe: en `perfiles` los protege la RLS, mientras que en los
 * metadatos de la cuenta viajan dentro del token de sesión. Si falla (por
 * ejemplo, sin conexión), se vuelve a intentar en el próximo ingreso.
 */
export async function borrarDatosDeRegistro(usuario: User): Promise<void> {
  if (!supabase || usuario.user_metadata?.registro === undefined) return;
  try {
    // `null` borra solo esa clave: el resto de los metadatos (los de Google, por ejemplo) queda.
    await supabase.auth.updateUser({ data: { registro: null } });
  } catch {
    // Queda para el próximo ingreso.
  }
}

/**
 * Lee los datos de registro guardados con la cuenta, si son válidos. Sin la
 * aceptación de la política y los términos no valen (por ejemplo, una cuenta
 * creada antes de pedirla): la persona los completa y acepta en "completá tu perfil".
 */
export function datosDeRegistro(usuario: User): DatosPerfil | null {
  const registro = usuario.user_metadata?.registro as
    (Partial<Omit<DatosPerfil, 'terminos'>> & { terminos?: unknown }) | undefined;
  const terminos = leerAceptacion(registro?.terminos);
  if (
    !registro ||
    !terminos ||
    typeof registro.nombreCompleto !== 'string' ||
    typeof registro.dni !== 'string' ||
    typeof registro.telefono !== 'string'
  ) {
    return null;
  }
  return {
    nombreCompleto: registro.nombreCompleto,
    dni: registro.dni,
    telefono: registro.telefono,
    moto: registro.moto ?? null,
    terminos,
  };
}

/** Nombre que trae la cuenta de Google, para no pedirlo de nuevo. */
export function nombreDeLaCuenta(usuario: User): string {
  const datos = usuario.user_metadata ?? {};
  const nombre = datos.full_name ?? datos.name;
  return typeof nombre === 'string' ? nombre : '';
}

function filaAPerfil(fila: FilaPerfil, email: string): MiPerfil {
  const moto: Moto | null =
    fila.moto_marca && fila.moto_modelo && fila.moto_anio && fila.moto_patente
      ? {
          marca: fila.moto_marca,
          modelo: fila.moto_modelo,
          anio: fila.moto_anio,
          patente: fila.moto_patente,
        }
      : null;
  return {
    id: fila.id,
    nombreCompleto: fila.nombre_completo,
    dni: fila.dni,
    telefono: fila.telefono,
    email,
    ciudad: fila.ciudad ?? undefined,
    bio: fila.bio ?? undefined,
    moto,
    creadoEn: fila.creado_en,
    terminos:
      fila.terminos_version !== null && fila.terminos_aceptados_en !== null
        ? { version: fila.terminos_version, aceptadosEn: fila.terminos_aceptados_en }
        : null,
  };
}

function motoAColumnas(moto: Moto | null) {
  return {
    moto_marca: moto?.marca ?? null,
    moto_modelo: moto?.modelo ?? null,
    moto_anio: moto?.anio ?? null,
    moto_patente: moto?.patente ?? null,
  };
}

/** Pasa un error de Supabase a un mensaje en español para la pantalla. */
export function traducir(error: AuthError): ErrorCuenta {
  switch (error.code) {
    case 'invalid_credentials':
      return new ErrorCuenta('El mail o la contraseña no son correctos.');
    case 'email_not_confirmed':
      return new ErrorCuenta('Todavía no confirmaste tu mail. Buscá el enlace en tu correo.');
    case 'user_already_exists':
    case 'email_exists':
      return new ErrorCuenta('Ya hay una cuenta con ese mail. Probá ingresar.');
    case 'weak_password':
      return new ErrorCuenta('La contraseña es muy fácil de adivinar. Probá con otra.');
    case 'same_password':
      return new ErrorCuenta('La contraseña nueva tiene que ser distinta de la anterior.');
    case 'reauthentication_needed':
      return new ErrorCuenta('Por seguridad, pedí un código nuevo para cambiar la contraseña.');
    case 'otp_expired':
      return new ErrorCuenta('El código no es válido o venció. Revisalo o pedí otro.');
    case 'session_not_found':
    case 'session_expired':
      return new ErrorCuenta('Se cerró la sesión. Volvé a ingresar.');
    case 'email_address_invalid':
      return new ErrorCuenta('Revisá el mail: no parece válido.');
    case 'over_email_send_rate_limit':
    case 'over_request_rate_limit':
      return new ErrorCuenta('Hubo demasiados intentos. Esperá unos minutos y probá de nuevo.');
    case 'signup_disabled':
    case 'email_provider_disabled':
      return new ErrorCuenta('Por ahora no se pueden crear cuentas nuevas.');
    case 'provider_disabled':
      return new ErrorCuenta('El ingreso con Google todavía no está habilitado.');
    case 'flow_state_expired':
    case 'flow_state_not_found':
    case 'bad_code_verifier':
    case 'pkce_code_verifier_not_found':
      return new ErrorCuenta('El enlace venció o se abrió en otro dispositivo. Ingresá de nuevo.');
    default:
      return new ErrorCuenta('No pudimos conectarnos. Revisá tu conexión y probá de nuevo.');
  }
}
