-- Ejecutar como postgres en una base local de prueba.
begin;
-- Sólo filas sintéticas dentro del rollback; simular el DELETE de Storage API.
set local storage.allow_delete_query = 'true';
with cuentas as (
  insert into auth.users(id,email,aud,role)
  select ('bd000000-0000-4000-8000-00000000000'||n)::uuid,
    'avatar-'||n||'@example.com','authenticated','authenticated'
  from generate_series(1,2) n returning id
), mayores as (
  insert into privado.nacimientos(persona_id,fecha) select id,date '1990-01-01' from cuentas returning persona_id
)
insert into privado.consentimientos(persona_id,version,ip,modelo,sistema)
  select persona_id,privado.version_exigida(),'192.0.2.1','Prueba','Prueba' from mayores;
insert into auth.sessions(id,user_id)
select id,id from auth.users where id::text like 'bd000000-0000-4000-8000-00000000000_';
insert into privado.sesiones_verificadas(sesion_id,persona_id)
select id,id from auth.sessions where id::text like 'bd000000-0000-4000-8000-00000000000_';
insert into public.perfiles(id,nombre_completo,dni,telefono,terminos_version,terminos_aceptados_en)
select id,'Prueba Avatar '||right(id::text,1),'7643210'||right(id::text,1),
  '764321000'||right(id::text,1),1,now() from auth.users
where id::text like 'bd000000-0000-4000-8000-00000000000_';

do $$
declare
  a uuid := 'bd000000-0000-4000-8000-000000000001';
  b uuid := 'bd000000-0000-4000-8000-000000000002';
  jwt_a text := json_build_object('sub',a,'role','authenticated','session_id',a)::text;
  jwt_b text := json_build_object('sub',b,'role','authenticated','session_id',b)::text;
  original text := a::text || '/' || a::text || '.jpg';
  mini text := a::text || '/' || a::text || '-mini.jpg';
  nueva text := a::text || '/' || b::text || '.jpg';
begin
  assert not has_table_privilege('anon','public.fotos_perfil','select');
  assert exists (select from storage.buckets where id='fotos-perfil' and not public);
  set local role authenticated;
  perform set_config('request.jwt.claims',jwt_a,true);
  insert into storage.objects(bucket_id,name) values
    ('fotos-perfil',original),('fotos-perfil',mini),('fotos-perfil',nueva);
  insert into public.fotos_perfil values (a,a);
  delete from storage.objects where bucket_id='fotos-perfil' and name=original;
  assert not found;
  perform set_config('request.jwt.claims',jwt_b,true);
  assert exists (select from public.fotos_perfil where persona_id=a);
  assert (select count(*) from storage.objects where bucket_id='fotos-perfil'
    and name in (original,mini,nueva)) = 2;
  update public.fotos_perfil set version=b where persona_id=a;
  assert not found;
  delete from public.fotos_perfil where persona_id=a;
  assert not found;
  delete from storage.objects where bucket_id='fotos-perfil' and name in (original,mini,nueva);
  assert not found;
  begin
    insert into storage.objects(bucket_id,name) values ('fotos-perfil',a::text||'/'||b::text||'-mini.jpg');
    raise exception 'Subida ajena';
  exception when insufficient_privilege then null; end;
  reset role;
  insert into public.bloqueos(de,hacia) values(a,b);
  set local role authenticated;
  assert not exists (select from public.fotos_perfil where persona_id=a);
  assert not exists (select from storage.objects where bucket_id='fotos-perfil' and name=mini);
  reset role;
  delete from public.bloqueos where de=a and hacia=b;
  insert into public.bloqueos(de,hacia) values(b,a);
  set local role authenticated;
  assert not exists (select from public.fotos_perfil where persona_id=a);
  assert not exists (select from storage.objects where bucket_id='fotos-perfil' and name=original);
  reset role;
  delete from public.bloqueos where de=b and hacia=a;
  -- Ensayar la baja definitiva en una subtransacción: nunca reactivar una baja vencida.
  begin
  insert into privado.bajas(persona_id,limite) values (a,now()-interval '1 day');
  assert (select count(*) from public.purgar_cuenta(a) where bucket='fotos-perfil')=3;
  set local role authenticated;
  assert not exists (select from public.fotos_perfil where persona_id=a);
  assert not exists (select from storage.objects where bucket_id='fotos-perfil' and name=original);
  perform set_config('request.jwt.claims',jwt_a,true);
  assert not exists (select from storage.objects where bucket_id='fotos-perfil' and name=mini);
  reset role;
  raise exception using errcode = 'ZX001', message = 'Fin del ensayo de baja';
  exception when sqlstate 'ZX001' then null;
  end;
  perform set_config('request.jwt.claims',jwt_a,true);
  set local role authenticated;
  update public.fotos_perfil set version=b where persona_id=a;
  assert found;
  perform set_config('request.jwt.claims',jwt_b,true);
  assert not exists (select from storage.objects where bucket_id='fotos-perfil' and name=original);
  assert exists (select from storage.objects where bucket_id='fotos-perfil' and name=nueva);
  perform set_config('request.jwt.claims',jwt_a,true);
  delete from public.fotos_perfil where persona_id=a;
  assert found;
  delete from storage.objects where bucket_id='fotos-perfil' and name in (original,mini,nueva);
  assert found;
  assert not exists (select from storage.objects where bucket_id='fotos-perfil' and name in (original,mini,nueva));
end $$;
rollback;
