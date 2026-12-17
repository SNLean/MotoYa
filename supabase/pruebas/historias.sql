-- Ejecutar después de las migraciones en una base de prueba. No deja datos.
begin;

with cuentas as (
insert into auth.users (id, email, aud, role)
select ('ab000000-0000-4000-8000-00000000000' || n)::uuid,
  'historias-beta-' || n || '@example.com', 'authenticated', 'authenticated'
from generate_series(1, 4) n
returning id
), mayores as (
  insert into privado.nacimientos(persona_id,fecha) select id,date '1990-01-01' from cuentas returning persona_id
)
insert into privado.consentimientos(persona_id,version,ip,modelo,sistema)
  select persona_id,privado.version_exigida(),'192.0.2.1','Prueba','Prueba' from mayores;

insert into auth.sessions (id, user_id)
select id, id from auth.users where email like 'historias-beta-%@example.com';

insert into privado.sesiones_verificadas (sesion_id, persona_id)
select id, id from auth.users where email in (
  'historias-beta-1@example.com', 'historias-beta-2@example.com', 'historias-beta-3@example.com'
);

insert into public.perfiles (id, nombre_completo, dni, telefono, terminos_version, terminos_aceptados_en)
select id, 'Prueba Historias ' || right(id::text, 1), '8654200' || right(id::text, 1),
  '865420000' || right(id::text, 1), 1, now()
from auth.users where email like 'historias-beta-%@example.com';

insert into public.amistades (persona_a, persona_b) values
  ('ab000000-0000-4000-8000-000000000001', 'ab000000-0000-4000-8000-000000000002'),
  ('ab000000-0000-4000-8000-000000000001', 'ab000000-0000-4000-8000-000000000003'),
  ('ab000000-0000-4000-8000-000000000002', 'ab000000-0000-4000-8000-000000000004');

insert into storage.objects (bucket_id, name) values
  ('historias', 'ab000000-0000-4000-8000-000000000001/ac000000-0000-4000-8000-000000000001.jpg');
-- Incluso con una política permisiva ajena, el bucket viejo sigue cerrado.
create policy prueba_storage_permisiva on storage.objects to anon, authenticated
using (bucket_id = 'historias') with check (bucket_id = 'historias');

set local role anon;
do $$
begin
  if has_function_privilege('public.historias_listar(boolean)', 'execute')
    or has_function_privilege('public.historias_publicar(uuid,text,uuid)', 'execute')
    or exists (select from storage.objects where bucket_id = 'historias') then
    raise exception 'Acceso anónimo a Historias';
  end if;
end $$;

reset role;
set local role service_role;
do $$
declare
  autora constant uuid := 'ab000000-0000-4000-8000-000000000001';
  foto constant uuid := 'ac000000-0000-4000-8000-000000000001';
  video constant uuid := 'ac000000-0000-4000-8000-000000000002';
begin
  if auth.uid() is not null then
    raise exception 'La prueba de publicación requiere service_role sin auth.uid()';
  end if;
  if public.historias_publicar(foto, 'foto', autora) is distinct from foto then
    raise exception 'No se publicó la historia';
  end if;
  if public.historias_publicar(foto, 'foto', autora) is distinct from foto then
    raise exception 'Falló el reintento de publicación';
  end if;
  if not exists (select from public.historias h where h.id = foto and h.autor = autora and h.tipo = 'foto')
    or has_table_privilege('public.historias', 'insert,update,delete') then
    raise exception 'Permiso de limpieza incorrecto';
  end if;
  perform public.historias_publicar(video, 'video', autora);
  begin
    perform public.historias_publicar(foto, 'video', autora);
    raise exception 'Se reutilizó un UUID con otro tipo';
  exception when unique_violation then null;
  end;
  begin
    perform public.historias_publicar(gen_random_uuid(), 'gif', autora);
    raise exception 'Se publicó con un tipo inválido';
  exception when check_violation then null;
  end;
end $$;

