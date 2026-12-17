-- Ejecutar después de las migraciones en una base de prueba. No deja datos.
begin;

with cuentas as (
insert into auth.users (id, email, aud, role)
select ('ad000000-0000-4000-8000-00000000000' || n)::uuid,
  'notificaciones-muro-' || n || '@example.com', 'authenticated', 'authenticated'
from generate_series(1, 3) n
returning id
), mayores as (
  insert into privado.nacimientos(persona_id,fecha) select id,date '1990-01-01' from cuentas returning persona_id
)
insert into privado.consentimientos(persona_id,version,ip,modelo,sistema)
  select persona_id,privado.version_exigida(),'192.0.2.1','Prueba','Prueba' from mayores;

insert into auth.sessions (id, user_id)
select id, id from auth.users where email like 'notificaciones-muro-%@example.com';
insert into privado.sesiones_verificadas (sesion_id, persona_id)
select id, id from auth.users where email like 'notificaciones-muro-%@example.com';
insert into public.perfiles (id, nombre_completo, dni, telefono, terminos_version, terminos_aceptados_en)
select id, 'Prueba Notificaciones ' || right(id::text, 1), '8754200' || right(id::text, 1),
  '875420000' || right(id::text, 1), 1, now()
from auth.users where email like 'notificaciones-muro-%@example.com';

insert into public.publicaciones (id, autor_id, texto, repost_de) values
  ('ae000000-0000-4000-8000-000000000001', 'ad000000-0000-4000-8000-000000000003', 'Original', null),
  ('ae000000-0000-4000-8000-000000000002', 'ad000000-0000-4000-8000-000000000001', '', 'ae000000-0000-4000-8000-000000000001');

insert into public.publicaciones (id, autor_id, texto, repost_de) values
  ('ae000000-0000-4000-8000-000000000003', 'ad000000-0000-4000-8000-000000000002', 'Cita', 'ae000000-0000-4000-8000-000000000001'),
  ('ae000000-0000-4000-8000-000000000004', 'ad000000-0000-4000-8000-000000000003', 'Propia', 'ae000000-0000-4000-8000-000000000001');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"ad000000-0000-4000-8000-000000000003","session_id":"ad000000-0000-4000-8000-000000000003"}', true);
do $$
begin
  assert (select count(*)=2 from public.notificaciones_muro);
  assert exists (select from public.notificaciones_muro where tipo='repost'
    and publicacion_id='ae000000-0000-4000-8000-000000000002' and actor='ad000000-0000-4000-8000-000000000001');
  assert exists (select from public.notificaciones_muro where tipo='cita'
    and publicacion_id='ae000000-0000-4000-8000-000000000003' and actor='ad000000-0000-4000-8000-000000000002');
  perform public.leer_notificaciones(array(select id from public.notificaciones_muro where tipo='cita'));
  assert (select leida from public.notificaciones_muro where tipo='cita');
end;
$$;
reset role;
delete from public.publicaciones where id='ae000000-0000-4000-8000-000000000003';
set local role authenticated;
do $$ begin
  assert exists(select from public.notificaciones_muro where tipo='cita' and publicacion_id is null and leida);
end; $$;

-- El autor puede interactuar con su post sin notificarse.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"ad000000-0000-4000-8000-000000000001","session_id":"ad000000-0000-4000-8000-000000000001"}', true);
insert into public.me_gusta (publicacion_id, persona_id)
values ('ae000000-0000-4000-8000-000000000002', auth.uid());
insert into public.comentarios (publicacion_id, autor_id, texto)
values ('ae000000-0000-4000-8000-000000000002', auth.uid(), 'Propio');

select set_config('request.jwt.claims', '{"sub":"ad000000-0000-4000-8000-000000000002","session_id":"ad000000-0000-4000-8000-000000000002"}', true);
insert into public.me_gusta (publicacion_id, persona_id) values
  ('ae000000-0000-4000-8000-000000000002', auth.uid()),
  ('ae000000-0000-4000-8000-000000000002', auth.uid())
