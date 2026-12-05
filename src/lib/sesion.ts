/**
 * Estado de la sesión de Supabase y su perfil. Decide qué parte de la app se
 * ve: la bienvenida, "completá tu perfil" (por ejemplo después de entrar con
 * Google por primera vez) o la app. No se guarda en el teléfono: Supabase ya
 * recuerda la sesión por su cuenta.
 */
import type { Session } from '@supabase/supabase-js';
import { create } from 'zustand';

import {
  cargarPerfil,
  crearPerfil,
  datosDeRegistro,
  ErrorCuenta,
  nombreDeLaCuenta,
} from '@/lib/cuenta';
import { supabase } from '@/lib/supabase';
import { useAppStore } from '@/store/app-store';

export type EstadoSesion =
  | { tipo: 'cargando' }
  | { tipo: 'sin-sesion' }
  /** Hay cuenta pero falta el perfil (DNI, teléfono, moto). */
  | {
      tipo: 'completar-perfil';
      email: string;
      nombreSugerido: string;
      error?: string;
    }
  | { tipo: 'error'; mensaje: string }
  | { tipo: 'lista' };

export const useSesion = create<{ estado: EstadoSesion }>(() => ({
  estado: { tipo: 'cargando' },
}));

const fijar = (estado: EstadoSesion) => useSesion.setState({ estado });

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

async function procesar(sesion: Session | null): Promise<void> {
  const version = ++ultimaVersion;
  const vigente = () => version === ultimaVersion;
  const tienda = useAppStore.getState();

  if (!sesion) {
    tienda.cerrarSesion();
    fijar({ tipo: 'sin-sesion' });
    return;
  }

  const usuario = sesion.user;
  try {
    let perfil = await cargarPerfil(usuario);
    const registro = perfil ? null : datosDeRegistro(usuario);
    if (!perfil && registro) perfil = await crearPerfil(usuario, registro);
    if (!vigente()) return;
    if (perfil) {
      tienda.iniciarSesion(perfil);
      fijar({ tipo: 'lista' });
    } else {
      fijar({
        tipo: 'completar-perfil',
        email: usuario.email ?? '',
        nombreSugerido: nombreDeLaCuenta(usuario),
      });
    }
  } catch (error) {
    if (!vigente()) return;
    const mensaje = error instanceof ErrorCuenta ? error.message : 'Algo salió mal.';
    // Sin conexión, si el perfil ya estaba en el teléfono se sigue usando.
    if (useAppStore.getState().yo?.id === usuario.id) {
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

/** Guarda el perfil desde "completá tu perfil" y entra a la app. */
export async function completarPerfil(datos: Parameters<typeof crearPerfil>[1]): Promise<void> {
  if (!supabase) return;
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new ErrorCuenta('Se cerró la sesión. Ingresá de nuevo.');
  const perfil = await crearPerfil(data.user, datos);
  useAppStore.getState().iniciarSesion(perfil);
  fijar({ tipo: 'lista' });
}
