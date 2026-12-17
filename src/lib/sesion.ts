/**
 * Estado de la sesión de Supabase y su perfil. Decide qué parte de la app se
 * ve: la bienvenida, "completá tu perfil" (por ejemplo después de entrar con
 * Google por primera vez), "elegí una contraseña nueva" (después del enlace de
 * "¿Olvidaste tu contraseña?"), "poné el código del mail" (cada sesión nueva,
 * decisión docs/decisiones/0029) o la app. No se guarda en el teléfono: Supabase
 * ya recuerda la sesión por su cuenta.
 */
import type { Session } from '@supabase/supabase-js';
import { create } from 'zustand';

import {
  borrarDatosDeRegistro,
  cambiarContrasena,
  cargarPerfil,
  crearPerfil,
  datosDeRegistro,
  ErrorCuenta,
  nombreDeLaCuenta,
} from '@/lib/cuenta';
import { sesionVerificada } from '@/lib/codigo-de-ingreso';
import { consultarPrivacidad } from '@/lib/privacidad';
import { supabase } from '@/lib/supabase';
import { useAppStore } from '@/store/app-store';

export type EstadoSesion =
  | { tipo: 'cargando' }
  | { tipo: 'sin-sesion' }
  | { tipo: 'desactivada'; email: string; limite: number }
  /** Hay cuenta pero falta el perfil (DNI, teléfono, moto). */
  | {
      tipo: 'completar-perfil';
      email: string;
      nombreSugerido: string;
      error?: string;
    }
  /** Se entró con el enlace para recuperar la contraseña: falta elegir la nueva. */
  | { tipo: 'nueva-contrasena' }
  /** Falta el código que llega por mail: hasta ponerlo, la base no deja ver nada. */
  | { tipo: 'verificar-codigo'; email: string }
  | { tipo: 'error'; mensaje: string }
  | { tipo: 'lista' };

export const useSesion = create<{ estado: EstadoSesion }>(() => ({
  estado: { tipo: 'cargando' },
}));

const fijar = (estado: EstadoSesion) => useSesion.setState({ estado });

/** La sesión viene del enlace para recuperar la contraseña y todavía no se eligió la nueva. */
let recuperando = false;

// Supabase avisa `PASSWORD_RECOVERY` cuando canjea el código de ese enlace. En
// la web lo canjea apenas arranca, antes de que `seguirSesion` empiece (espera
// a que se lean los datos del teléfono), así que el aviso se escucha desde que
// se carga este archivo para no perderlo.
supabase?.auth.onAuthStateChange((evento) => {
  if (evento === 'PASSWORD_RECOVERY') recuperando = true;
});

/** Empieza a seguir la sesión de Supabase. Devuelve la función para dejar de seguirla. */
export function seguirSesion(): () => void {
  if (!supabase) return () => {};
  const { data } = supabase.auth.onAuthStateChange((evento, sesion) => {
    // Renovar el token no cambia quién está adentro.
    if (evento === 'TOKEN_REFRESHED') return;
    // Supabase pide no esperar otras llamadas dentro de este aviso.
    setTimeout(() => void procesar(sesion), 0);
  });
  return () => data.subscription.unsubscribe();
}

/** Vuelve a cargar el perfil de la sesión actual (después de un error). */
export async function reintentarSesion(): Promise<void> {
  if (!supabase) return;
  fijar({ tipo: 'cargando' });
  const { data } = await supabase.auth.getSession();
  await procesar(data.session);
}

let ultimaVersion = 0;

/** Al cancelar la recuperación o confirmar la baja, el acceso termina en este dispositivo. */
export async function salirDeCuentaInactiva(): Promise<void> {
  const version = ++ultimaVersion;
  recuperando = false;
  fijar({ tipo: 'cargando' });
  useAppStore.getState().cerrarSesion();
  try {
    const resultado = await supabase?.auth.signOut({ scope: 'local' });
    if (resultado?.error) throw resultado.error;
    if (version === ultimaVersion) fijar({ tipo: 'sin-sesion' });
  } catch {
    if (version === ultimaVersion) {
      fijar({ tipo: 'error', mensaje: 'No pudimos cerrar la sesión. Volvé a intentarlo.' });
    }
  }
}