on conflict do nothing;
insert into public.comentarios (id, publicacion_id, autor_id, texto) values
  ('af000000-0000-4000-8000-000000000001', 'ae000000-0000-4000-8000-000000000002', auth.uid(), 'Hola'),
  ('af000000-0000-4000-8000-000000000001', 'ae000000-0000-4000-8000-000000000002', auth.uid(), 'Reintento'),
  ('af000000-0000-4000-8000-000000000002', 'ae000000-0000-4000-8000-000000000002', auth.uid(), 'Otro comentario')
on conflict do nothing;
reset role;

do $$
begin
  if (select count(*) from public.notificaciones_muro
      where publicacion_id = 'ae000000-0000-4000-8000-000000000002' and tipo <> 'repost') <> 3
    or (select count(*) from public.notificaciones_muro
      where publicacion_id = 'ae000000-0000-4000-8000-000000000002'
        and destinatario = 'ad000000-0000-4000-8000-000000000001'
        and actor = 'ad000000-0000-4000-8000-000000000002' and not leida) <> 3 then
    raise exception 'Avisos faltantes, duplicados o incorrectos';
  end if;
  if not exists (
    select from pg_publication_tables where pubname = 'supabase_realtime'
      and schemaname = 'public' and tablename = 'notificaciones_muro'
  ) or not exists (
    select from pg_class t join pg_index i on i.indrelid = t.oid
    join pg_attribute a on a.attrelid = t.oid and a.attnum = i.indkey[0]
    where t.oid = 'public.notificaciones_muro'::regclass and t.relreplident = 'd'
      and i.indisprimary and i.indnkeyatts = 1 and a.attname = 'id'
  ) then
    raise exception 'Realtime debe usar sólo el id como identidad';
  end if;
end;
$$;

select set_config('prueba.like_id', id::text, true) from public.notificaciones_muro
where publicacion_id = 'ae000000-0000-4000-8000-000000000002' and tipo = 'like';
select set_config('prueba.comentario_id', id::text, true) from public.notificaciones_muro
where comentario_id = 'af000000-0000-4000-8000-000000000001';

set local role anon;
do $$
begin
  if has_table_privilege('public.notificaciones_muro', 'select')
    or has_function_privilege('public.leer_notificaciones(uuid[])', 'execute') then
    raise exception 'Anon tiene acceso a avisos';
  end if;
end;
$$;

set local role authenticated;
do $$
begin
  if exists (select from public.notificaciones_muro
      where id = current_setting('prueba.like_id')::uuid)
    or has_any_column_privilege('public.notificaciones_muro', 'insert')
    or has_any_column_privilege('public.notificaciones_muro', 'update')
    or has_table_privilege('public.notificaciones_muro', 'delete')
    or has_function_privilege('privado.notificar_interaccion_muro()', 'execute') then
    raise exception 'Acceso ajeno o escritura directa';
  end if;
  perform public.leer_notificaciones(array[current_setting('prueba.like_id')::uuid]);
end;
$$;

select set_config('request.jwt.claims', '{"sub":"ad000000-0000-4000-8000-000000000001"}', true);
do $$
begin
  if exists (select from public.notificaciones_muro) then
    raise exception 'Sesión sin verificar puede ver avisos';
  end if;
  perform public.leer_notificaciones(array[current_setting('prueba.like_id')::uuid]);
end;
$$;

select set_config('request.jwt.claims', '{"sub":"ad000000-0000-4000-8000-000000000001","session_id":"ad000000-0000-4000-8000-000000000001"}', true);
reset role;
-- Ambos sentidos de bloqueo con el actor, y original oculta sin bloquear al actor.
insert into public.bloqueos (de, hacia) values
  ('ad000000-0000-4000-8000-000000000002', 'ad000000-0000-4000-8000-000000000001');
do $$
declare
  pares uuid[] := array[
    'ad000000-0000-4000-8000-000000000002'::uuid,
    'ad000000-0000-4000-8000-000000000001'::uuid,
    'ad000000-0000-4000-8000-000000000003'::uuid
  ];
  ids uuid[] := array[current_setting('prueba.like_id')::uuid, current_setting('prueba.comentario_id')::uuid];