reset role;
-- Vence justo al límite de 24 horas y conserva su actividad.
update public.historias set creada = now() - interval '24 hours'
where id = 'ac000000-0000-4000-8000-000000000002';
insert into privado.historias_vistas (historia_id, persona_id, corazon) values
  ('ac000000-0000-4000-8000-000000000002', 'ab000000-0000-4000-8000-000000000002', true);

-- Dos directos y un grupo sin pasar por un cliente.
insert into public.chats (id, tipo, par_directo, nombre) values
  ('ad000000-0000-4000-8000-000000000001', 'directo',
   'ab000000-0000-4000-8000-000000000001:ab000000-0000-4000-8000-000000000002', null),
  ('ad000000-0000-4000-8000-000000000002', 'directo',
   'ab000000-0000-4000-8000-000000000002:ab000000-0000-4000-8000-000000000004', null),
  ('ad000000-0000-4000-8000-000000000003', 'grupo', null, 'Grupo de prueba');
insert into public.chat_miembros (chat_id, persona_id) values
  ('ad000000-0000-4000-8000-000000000001', 'ab000000-0000-4000-8000-000000000001'),
  ('ad000000-0000-4000-8000-000000000001', 'ab000000-0000-4000-8000-000000000002'),
  ('ad000000-0000-4000-8000-000000000002', 'ab000000-0000-4000-8000-000000000002'),
  ('ad000000-0000-4000-8000-000000000002', 'ab000000-0000-4000-8000-000000000004'),
  ('ad000000-0000-4000-8000-000000000003', 'ab000000-0000-4000-8000-000000000001'),
  ('ad000000-0000-4000-8000-000000000003', 'ab000000-0000-4000-8000-000000000002');

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"ab000000-0000-4000-8000-000000000002","session_id":"ab000000-0000-4000-8000-000000000004"}', true);
do $$
begin
  if public.historias_permitida('ac000000-0000-4000-8000-000000000001')
    or exists (select from public.historias_listar()) then
    raise exception 'El amigo sin sesión verificada vio historias';
  end if;
  begin
    perform public.historias_ocultos();
    raise exception 'Consultar exclusiones aceptó una sesión no verificada';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.historias_reaccionar('ac000000-0000-4000-8000-000000000001', true);
    raise exception 'Reaccionar aceptó una sesión no verificada';
  exception when insufficient_privilege then null;
  end;
end $$;

select set_config('request.jwt.claims',
  '{"sub":"ab000000-0000-4000-8000-000000000002","session_id":"ab000000-0000-4000-8000-000000000002"}', true);
do $$
declare
  foto constant uuid := 'ac000000-0000-4000-8000-000000000001';
  video constant uuid := 'ac000000-0000-4000-8000-000000000002';
  directo constant uuid := 'ad000000-0000-4000-8000-000000000001';
  chat uuid;
