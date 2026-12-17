-- Exclusivamente en el clon aislado ya saneado. Solo comprueba, no habilita acceso.
\set ON_ERROR_STOP on
begin;
set local row_security = off;
set local search_path = pg_catalog, pg_temp;
create temporary table habilitadas (huella text primary key check(huella ~ '^[0-9a-f]{64}$'));
\copy habilitadas(huella) from stdin
-- HUELLAS VIGENTES
\.
do $$
begin
  if not exists (select from habilitadas)
     or exists (select from privado.bajas)
     or exists (select from auth.sessions)
     or exists (
       select encode(sha256(convert_to(id,'UTF8')),'hex') from (
         select id::text from auth.users
         union all select id::text from public.perfiles
         union all select autor::text from public.historias
         union all select owner_id::text from storage.objects
       ) titulares
       except select huella from habilitadas)
  then
    raise exception 'Recuperación bloqueada: cuentas, bajas o propietarios sin conciliar';
  end if;
end $$;
rollback;
