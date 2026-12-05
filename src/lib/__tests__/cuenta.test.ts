import { describe, expect, it } from '@jest/globals';
import type { User } from '@supabase/supabase-js';

import { datosDeRegistro, nombreDeLaCuenta } from '@/lib/cuenta';

const usuario = (metadatos: Record<string, unknown>) =>
  ({ id: 'u1', email: 'ana@gmail.com', user_metadata: metadatos }) as unknown as User;

describe('datos guardados con la cuenta', () => {
  it('lee los datos del registro con mail y contraseña', () => {
    const registro = {
      nombreCompleto: 'Ana López',
      dni: '35123456',
      telefono: '1123456789',
      moto: null,
    };
    expect(datosDeRegistro(usuario({ registro }))).toEqual(registro);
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
