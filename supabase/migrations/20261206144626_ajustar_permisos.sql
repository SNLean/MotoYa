-- perfiles: el proyecto da todos los permisos a anon y authenticated por defecto.
-- Sin sesión no se toca nada; con sesión, solo leer, crear y editar (las reglas filtran la fila).
revoke all on table public.perfiles from anon, authenticated;
grant select, insert, update on table public.perfiles to authenticated;

-- rls_auto_enable() es la función del disparador que prende RLS en las tablas nuevas.
-- No tiene que poder llamarse desde la API (/rest/v1/rpc).
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;;
