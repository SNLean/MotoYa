-- Sólo en base de prueba. Objetos simulados, sin subir archivos reales.
begin;
with cuentas as (
  insert into auth.users(id,email,aud,role)
  select ('ac000000-0000-4000-8000-00000000000'||n)::uuid,
    'adjunto-'||n||'@example.com','authenticated','authenticated'
  from generate_series(1,3) n returning id
), mayores as (
  insert into privado.nacimientos(persona_id,fecha) select id,date '1990-01-01' from cuentas returning persona_id
)
insert into privado.consentimientos(persona_id,version,ip,modelo,sistema)
  select persona_id,privado.version_exigida(),'192.0.2.1','Prueba','Prueba' from mayores;
insert into auth.sessions(id,user_id)
select id,id from auth.users where id::text like 'ac000000-0000-4000-8000-00000000000_';
insert into privado.sesiones_verificadas(sesion_id,persona_id)
select id,id from auth.sessions where id::text like 'ac000000-0000-4000-8000-00000000000_';
insert into public.perfiles(id,nombre_completo,dni,telefono,terminos_version,terminos_aceptados_en)
select id,'Prueba Adjunto '||right(id::text,1),'7654210'||right(id::text,1),
  '765421000'||right(id::text,1),1,now() from auth.users
where id::text like 'ac000000-0000-4000-8000-00000000000_';

do $$
declare
  a uuid := 'ac000000-0000-4000-8000-000000000001';
  b uuid := 'ac000000-0000-4000-8000-000000000002';
  c uuid := 'ac000000-0000-4000-8000-000000000003';
  jwt_a text := json_build_object('sub',a,'role','authenticated','session_id',a)::text;
  jwt_b text := json_build_object('sub',b,'role','authenticated','session_id',b)::text;
  directo uuid := gen_random_uuid();
  grupo uuid := gen_random_uuid();
  foto text := a||'/'||directo||'/'||gen_random_uuid()||'.jpg';
  audio text := a||'/'||grupo||'/'||gen_random_uuid()||'.webm';
  intento text;
begin
  assert exists(select from storage.buckets where id='adjuntos-chat' and not public
    and file_size_limit=20971520 and not 'text/html'=any(allowed_mime_types));
  insert into public.chats(id,tipo,nombre,par_directo) values
    (directo,'directo',null,a||':'||b),(grupo,'grupo','Prueba',null);
  insert into public.chat_miembros(chat_id,persona_id) values (directo,a),(directo,b),(grupo,a),(grupo,b);
  set local role authenticated;
  perform set_config('request.jwt.claims',jwt_a,true);
  begin
    insert into public.mensajes(chat_id,autor_id,texto,adjunto_tipo,adjunto_ruta)
      values (directo,a,'Foto','foto',foto);
    raise exception 'Objeto inexistente';
  exception when check_violation then null; end;
  foreach intento in array array[replace(foto,a::text,b::text),foto||'/otra.jpg',foto||'.html'] loop
    begin
      insert into storage.objects(bucket_id,name) values ('adjuntos-chat',intento);
      raise exception 'Se aceptó una ruta inválida';
    exception when insufficient_privilege then null; end;
  end loop;
  insert into storage.objects(bucket_id,name,owner_id,metadata) values
    ('adjuntos-chat',foto,a,'{"mimetype":"image/jpeg","size":70}'),
    ('adjuntos-chat',audio,a,'{"mimetype":"audio/webm","size":80}');
  assert privado.adjunto_chat_libre(foto);
  perform set_config('request.jwt.claims',jwt_b,true);
  assert not exists(select from storage.objects where name in (foto,audio));
  begin
    insert into public.mensajes(chat_id,autor_id,texto,adjunto_tipo,adjunto_ruta)
      values (directo,a,'Foto','foto',foto);
    raise exception 'Suplantación';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claims',jwt_a,true);
  begin
    insert into public.mensajes(chat_id,autor_id,texto,adjunto_tipo,adjunto_ruta)
      values (grupo,a,'Video','video',audio);
    raise exception 'MIME incompatible';
  exception when check_violation then null; end;
  begin
    insert into public.mensajes(chat_id,autor_id,texto,adjunto_tipo,adjunto_ruta)
      values (grupo,a,'Foto','foto',foto);
    raise exception 'Archivo de otro chat';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.mensajes(chat_id,autor_id,texto,adjunto_tipo,adjunto_ruta)
      values (directo,a,foto,'foto',foto);
    raise exception 'Ruta en texto';
  exception when check_violation then null; end;
  insert into public.mensajes(chat_id,autor_id,texto,adjunto_tipo,adjunto_ruta)
    values (directo,a,'Foto','foto',foto),(grupo,a,'Audio','audio',audio);
  assert not privado.adjunto_chat_libre(foto);
  perform set_config('request.jwt.claims',json_build_object('sub',b,'role','authenticated')::text,true);
  assert not exists(select from storage.objects where name in (foto,audio));
  perform set_config('request.jwt.claims',json_build_object('sub',c,'role','authenticated','session_id',c)::text,true);
  assert not exists(select from storage.objects where name in (foto,audio));
  assert not exists(select from public.mensajes where adjunto_ruta in (foto,audio));
  begin
    insert into storage.objects(bucket_id,name) values ('adjuntos-chat',replace(foto,a::text,c::text));
    raise exception 'Tercero subió al chat';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claims',jwt_b,true);
  assert (select count(*) from storage.objects where name in (foto,audio))=2;
  insert into public.bloqueos(de,hacia) values (b,a);
  assert not exists(select from storage.objects where name in (foto,audio));
  perform set_config('request.jwt.claims',jwt_a,true);
  assert not exists(select from storage.objects where name=foto);
  reset role;
  delete from public.bloqueos where de=b and hacia=a;
  insert into privado.bajas(persona_id,limite) values (a,now());
  set local role authenticated;
  assert not exists(select from storage.objects where name in (foto,audio));
  perform set_config('request.jwt.claims',jwt_b,true);
  assert not exists(select from storage.objects where name in (foto,audio));
  begin
    insert into storage.objects(bucket_id,name) values ('adjuntos-chat',replace(foto,a::text,b::text));
    raise exception 'Subida a destinatario de baja';
  exception when insufficient_privilege then null; end;
  reset role;
  assert (select count(*) from public.purgar_cuenta(a) where bucket='adjuntos-chat')=2;
end $$;
rollback;
