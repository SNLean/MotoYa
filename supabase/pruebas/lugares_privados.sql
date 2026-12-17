-- Ejecutar en un entorno aislado.
begin;
with cuentas as (
insert into auth.users(id, email, aud, role)
select ('ab000000-0000-4000-8000-00000000000'||n)::uuid,
  'mapa-privado-'||n||'@example.com','authenticated','authenticated'
from generate_series(1,2) n
returning id
), mayores as (
  insert into privado.nacimientos(persona_id,fecha) select id,date '1990-01-01' from cuentas returning persona_id
)
insert into privado.consentimientos(persona_id,version,ip,modelo,sistema)
  select persona_id,privado.version_exigida(),'192.0.2.1','Prueba','Prueba' from mayores;
insert into auth.sessions(id,user_id)
select id,id from auth.users where email like 'mapa-privado-%@example.com';
insert into privado.sesiones_verificadas(sesion_id,persona_id)
select id,id from auth.users where email like 'mapa-privado-%@example.com';
insert into public.perfiles(id,nombre_completo,dni,telefono,terminos_version,terminos_aceptados_en)
select id,'Prueba Mapa','8765400'||right(id::text,1),'876540000'||right(id::text,1),1,now()
from auth.users where email like 'mapa-privado-%@example.com';
set local role authenticated;
do $$
declare
  a uuid := 'ab000000-0000-4000-8000-000000000001';
  b uuid := 'ab000000-0000-4000-8000-000000000002';
begin
  perform set_config('request.jwt.claims',json_build_object('sub',a,'session_id',a)::text,true);
  insert into public.lugares_privados values (a,'hogar','Casa',-34,-58),(a,'trabajo','Oficina',-35,-59);
  insert into public.lugares_privados values (a,'hogar','Nueva casa',-33,-57)
    on conflict (persona_id,tipo) do update set direccion=excluded.direccion;
  assert (select count(*)=2 from public.lugares_privados);
  begin
    insert into public.lugares_privados values (a,'otro','Otro',0,0);
    raise exception 'Se permitió un tercer tipo';
  exception when check_violation then null; end;
  perform set_config('request.jwt.claims',json_build_object('sub',b,'session_id',b)::text,true);
  assert not exists(select from public.lugares_privados);
  delete from public.lugares_privados;
  assert not found;
  update public.lugares_privados set direccion='Ajena';
  assert not found;
  begin
    insert into public.lugares_privados values (a,'hogar','Ajena',0,0);
    raise exception 'Se permitió escribir para otra cuenta';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claims',json_build_object('sub',a,'session_id',b)::text,true);
  assert not exists(select from public.lugares_privados);
  perform set_config('request.jwt.claims',json_build_object('sub',a,'session_id',a)::text,true);
  delete from public.lugares_privados where direccion='Nueva casa';
  assert found;
  assert (select count(*)=1 from public.lugares_privados);
end $$;
rollback;