begin
  for i in 1..3 loop
    set local role authenticated;
    if exists (select from public.notificaciones_muro where id = any(ids)) then
      raise exception 'Aviso visible con bloqueo o post oculto: caso %', i;
    end if;
    perform public.leer_notificaciones(ids);
    reset role;
    delete from public.bloqueos where de = pares[i];
    if i < 3 then
      insert into public.bloqueos (de, hacia)
      values (pares[i + 1], case when i = 1 then pares[1] else pares[2] end);
    end if;
  end loop;
end;
$$;

set local role authenticated;
do $$
declare
  aviso_like uuid := current_setting('prueba.like_id')::uuid;
  aviso_comentario uuid := current_setting('prueba.comentario_id')::uuid;
begin
  if (select count(*) from public.notificaciones_muro where id in (aviso_like, aviso_comentario)
      and not leida) <> 2 then
    raise exception 'Avisos propios no visibles o leídos por una sesión sin permiso';
  end if;
  perform public.leer_notificaciones(null);
  perform public.leer_notificaciones('{}');
  perform public.leer_notificaciones(array[aviso_like, aviso_like, gen_random_uuid()]);
  perform public.leer_notificaciones(array[aviso_like]);
  if not exists (select from public.notificaciones_muro where id = aviso_like and leida)
    or not exists (select from public.notificaciones_muro where id = aviso_comentario and not leida) then
    raise exception 'La RPC no marcó exclusivamente el aviso solicitado';
  end if;
end;
$$;

select set_config('request.jwt.claims', '{"sub":"ad000000-0000-4000-8000-000000000002","session_id":"ad000000-0000-4000-8000-000000000002"}', true);
delete from public.me_gusta where publicacion_id = 'ae000000-0000-4000-8000-000000000002' and persona_id = auth.uid();
reset role;
delete from public.comentarios where id = 'af000000-0000-4000-8000-000000000001';
do $$
begin
  if (select count(*) from public.notificaciones_muro
      where publicacion_id = 'ae000000-0000-4000-8000-000000000002' and tipo <> 'repost') <> 1
    or not exists (select from public.notificaciones_muro
      where comentario_id = 'af000000-0000-4000-8000-000000000002') then
    raise exception 'Sacar el like o borrar el comentario no quitó su aviso exclusivamente';
  end if;
end;
$$;

set local role authenticated;
insert into public.me_gusta (publicacion_id, persona_id)
values ('ae000000-0000-4000-8000-000000000002', auth.uid());
reset role;
do $$
begin
  if not exists (select from public.notificaciones_muro
      where publicacion_id = 'ae000000-0000-4000-8000-000000000002' and tipo = 'like'
        and id <> current_setting('prueba.like_id')::uuid and not leida) then
    raise exception 'Volver a dar like debe crear un aviso nuevo';
  end if;
end;
$$;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"ad000000-0000-4000-8000-000000000001","session_id":"ad000000-0000-4000-8000-000000000001"}', true);
delete from public.publicaciones where id = 'ae000000-0000-4000-8000-000000000002';
reset role;
do $$
begin
  if exists (select from public.notificaciones_muro
      where publicacion_id = 'ae000000-0000-4000-8000-000000000002') then
    raise exception 'Quedaron avisos luego de borrar el post';
  end if;
end;
$$;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"ad000000-0000-4000-8000-000000000003","session_id":"ad000000-0000-4000-8000-000000000003"}', true);
do $$ begin
  assert exists(select from public.notificaciones_muro where tipo='repost' and publicacion_id is null and not leida);
  perform public.leer_notificaciones(array(select id from public.notificaciones_muro where tipo='repost'));
  assert exists(select from public.notificaciones_muro where tipo='repost' and leida);
end; $$;
reset role;
insert into public.bloqueos(de,hacia) values
  ('ad000000-0000-4000-8000-000000000001','ad000000-0000-4000-8000-000000000003');
set local role authenticated;
do $$ begin
  assert not exists(select from public.notificaciones_muro where tipo='repost');
end; $$;
rollback;
