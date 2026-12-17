create table public.notificaciones_muro (
  id uuid primary key default gen_random_uuid(),
  destinatario uuid not null references public.perfiles (id) on delete cascade,
  actor uuid not null references public.perfiles (id) on delete cascade,
  publicacion_id uuid references public.publicaciones (id) on delete cascade,
  constraint aviso_sin_destino check (publicacion_id is not null or tipo in ('repost','cita')),
  tipo text not null,
  comentario_id uuid references public.comentarios (id) on delete cascade,
  creada timestamptz not null default now(),
  leida boolean not null default false,
  check (destinatario <> actor),
  constraint tipo_aviso_muro check ((tipo in ('like','repost','cita') and comentario_id is null)
    or (tipo = 'comentario' and comentario_id is not null)),
  unique (comentario_id)
);
create unique index notificaciones_muro_like
  on public.notificaciones_muro (publicacion_id, actor) where tipo = 'like';
create index notificaciones_muro_destinatario
  on public.notificaciones_muro (destinatario, leida, creada desc, id);
create index notificaciones_muro_publicacion on public.notificaciones_muro (publicacion_id);
create index notificaciones_muro_actor on public.notificaciones_muro (actor);

alter table public.notificaciones_muro enable row level security;
revoke all on public.notificaciones_muro from public, anon, authenticated;
grant select on public.notificaciones_muro to authenticated;
create policy mis_notificaciones_muro on public.notificaciones_muro for select to authenticated
  using (destinatario = (select auth.uid()) and (select privado.sesion_verificada())
    and privado.sin_bloqueo(actor)
    and (publicacion_id is null or exists (
      select from public.publicaciones p where p.id = notificaciones_muro.publicacion_id)));

create function privado.notificar_interaccion_muro() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  quien uuid;
  clase text;
  comentario uuid;
begin
  if tg_op = 'DELETE' then
    delete from public.notificaciones_muro
    where tipo = 'like' and publicacion_id = old.publicacion_id and actor = old.persona_id;
    return null;
  end if;

  if tg_table_name = 'me_gusta' then
    quien := new.persona_id;
    clase := 'like';
  else
    quien := new.autor_id;
    clase := 'comentario';
    comentario := new.id;
  end if;

  insert into public.notificaciones_muro (destinatario, actor, publicacion_id, tipo, comentario_id)
  select p.autor_id, quien, p.id, clase, comentario
  from public.publicaciones p
  where p.id = new.publicacion_id and p.autor_id <> quien
  on conflict do nothing;
  return null;
end;
$$;
revoke all on function privado.notificar_interaccion_muro() from public, anon, authenticated;

create trigger notificar_like_muro after insert or delete on public.me_gusta
  for each row execute function privado.notificar_interaccion_muro();
create trigger notificar_comentario_muro after insert on public.comentarios
  for each row execute function privado.notificar_interaccion_muro();

create function public.leer_notificaciones(ids uuid[]) returns void
language sql security definer set search_path = '' as $$
  update public.notificaciones_muro n
  set leida = true
  where n.id = any(ids) and not n.leida
    and n.destinatario = (select auth.uid()) and (select privado.sesion_verificada())
    and privado.sin_bloqueo(n.actor)
    and (n.publicacion_id is null or exists (
      select from public.publicaciones p where p.id = n.publicacion_id
        and privado.sin_bloqueo(p.autor_id) and privado.original_visible(p.repost_de)));
$$;
revoke all on function public.leer_notificaciones(uuid[]) from public, anon, authenticated;
grant execute on function public.leer_notificaciones(uuid[]) to authenticated;

-- Contrato cliente: postgres_changes con event: 'INSERT'. La publicación es compartida
-- y PostgreSQL configura las operaciones por publicación, no por tabla.
-- DELETE no aplica RLS en Realtime: la única identidad replicada es un UUID aleatorio.
alter table public.notificaciones_muro replica identity default;
alter publication supabase_realtime add table public.notificaciones_muro;

-- Apuntar a la publicación nueva permite abrir la cita.
create function privado.notificar_compartido() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.notificaciones_muro (destinatario, actor, publicacion_id, tipo)
  select p.autor_id, new.autor_id, new.id,
    case when new.texto = '' then 'repost' else 'cita' end
  from public.publicaciones p
  where p.id = new.repost_de and p.autor_id <> new.autor_id;
  return null;
end;
$$;
revoke all on function privado.notificar_compartido() from public, anon, authenticated;
create trigger notificar_compartido after insert on public.publicaciones
  for each row when (new.repost_de is not null)
  execute function privado.notificar_compartido();

-- Desvincular solo estos avisos antes del CASCADE de likes y comentarios.
create function privado.conservar_aviso_compartido() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.notificaciones_muro set publicacion_id = null
  where publicacion_id = old.id and tipo in ('repost','cita');
  return old;
end;
$$;
revoke all on function privado.conservar_aviso_compartido() from public, anon, authenticated;
create trigger conservar_aviso_compartido before delete on public.publicaciones
  for each row when (old.repost_de is not null)
  execute function privado.conservar_aviso_compartido();
