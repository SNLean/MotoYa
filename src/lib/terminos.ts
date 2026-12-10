/**
 * Consentimiento a la política de privacidad y a los términos y condiciones
 * (Ley 25.326, arts. 5 y 6). Al crear la cuenta se guarda qué versión aceptó
 * la persona y cuándo. Los textos están en la página: `sitio/privacidad/` y
 * `sitio/terminos/` (se arman desde `sitio-fuente/`).
 */
import type { AceptacionTerminos } from '@/types/models';

/**
 * Versión vigente de la política de privacidad y de los términos (las dos van
 * juntas). Si cambia algo importante en las páginas, se sube acá y en
 * `sitio-fuente/paginas/` a la vez: una prueba controla que coincidan.
 */
export const VERSION_TERMINOS = 1;

export const URL_PRIVACIDAD = 'https://motosargentina.com/privacidad/';
export const URL_TERMINOS = 'https://motosargentina.com/terminos/';

/** La aceptación de la versión vigente, en este momento. */
export function aceptarTerminos(ahora: Date = new Date()): AceptacionTerminos {
  return { version: VERSION_TERMINOS, aceptadosEn: ahora.toISOString() };
}

/**
 * Lee una aceptación guardada en otro lado (por ejemplo, en los metadatos de
 * la cuenta mientras se confirma el mail). Devuelve `null` si no es válida.
 */
export function leerAceptacion(valor: unknown): AceptacionTerminos | null {
  if (typeof valor !== 'object' || valor === null) return null;
  const { version, aceptadosEn } = valor as Partial<Record<keyof AceptacionTerminos, unknown>>;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) return null;
  if (typeof aceptadosEn !== 'string' || Number.isNaN(Date.parse(aceptadosEn))) return null;
  return { version, aceptadosEn: new Date(aceptadosEn).toISOString() };
}

/** Mensaje si se quiere crear la cuenta sin marcar la casilla. */
export function validarAceptacion(aceptada: boolean): string | null {
  return aceptada
    ? null
    : 'Para crear tu cuenta tenés que aceptar la política de privacidad y los términos.';
}