begin
  if not public.historias_permitida(foto) or public.historias_permitida(video)
    or not exists (select from public.historias_listar() h where h.id = foto and not h.vista and not h.corazon)
    or exists (select from public.historias_listar() h where h.id = video)
    or exists (select from public.historias_listar(archivo => true))
    or public.historias_borrar(foto)
    or has_table_privilege('public.historias', 'select,insert,update,delete')
    or has_function_privilege('public.historias_publicar(uuid,text,uuid)', 'execute')
    or exists (select from storage.objects where bucket_id = 'historias')
    or exists (select from public.historias_activas()) then
    raise exception 'Permisos del amigo o compatibilidad del bucket anterior incorrectos';
  end if;
  perform public.historias_ver(foto);
  perform public.historias_ver(foto);
  perform public.historias_reaccionar(foto, true);
  perform public.historias_reaccionar(foto, true);
  if not exists (select from public.historias_listar() h where h.id = foto and h.vista and h.corazon)
    or exists (select from public.historias_actividad(foto)) then
    raise exception 'La marca propia no se guardó o se filtró la actividad';
  end if;
  perform public.historias_reaccionar(foto, false);
  if not exists (select from public.historias_listar() h where h.id = foto and h.vista and not h.corazon) then
    raise exception 'Quitar el corazón debe preservar la visualización';
  end if;

  insert into public.mensajes (chat_id, autor_id, texto, historia_id)
  values (directo, auth.uid(), 'Respuesta válida', foto);
  insert into public.mensajes (chat_id, autor_id, texto)
  values (directo, auth.uid(), 'Mensaje común');
  foreach chat in array array[
    'ad000000-0000-4000-8000-000000000002'::uuid, 'ad000000-0000-4000-8000-000000000003'::uuid
  ] loop
    begin
      insert into public.mensajes (chat_id, autor_id, texto, historia_id)
      values (chat, auth.uid(), 'Respuesta al chat equivocado', foto);
      raise exception 'Se adjuntó la historia en otro directo o en un grupo';
    exception when insufficient_privilege then null;
    end;
  end loop;
  begin
    insert into public.mensajes (chat_id, autor_id, texto, historia_id)
    values (directo, auth.uid(), 'Respuesta vencida', video);
    raise exception 'Se pudo responder una historia vencida';
  exception when insufficient_privilege then null;
  end;
end $$;

select set_config('request.jwt.claims',
  '{"sub":"ab000000-0000-4000-8000-000000000001","session_id":"ab000000-0000-4000-8000-000000000001"}', true);
do $$
declare
  amigo constant uuid := 'ab000000-0000-4000-8000-000000000002';
  foto constant uuid := 'ac000000-0000-4000-8000-000000000001';
  video constant uuid := 'ac000000-0000-4000-8000-000000000002';
begin
  if not exists (select from public.historias_listar() h where h.id = foto)
    or not public.historias_permitida(video)
    or not exists (select from public.historias_listar(true) h where h.id = video)
    or (select count(*) from public.historias_actividad(foto)) <> 1
    or not exists (select from public.historias_actividad(foto) a where a.persona = amigo and not a.corazon)
    or not exists (select from public.historias_actividad(video) a where a.persona = amigo and a.corazon) then
    raise exception 'Archivo o actividad del autor incorrectos';
  end if;
  perform public.historias_ocultar(array[amigo, amigo]);
  begin
    perform public.historias_ocultar(array[auth.uid()]);
    raise exception 'Se aceptó una exclusión inválida';
  exception when check_violation then null;
  end;
  if (select array_agg(persona) from public.historias_ocultos() persona) is distinct from array[amigo] then
    raise exception 'El reemplazo inválido alteró las exclusiones o se guardaron duplicados';
  end if;
end $$;

select set_config('request.jwt.claims',
  '{"sub":"ab000000-0000-4000-8000-000000000002","session_id":"ab000000-0000-4000-8000-000000000002"}', true);
do $$
declare
  foto constant uuid := 'ac000000-0000-4000-8000-000000000001';
begin
  if public.historias_permitida(foto)
    or exists (select from public.historias_listar() h where h.id = foto)
    or exists (select from public.historias_ocultos()) then
    raise exception 'La exclusión se filtró o no revocó el acceso';
  end if;
  begin
    perform public.historias_reaccionar(foto, true);
    raise exception 'El amigo excluido aún puede reaccionar';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.mensajes (chat_id, autor_id, texto, historia_id)
    values ('ad000000-0000-4000-8000-000000000001', auth.uid(), 'Respuesta excluida', foto);
    raise exception 'El amigo excluido aún puede adjuntar la historia';
  exception when insufficient_privilege then null;
  end;
  insert into public.mensajes (chat_id, autor_id, texto)
  values ('ad000000-0000-4000-8000-000000000001', auth.uid(), 'Excluir no impide chatear');
end $$;

select set_config('request.jwt.claims',
  '{"sub":"ab000000-0000-4000-8000-000000000003","session_id":"ab000000-0000-4000-8000-000000000003"}', true);
