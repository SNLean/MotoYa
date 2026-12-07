import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

import { crearClicSimple } from '@/lib/clic-simple';

describe('crearClicSimple', () => {
  let avisos: string[] = [];
  const nuevo = () => crearClicSimple<string>({ onClicSimple: (dato) => avisos.push(dato) });

  beforeEach(() => {
    avisos = [];
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('avisa un clic a los 300 ms, con su dato', () => {
    const clic = nuevo();
    clic.clic('Obelisco', 1);
    jest.advanceTimersByTime(299);
    expect(avisos).toEqual([]);
    jest.advanceTimersByTime(1);
    expect(avisos).toEqual(['Obelisco']);
  });

  it('un doble clic no avisa: es para acercar el mapa', () => {
    const clic = nuevo();
    clic.clic('Obelisco', 1);
    jest.advanceTimersByTime(200);
    clic.clic('Obelisco', 2);
    jest.advanceTimersByTime(1000);
    expect(avisos).toEqual([]);
  });

  it('dos clics simples seguidos avisan los dos', () => {
    const clic = nuevo();
    clic.clic('Obelisco', 1);
    jest.advanceTimersByTime(100);
    clic.clic('Congreso', 1);
    jest.advanceTimersByTime(300);
    expect(avisos).toEqual(['Obelisco', 'Congreso']);
  });

  it('cancelar descarta el clic que esperaba', () => {
    const clic = nuevo();
    clic.clic('Obelisco', 1);
    clic.cancelar();
    jest.advanceTimersByTime(1000);
    expect(avisos).toEqual([]);
  });
});
