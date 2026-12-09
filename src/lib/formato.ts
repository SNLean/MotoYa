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

/** "Lucía Fernández" → "Lucía" */
export function primerNombre(persona: { nombreCompleto: string }): string {
  return persona.nombreCompleto.trim().split(/\s+/)[0] ?? '';
}

/** Primera letra de la primera y la última palabra: "lucía fernández" → "LF". */
export function iniciales(persona: { nombreCompleto: string }): string {
  const palabras = persona.nombreCompleto.trim().split(/\s+/).filter(Boolean);
  if (!palabras.length) return '';
  const primera = palabras[0].charAt(0);
  const ultima = palabras.length > 1 ? palabras[palabras.length - 1].charAt(0) : '';
  return `${primera}${ultima}`.toUpperCase();
}

/** "1123456789" → "11 2345-6789"; otros códigos de área: "3511234567" → "351 123-4567". */
export function formatearTelefono(telefono: string): string {
  if (!/^\d{10}$/.test(telefono)) return telefono;
  const area = telefono.startsWith('11') ? 2 : 3;
  const resto = telefono.slice(area);
  return `${telefono.slice(0, area)} ${resto.slice(0, resto.length - 4)}-${resto.slice(-4)}`;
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

/** Hora local de un momento (en ms): "9:05", "18:40". */
export function formatearHora(momento: number): string {
  const fecha = new Date(momento);
  return `${fecha.getHours()}:${String(fecha.getMinutes()).padStart(2, '0')}`;
}

/** 850 → "850 m", 12345 → "12,3 km", 123456 → "123 km". */
export function formatearDistancia(metros: number): string {
  const redondeados = Math.round(metros);
  if (redondeados < 1000) return `${redondeados} m`;
  const km = metros / 1000;
  if (km >= 100) return `${separarMiles(Math.round(km))} km`;
  return `${String(Math.round(km * 10) / 10).replace('.', ',')} km`;
}

/** 1500 → "25 min", 4810 → "1 h 20 min". Nunca menos de un minuto. */
export function formatearDuracion(segundos: number): string {
  const minutos = Math.max(1, Math.round(segundos / 60));
  if (minutos < 60) return `${minutos} min`;
  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  return resto ? `${horas} h ${resto} min` : `${horas} h`;
}

function separarMiles(numero: number): string {
  return String(numero).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}
