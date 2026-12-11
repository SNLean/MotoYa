import { describe, expect, it } from '@jest/globals';

import { armarMail, sesionDelToken } from '../mail';

describe('sesionDelToken', () => {
  it('lee el session_id del token', () => {
    const id = '0f8fad5b-d9cb-469f-a165-70867728950e';
    expect(sesionDelToken({ sub: 'x', session_id: id })).toBe(id);
  });

  it('da null si falta o no es un uuid', () => {
    expect(sesionDelToken(null)).toBeNull();
    expect(sesionDelToken({})).toBeNull();
    expect(sesionDelToken({ session_id: 'cualquiera' })).toBeNull();
    expect(sesionDelToken({ session_id: 123 })).toBeNull();
  });
});

describe('armarMail', () => {
  it('pone el código en el asunto, el texto y el html, y dice cuándo vence', () => {
    const mail = armarMail('042317');
    expect(mail.asunto).toContain('042317');
    expect(mail.texto).toContain('042317');
    expect(mail.html).toContain('042317');
    expect(mail.texto).toContain('10 minutos');
  });

  it('dice a dónde escribir por los datos personales (Ley 25.326)', () => {
    expect(armarMail('123456').texto).toContain('privacidad@motosargentina.com');
  });

  it('no lleva enlaces', () => {
    expect(armarMail('123456').html).not.toMatch(/<a\s|https?:/);
  });

  it('rechaza lo que no sean 6 cifras', () => {
    expect(() => armarMail('12345')).toThrow();
    expect(() => armarMail('<b>1234')).toThrow();
  });
});
