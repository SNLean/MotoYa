import { describe, expect, it } from '@jest/globals';

import { amigosDe, filaASolicitud } from '@/lib/datos/amistades';
import { ErrorDatos, mensajeDeError } from '@/lib/datos/error';

describe('amistades de Supabase', () => {
  it('de cada amistad, se queda con la otra persona', () => {
    const filas = [
      { persona_a: 'a', persona_b: 'yo' },
      { persona_a: 'yo', persona_b: 'z' },
    ];
    expect(amigosDe('yo', filas)).toEqual(['a', 'z']);
  });

  it('traduce la fila de una solicitud', () => {
    expect(
      filaASolicitud({ id: 's1', de_id: 'a', para_id: 'b', creada_en: '2026-12-10T00:00:00Z' }),
    ).toEqual({ id: 's1', deId: 'a', paraId: 'b', creadaEn: '2026-12-10T00:00:00Z' });
  });
});

describe('mensajes de error', () => {
  it('muestra el mensaje de un error de datos', () => {
    expect(mensajeDeError(new ErrorDatos('Ya son amigos.'))).toBe('Ya son amigos.');
  });

  it('no muestra el texto de un error cualquiera', () => {
    expect(mensajeDeError(new Error('TypeError: fetch failed'))).toBe(
      'Algo salió mal. Probá de nuevo.',
    );
  });
});
