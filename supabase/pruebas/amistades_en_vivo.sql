-- Solo en una base de prueba aislada.
begin;
with cuentas as (
insert into auth.users(id,email,aud,role)
select ('aa000000-0000-4000-8000-00000000000'||n)::uuid,
  'amistad-vivo-'||n||'@example.com','authenticated','authenticated' from generate_series(1,3) n
returning id
), mayores as (
  insert into privado.nacimientos(persona_id,fecha) select id,date '1990-01-01' from cuentas returning persona_id
)
insert into privado.consentimientos(persona_id,version,ip,modelo,sistema)
  select persona_id,privado.version_exigida(),'192.0.2.1','Prueba','Prueba' from mayores;
insert into auth.sessions(id,user_id)
select id,id from auth.users where email like 'amistad-vivo-%@example.com';
insert into privado.sesiones_verificadas(sesion_id,persona_id)
select id,id from auth.users where email like 'amistad-vivo-%@example.com';
insert into public.perfiles(id,nombre_completo,dni,telefono,terminos_version,terminos_aceptados_en)
select id,'Prueba Amistad','7634100'||right(id::text,1),'763410000'||right(id::text,1),1,now()
from auth.users where email like 'amistad-vivo-%@example.com';
do $$
declare
  a uuid:='aa000000-0000-4000-8000-000000000001';
  b uuid:='aa000000-0000-4000-8000-000000000002';
  c uuid:='aa000000-0000-4000-8000-000000000003';
  solicitud uuid;
begin
  set local role authenticated;
  perform set_config('request.jwt.claims',json_build_object('sub',a,'session_id',a)::text,true);
  insert into public.solicitudes_amistad(de_id,para_id) values(a,b) returning id into solicitud;
  assert (select count(*)=1 and min(revision)=1 from public.cambios_amistad);
  perform set_config('request.jwt.claims',json_build_object('sub',c,'session_id',c)::text,true);
  assert not exists(select from public.cambios_amistad);
  perform set_config('request.jwt.claims',json_build_object('sub',b,'session_id',b)::text,true);
  assert (select revision=1 from public.cambios_amistad where persona=b);
  perform public.aceptar_solicitud(solicitud);
  assert (select revision=2 from public.cambios_amistad where persona=b);
  perform set_config('request.jwt.claims',json_build_object('sub',a,'session_id',a)::text,true);
  assert (select revision=2 from public.cambios_amistad where persona=a);
  delete from public.amistades where persona_a=a and persona_b=b;
  assert (select revision=3 from public.cambios_amistad where persona=a);
  insert into public.solicitudes_amistad(de_id,para_id) values(a,b) returning id into solicitud;
  delete from public.solicitudes_amistad where id=solicitud;
  perform set_config('request.jwt.claims',json_build_object('sub',b,'session_id',b)::text,true);
  assert (select revision=5 from public.cambios_amistad where persona=b);
end;
$$;
rollback;
