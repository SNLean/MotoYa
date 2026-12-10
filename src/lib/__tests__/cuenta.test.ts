import { describe, expect, it } from '@jest/globals';
import { AuthApiError, type User } from '@supabase/supabase-js';

import {
  datosDeRegistro,
  ErrorCuenta,
  errorDeRecuperacion,
  nombreDeLaCuenta,
  traducir,
} from '@/lib/cuenta';

const usuario = (metadatos: Record<string, unknown>) =>
  ({ id: 'u1', email: 'ana@gmail.com', user_metadata: metadatos }) as unknown as User;

describe('datos guardados con la cuenta', () => {
  const registro = {
    nombreCompleto: 'Ana López',
    dni: '35123456',
    telefono: '1123456789',
    moto: null,
    terminos: { version: 1, aceptadosEn: '2026-12-10T15:30:00.000Z' },
  };

  it('lee los datos del registro con mail y contraseña', () => {
    expect(datosDeRegistro(usuario({ registro }))).toEqual(registro);
  });

  it('sin la aceptación de la política y los términos, el registro no vale', () => {
    const { terminos: _terminos, ...sinTerminos } = registro;
    expect(datosDeRegistro(usuario({ registro: sinTerminos }))).toBeNull();
    expect(
      datosDeRegistro(usuario({ registro: { ...registro, terminos: { version: 0 } } })),
    ).toBeNull();
  });

  it('una cuenta de Google no trae datos de registro', () => {
    expect(datosDeRegistro(usuario({ full_name: 'Ana López' }))).toBeNull();
    expect(datosDeRegistro(usuario({ registro: { nombreCompleto: 'Ana' } }))).toBeNull();
  });

  it('usa el nombre de Google como sugerencia', () => {
    expect(nombreDeLaCuenta(usuario({ full_name: 'Ana López' }))).toBe('Ana López');
    expect(nombreDeLaCuenta(usuario({ name: 'Ana' }))).toBe('Ana');
    expect(nombreDeLaCuenta(usuario({}))).toBe('');
  });
});

const errorDeSupabase = (codigo: string) => new AuthApiError('error', 400, codigo);

describe('recuperar la contraseña', () => {
  it('pedir el mail responde lo mismo exista o no la cuenta', () => {
    expect(errorDeRecuperacion(null)).toBeNull();
    // Supabase solo frena por mails repetidos a cuentas que existen: no tiene que notarse.
    expect(errorDeRecuperacion(errorDeSupabase('over_email_send_rate_limit'))).toBeNull();
  });

  it('avisa los errores que no dicen nada de la cuenta', () => {
    const demasiados = errorDeRecuperacion(errorDeSupabase('over_request_rate_limit'));
    expect(demasiados).toBeInstanceOf(ErrorCuenta);
    expect(demasiados?.message).toBe(
      'Hubo demasiados intentos. Esperá unos minutos y probá de nuevo.',
    );
    expect(errorDeRecuperacion(errorDeSupabase('email_address_invalid'))?.message).toBe(
      'Revisá el mail: no parece válido.',
    );
  });

  it('traduce los errores al elegir la contraseña nueva', () => {
    expect(traducir(errorDeSupabase('same_password')).message).toBe(
      'La contraseña nueva tiene que ser distinta de la anterior.',
    );
    expect(traducir(errorDeSupabase('weak_password')).message).toBe(
      'La contraseña es muy fácil de adivinar. Probá con otra.',
    );
    expect(traducir(errorDeSupabase('session_not_found')).message).toBe(
      'Se cerró la sesión. Pedí un enlace nuevo.',
    );
    expect(traducir(errorDeSupabase('reauthentication_needed')).message).toBe(
      'Por seguridad, pedí un enlace nuevo para cambiar la contraseña.',
    );
  });

  it('avisa si el enlace se abrió en otro dispositivo', () => {
    expect(traducir(errorDeSupabase('pkce_code_verifier_not_found')).message).toBe(
      'El enlace venció o se abrió en otro dispositivo. Ingresá de nuevo.',
    );
  });

  it('cualquier otro error se muestra como un problema de conexión', () => {
    expect(traducir(errorDeSupabase('unexpected_failure')).message).toBe(
      'No pudimos conectarnos. Revisá tu conexión y probá de nuevo.',
    );
  });
});
