export function formatoNacimiento(texto: string) {
  const digitos = texto.replace(/\D/g, '').slice(0, 8);
  return [digitos.slice(0, 2), digitos.slice(2, 4), digitos.slice(4)].filter(Boolean).join('/');
}

export function nacimientoISO(fecha: string) {
  return fecha.split('/').reverse().join('-');
}

export function validarNacimiento(fecha: string, ahora = new Date()) {
  if (!fecha) return 'Ingresá tu fecha de nacimiento.';
  const iso = nacimientoISO(fecha);
  const dia = new Date(`${iso}T00:00:00Z`);
  if (
    !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(iso) ||
    !Number.isFinite(dia.getTime()) ||
    dia.toISOString().slice(0, 10) !== iso
  )
    return 'Ingresá una fecha válida con día, mes y año.';

  // Fecha civil argentina, independientemente del huso del dispositivo.
  const hoy = new Date(ahora.getTime() - 3 * 3600000).toISOString().slice(0, 10);
  const limite = `${Number(hoy.slice(0, 4)) - 18}${hoy.slice(4)}`;
  if (iso > limite) return 'Para usar MotoYa tenés que tener 18 años o más.';
}
