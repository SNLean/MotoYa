let contador = 0;

/** Id local único para datos creados en el dispositivo (luego los asignará Supabase). */
export function nuevoId(prefijo: string): string {
  contador += 1;
  const azar = Math.random().toString(36).slice(2, 6);
  return `${prefijo}-${Date.now().toString(36)}${contador.toString(36)}${azar}`;
}
