-- Solo en una base de prueba aislada. Los vínculos ajenos no deben ser enumerables.
begin;
with cuentas as (
insert into auth.users(id,email,aud,role)
select ('ca000000-0000-4000-8000-00000000000'||n)::uuid,
  'cantidad'||n||'@example.test','authenticated','authenticated' from generate_series(1,4) n returning id
)
insert into privado.nacimientos(persona_id,fecha) select id,date '1990-01-01' from cuentas;
insert into auth.sessions(id,user_id)
select id,id from auth.users where email like 'cantidad_@example.test';
insert into privado.consentimientos(persona_id,version,ip,modelo,sistema)
select id,privado.version_exigida(),'127.0.0.1','Prueba','SQL' from auth.users where email like 'cantidad_@example.test';
insert into privado.sesiones_verificadas(sesion_id,persona_id)
select id,id from auth.users where email like 'cantidad_@example.test';
insert into public.perfiles(id,nombre_completo,dni,telefono,terminos_version,terminos_aceptados_en)
select id,'Persona Prueba','3160000'||right(id::text,1),'114000000'||right(id::text,1),1,now()
  from auth.users where email like 'cantidad_@example.test';
insert into public.amistades(persona_a,persona_b) values
  ('ca000000-0000-4000-8000-000000000001','ca000000-0000-4000-8000-000000000002'),
  ('ca000000-0000-4000-8000-000000000002','ca000000-0000-4000-8000-000000000003');

set local role authenticated;
do $$
declare
  yo uuid := 'ca000000-0000-4000-8000-000000000004';
  otra uuid := 'ca000000-0000-4000-8000-000000000002';
begin
  assert not has_function_privilege('anon','public.cantidad_amigos(uuid)','execute');
  perform set_config('request.jwt.claims',json_build_object('sub',yo)::text,true);
  assert public.cantidad_amigos(otra) is null;
  perform set_config('request.jwt.claims',json_build_object('sub',yo,'session_id',yo)::text,true);
  assert not exists (select from public.amistades);
  assert public.cantidad_amigos(otra) = 2;
  assert public.cantidad_amigos(yo) = 0;
  assert public.cantidad_amigos(gen_random_uuid()) is null;
  insert into public.bloqueos(de,hacia) values(yo,otra);
  assert public.cantidad_amigos(otra) is null;
  perform set_config('request.jwt.claims',json_build_object('sub',otra,'session_id',otra)::text,true);
  assert public.cantidad_amigos(yo) is null;
end $$;
rollback;
