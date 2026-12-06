import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

import { crearToqueLargo } from '@/lib/toque-largo';

describe('crearToqueLargo', () => {
  let avisos = 0;
  const nuevo = () => crearToqueLargo({ onToqueLargo: () => (avisos += 1) });

  beforeEach(() => {
    avisos = 0;
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('avisa a los 500 ms sin moverse', () => {
    const toque = nuevo();
    toque.empezar(100, 100, 1);
    jest.advanceTimersByTime(499);
    expect(avisos).toBe(0);
    jest.advanceTimersByTime(1);
    expect(avisos).toBe(1);
  });

  it('no avisa si se suelta antes', () => {
    const toque = nuevo();
    toque.empezar(100, 100, 1);
    jest.advanceTimersByTime(300);
    toque.terminar();
    jest.advanceTimersByTime(1000);
    expect(avisos).toBe(0);
  });

  it('no avisa si el dedo se mueve más de 10 px', () => {
    const quieto = nuevo();
    quieto.empezar(100, 100, 1);
    quieto.mover(110, 100, 1);
    jest.advanceTimersByTime(500);
    expect(avisos).toBe(1);

    const movido = nuevo();
    movido.empezar(100, 100, 1);
    movido.mover(111, 100, 1);
    jest.advanceTimersByTime(500);
    expect(avisos).toBe(1);
  });

  it('no avisa con dos dedos', () => {
    const pellizco = nuevo();
    pellizco.empezar(100, 100, 2);
    jest.advanceTimersByTime(1000);
    expect(avisos).toBe(0);

    const segundoDedo = nuevo();
    segundoDedo.empezar(100, 100, 1);
    segundoDedo.mover(100, 100, 2);
    jest.advanceTimersByTime(1000);
    expect(avisos).toBe(0);
  });

  it('avisa una sola vez por toque', () => {
    const toque = nuevo();
    toque.empezar(100, 100, 1);
    jest.advanceTimersByTime(500);
    toque.mover(101, 100, 1);
    jest.advanceTimersByTime(2000);
    toque.terminar();
    expect(avisos).toBe(1);
  });
});