do $$
begin
  if not public.historias_permitida('ac000000-0000-4000-8000-000000000001') then
    raise exception 'Se ocultó la historia al otro amigo';
  end if;
end $$;

select set_config('request.jwt.claims',
  '{"sub":"ab000000-0000-4000-8000-000000000001","session_id":"ab000000-0000-4000-8000-000000000001"}', true);
do $$
begin
  if exists (select from public.historias_actividad('ac000000-0000-4000-8000-000000000001') a where a.corazon) then
    raise exception 'Se guardó una reacción excluida';
  end if;
  perform public.historias_ocultar('{}'::uuid[]);
end $$;

select set_config('request.jwt.claims',
  '{"sub":"ab000000-0000-4000-8000-000000000002","session_id":"ab000000-0000-4000-8000-000000000002"}', true);
do $$
begin
  if not public.historias_permitida('ac000000-0000-4000-8000-000000000001') then
    raise exception 'Borrar exclusiones no restauró el acceso';
  end if;
end $$;

-- El amigo bloquea al autor; el autor bloquea al otro amigo.
insert into public.bloqueos (de, hacia)
values (auth.uid(), 'ab000000-0000-4000-8000-000000000001');
do $$
begin
  if public.historias_permitida('ac000000-0000-4000-8000-000000000001') then
    raise exception 'El bloqueo saliente no revocó el acceso del amigo';
  end if;
end $$;

select set_config('request.jwt.claims',
  '{"sub":"ab000000-0000-4000-8000-000000000001","session_id":"ab000000-0000-4000-8000-000000000001"}', true);
insert into public.bloqueos (de, hacia)
values (auth.uid(), 'ab000000-0000-4000-8000-000000000003');

select set_config('request.jwt.claims',
  '{"sub":"ab000000-0000-4000-8000-000000000003","session_id":"ab000000-0000-4000-8000-000000000003"}', true);
do $$
begin
  if public.historias_permitida('ac000000-0000-4000-8000-000000000001') then
    raise exception 'El bloqueo entrante no revocó el acceso del amigo';
  end if;
end $$;

reset role;
delete from public.bloqueos
where de = 'ab000000-0000-4000-8000-000000000001' and hacia = 'ab000000-0000-4000-8000-000000000003';
delete from public.amistades
where persona_a = 'ab000000-0000-4000-8000-000000000001' and persona_b = 'ab000000-0000-4000-8000-000000000003';
set local role authenticated;
do $$
begin
  if public.historias_permitida('ac000000-0000-4000-8000-000000000001') then
    raise exception 'El acceso continuó después de quitar la amistad';
  end if;
end $$;

select set_config('request.jwt.claims',
  '{"sub":"ab000000-0000-4000-8000-000000000001","session_id":"ab000000-0000-4000-8000-000000000001"}', true);
do $$
declare
  foto constant uuid := 'ac000000-0000-4000-8000-000000000001';
begin
  if not public.historias_borrar(foto) then
    raise exception 'El autor no pudo borrar la historia';
  end if;
  if public.historias_borrar(foto) or public.historias_permitida(foto) then
    raise exception 'El borrado del autor no revocó el acceso de manera idempotente';
  end if;
end $$;

reset role;
do $$
begin
  if not exists (select from public.mensajes m
    where m.chat_id = 'ad000000-0000-4000-8000-000000000001'
      and m.texto = 'Respuesta válida' and m.historia_id is null)
    or exists (select from privado.historias_vistas v where v.historia_id = 'ac000000-0000-4000-8000-000000000001')
    or not exists (select from storage.objects where bucket_id = 'historias'
      and name = 'ab000000-0000-4000-8000-000000000001/ac000000-0000-4000-8000-000000000001.jpg') then
    raise exception 'El borrado no limpió los vínculos o modificó datos del bucket anterior';
  end if;
end $$;

rollback;
select 'Historias beta: todo bien' as resultado;
