/** Formatos de presentación (Argentina). */

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

/** 1350000 → "$ 1.350.000" */
export function formatearPrecio(pesos: number): string {
  return `$ ${separarMiles(Math.round(pesos))}`;
}

/** "35123456" → "35.123.456" */
export function formatearDni(dni: string): string {
  return separarMiles(Number(dni));
}

/** "A123BCD" → "A 123 BCD", "123ABC" → "123 ABC" */
export function formatearPatente(patente: string): string {
  if (/^[A-Z]\d{3}[A-Z]{3}$/.test(patente)) {
    return `${patente[0]} ${patente.slice(1, 4)} ${patente.slice(4)}`;
  }
  if (/^\d{3}[A-Z]{3}$/.test(patente)) {
    return `${patente.slice(0, 3)} ${patente.slice(3)}`;
  }
  return patente;
}

/** "Honda XR 150L (2021)" */
export function describirMoto(moto: { marca: string; modelo: string; anio: number }): string {
  return `${moto.marca} ${moto.modelo} (${moto.anio})`;
}

export function nombreCompleto(persona: { nombre: string; apellido: string }): string {
  return `${persona.nombre} ${persona.apellido}`;
}

export function iniciales(persona: { nombre: string; apellido: string }): string {
  return `${persona.nombre.trim().charAt(0)}${persona.apellido.trim().charAt(0)}`.toUpperCase();
}

/** "recién", "hace 5 min", "hace 3 h", "hace 2 d" o "4 dic". */
export function tiempoRelativo(fechaIso: string, ahora: number = Date.now()): string {
  const fecha = new Date(fechaIso);
  const segundos = Math.max(0, Math.floor((ahora - fecha.getTime()) / 1000));
  if (segundos < 60) return 'recién';
  const minutos = Math.floor(segundos / 60);
  if (minutos < 60) return `hace ${minutos} min`;
  const horas = Math.floor(minutos / 60);
  if (horas < 24) return `hace ${horas} h`;
  const dias = Math.floor(horas / 24);
  if (dias < 7) return `hace ${dias} d`;
  return `${fecha.getDate()} ${MESES[fecha.getMonth()]}`;
}

function separarMiles(numero: number): string {
  return String(numero).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}