async function procesar(sesion: Session | null): Promise<void> {
  const version = ++ultimaVersion;
  const vigente = () => version === ultimaVersion;
  const tienda = useAppStore.getState();

  if (!sesion) {
    recuperando = false;
    tienda.cerrarSesion();
    fijar({ tipo: 'sin-sesion' });
    return;
  }

  // Con la sesión del enlace no se entra a la app hasta elegir la contraseña nueva.
  if (recuperando) {
    fijar({ tipo: 'nueva-contrasena' });
    return;
  }

  const usuario = sesion.user;
  let accesoVerificado = false;
  try {
    if (!supabase) return;
    const { data: limite, error } = await supabase.rpc('estado_de_cuenta');
    if (!vigente()) return;
    if (
      error ||
      (limite !== null && (typeof limite !== 'string' || !Number.isFinite(Date.parse(limite))))
    ) {
      throw new ErrorCuenta('No pudimos comprobar el estado de tu cuenta. Probá de nuevo.');
    }
    if (limite !== null) {
      tienda.cerrarSesion();
      fijar({ tipo: 'desactivada', email: usuario.email ?? '', limite: Date.parse(limite) });
      return;
    }

    // Antes del perfil: sin el código del mail la base no lo deja leer ni crear.
    const verificada = await sesionVerificada();
    if (!vigente()) return;
    if (!verificada) {
      fijar({ tipo: 'verificar-codigo', email: usuario.email ?? '' });
      return;
    }

    accesoVerificado = true;
    let perfil = await cargarPerfil(usuario);
    const registro = perfil ? null : datosDeRegistro(usuario);
    if (!perfil && registro) {
      // Un alta iniciada antes de exigir edad todavía no puede crear el perfil.
      const pendientes = await consultarPrivacidad();
      if (!vigente()) return;
      if (!pendientes.fecha && !pendientes.aceptar) perfil = await crearPerfil(usuario, registro);
    }
    if (!vigente()) return;
    if (perfil) {
      tienda.iniciarSesion(perfil);
      fijar({ tipo: 'lista' });
      // Con el perfil creado, el DNI y el teléfono ya no hacen falta en la cuenta.
      void borrarDatosDeRegistro(usuario);
    } else {
      fijar({
        tipo: 'completar-perfil',
        email: usuario.email ?? '',
        nombreSugerido: registro?.nombreCompleto ?? nombreDeLaCuenta(usuario),
      });
    }
  } catch (error) {
    if (!vigente()) return;
    const mensaje = error instanceof ErrorCuenta ? error.message : 'Algo salió mal.';
    // Sin conexión, si el perfil ya estaba en el teléfono se sigue usando.
    if (accesoVerificado && useAppStore.getState().yo?.id === usuario.id) {
      fijar({ tipo: 'lista' });
      return;
    }
    const registro = datosDeRegistro(usuario);
    const dniRepetido = error instanceof ErrorCuenta && error.motivo === 'dni-repetido';
    fijar(
      registro && dniRepetido
        ? // Por ejemplo, el DNI ya está en otra cuenta: se corrige en "completá tu perfil".
          {
            tipo: 'completar-perfil',
            email: usuario.email ?? '',
            nombreSugerido: registro.nombreCompleto,
            error: mensaje,
          }
        : { tipo: 'error', mensaje },
    );
  }
}

/** Con el código del mail puesto, sigue: carga el perfil y entra a la app (o a completarlo). */
export async function seguirDespuesDelCodigo(): Promise<void> {
  if (!supabase) return;
  const { data } = await supabase.auth.getSession();
  await procesar(data.session);
}

/** Guarda el perfil desde "completá tu perfil" y entra a la app. */
export async function completarPerfil(datos: Parameters<typeof crearPerfil>[1]): Promise<void> {
  if (!supabase) return;
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new ErrorCuenta('Se cerró la sesión. Ingresá de nuevo.');
  const perfil = await crearPerfil(data.user, datos);
  useAppStore.getState().iniciarSesion(perfil);
  fijar({ tipo: 'lista' });
  void borrarDatosDeRegistro(data.user);
}

/**
 * Guarda la contraseña nueva después del enlace de recuperación y entra a la
 * app (o a "completá tu perfil", si a la cuenta todavía le falta).
 */
export async function elegirContrasenaNueva(contrasena: string): Promise<void> {
  if (!supabase) return;
  await cambiarContrasena(contrasena);
  recuperando = false;
  const { data } = await supabase.auth.getSession();
  await procesar(data.session);
}
