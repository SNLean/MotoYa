import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from '@jest/globals';

import { filaAPerfilPublico } from '@/lib/datos/perfiles-publicos';

describe('perfiles públicos de Supabase', () => {
  it('traduce la fila al perfil público', () => {
    expect(
      filaAPerfilPublico({
        id: 'a',
        nombre_completo: 'Ana López',
        ciudad: null,
        bio: 'Enduro',
        moto_marca: 'Honda',
        moto_modelo: 'XR 150L',
        moto_anio: 2021,
      }),
    ).toEqual({
      id: 'a',
      nombreCompleto: 'Ana López',
      ciudad: undefined,
      bio: 'Enduro',
      moto: { marca: 'Honda', modelo: 'XR 150L', anio: 2021 },
    });
  });

  it('sin moto completa, sin moto', () => {
    const fila = {
      id: 'b',
      nombre_completo: 'Beto',
      ciudad: 'CABA',
      bio: null,
      moto_marca: null,
      moto_modelo: null,
      moto_anio: null,
    };
    expect(filaAPerfilPublico(fila).moto).toBeNull();
  });

  it('la tabla y la consulta no tienen datos privados', () => {
    const privados = /\b(dni|telefono|email|patente|moto_patente|terminos_\w+)\b/;
    const esquema = readFileSync(
      join(__dirname, '../../../../supabase/schemas/perfiles_publicos.sql'),
      'utf8',
    );
    const tabla = esquema.slice(esquema.indexOf('create table'), esquema.indexOf(');'));
    expect(tabla).not.toMatch(privados);
    const codigo = readFileSync(join(__dirname, '../perfiles-publicos.ts'), 'utf8');
    const columnas = codigo.match(/const COLUMNAS = '([^']+)'/)?.[1];
    expect(columnas).toBeDefined();
    expect(columnas).not.toMatch(privados);
  });
});
