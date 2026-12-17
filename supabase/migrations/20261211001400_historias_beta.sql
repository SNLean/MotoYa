-- La beta sirve los medios desde la VPS. Conservar los objetos del bucket anterior,
-- pero cerrar su acceso y mantener la firma que consultan los clientes anteriores.
update storage.buckets set public = false where id = 'historias';
drop policy if exists historias_crear on storage.objects;
drop policy if exists historias_ver on storage.objects;
drop policy if exists historias_borrar on storage.objects;
create policy historias_bucket_retirado on storage.objects as restrictive for all
  using (bucket_id <> 'historias') with check (bucket_id <> 'historias');

create or replace function public.historias_activas()
returns table(ruta text, creada timestamptz)
language sql stable security invoker set search_path = '' as $$
  select null::text, null::timestamptz where false
$$;
revoke all on function public.historias_activas() from public, anon;
grant execute on function public.historias_activas() to authenticated;

create table public.historias (
  id uuid primary key,
  autor uuid not null references public.perfiles (id) on delete cascade,
  creada timestamptz not null default now(),
  tipo text not null check (tipo in ('foto', 'video'))
);
create index historias_por_autor on public.historias (autor, creada desc);
alter table public.historias enable row level security;
revoke all on public.historias from public, anon, authenticated, service_role;
grant select on public.historias to service_role;

create table privado.historias_vistas (
  historia_id uuid not null references public.historias (id) on delete cascade,
  persona_id uuid not null references public.perfiles (id) on delete cascade,
  corazon boolean not null default false,
  primary key (historia_id, persona_id)
);
create index historias_vistas_por_persona on privado.historias_vistas (persona_id);

create table privado.historias_exclusiones (
  autor uuid not null references public.perfiles (id) on delete cascade,
  persona uuid not null references public.perfiles (id) on delete cascade,
  primary key (autor, persona),
  check (autor <> persona)
);
create index historias_exclusiones_por_persona on privado.historias_exclusiones (persona);
alter table privado.historias_vistas enable row level security;
alter table privado.historias_exclusiones enable row level security;
revoke all on privado.historias_vistas, privado.historias_exclusiones
  from public, anon, authenticated, service_role;

-- Se llama desde funciones SECURITY DEFINER, después de verificar la sesión.
create function privado.historia_visible_a_amigo(autor uuid, creada timestamptz)
returns boolean
language sql stable set search_path = '' as $$
  select creada > now() - interval '24 hours'
    and privado.sin_bloqueo(autor)
    and exists (
      select from public.amistades a
      where a.persona_a = least(autor, (select auth.uid()))
        and a.persona_b = greatest(autor, (select auth.uid()))
    )
    and not exists (
      select from privado.historias_exclusiones e
      where e.autor = historia_visible_a_amigo.autor and e.persona = (select auth.uid())
    )
$$;
revoke all on function privado.historia_visible_a_amigo(uuid, timestamptz)
  from public, anon, authenticated, service_role;

create function public.historias_listar(archivo boolean default false)
returns table(id uuid, autor uuid, creada timestamptz, tipo text, vista boolean, corazon boolean)
language sql stable security definer set search_path = '' as $$
  select h.id, h.autor, h.creada, h.tipo, v.persona_id is not null, coalesce(v.corazon, false)
  from public.historias h
  left join privado.historias_vistas v on v.historia_id = h.id and v.persona_id = (select auth.uid())
  where (select privado.sesion_verificada()) and (
    (archivo and h.autor = (select auth.uid()) and h.creada <= now() - interval '24 hours')
    or (not archivo and
      ((h.autor = (select auth.uid()) and h.creada > now() - interval '24 hours')
        or privado.historia_visible_a_amigo(h.autor, h.creada)))
  )
  order by h.creada desc, h.id
$$;

-- El backend autentica al propietario, valida el medio y usa el mismo UUID para el archivo.
create function public.historias_publicar(historia uuid, medio text, propietario uuid)
returns uuid
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.historias (id, autor, tipo) values (historia, propietario, medio)
  on conflict (id) do nothing;

  if not exists (
    select from public.historias h where h.id = historia and h.autor = propietario and h.tipo = medio
  ) then
    raise exception 'El identificador de historia ya está en uso.' using errcode = 'unique_violation';
  end if;
  return historia;
end;
$$;

create function public.historias_permitida(historia uuid)
returns boolean
language sql stable security definer set search_path = '' as $$
  select (select privado.sesion_verificada()) and exists (
    select from public.historias h
    where h.id = historia
      and (h.autor = (select auth.uid()) or privado.historia_visible_a_amigo(h.autor, h.creada))
  )
$$;

create function public.historias_borrar(historia uuid)
returns boolean
language sql security definer set search_path = '' as $$
  with borrada as (
    delete from public.historias h where h.id = historia
      and h.autor = (select auth.uid()) and (select privado.sesion_verificada())
    returning h.id
  )
  select exists (select from borrada)
$$;

create function public.historias_ver(historia uuid)
returns void
language sql security definer set search_path = '' as $$
  insert into privado.historias_vistas (historia_id, persona_id)
  select h.id, (select auth.uid()) from public.historias h
  where h.id = historia and (select privado.sesion_verificada())
    and privado.historia_visible_a_amigo(h.autor, h.creada)
  on conflict (historia_id, persona_id) do nothing
$$;

create function public.historias_reaccionar(historia uuid, activo boolean)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if activo then
    insert into privado.historias_vistas (historia_id, persona_id, corazon)
    select h.id, (select auth.uid()), true from public.historias h
    where h.id = historia and (select privado.sesion_verificada())
      and privado.historia_visible_a_amigo(h.autor, h.creada)
    on conflict (historia_id, persona_id) do update set corazon = excluded.corazon;
    if not found then
      raise exception 'No se puede reaccionar a esta historia.' using errcode = 'insufficient_privilege';
    end if;
  elsif activo is false then
    update privado.historias_vistas v set corazon = false
    from public.historias h
    where h.id = historia and h.id = v.historia_id and v.persona_id = (select auth.uid())
      and (select privado.sesion_verificada())
      and privado.historia_visible_a_amigo(h.autor, h.creada);
  end if;
end;
$$;

create function public.historias_actividad(historia uuid)
returns table(persona uuid, corazon boolean)
language sql stable security definer set search_path = '' as $$
  select v.persona_id, v.corazon
  from public.historias h join privado.historias_vistas v on v.historia_id = h.id
  where h.id = historia and h.autor = (select auth.uid()) and (select privado.sesion_verificada())
  order by v.persona_id
$$;

create function public.historias_ocultos()
returns setof uuid
language plpgsql stable security definer set search_path = '' as $$
begin
  perform privado.exigir_sesion_verificada();
  return query
    select e.persona from privado.historias_exclusiones e
    where e.autor = (select auth.uid())
    order by e.persona;
end;
$$;

create function public.historias_ocultar(personas uuid[])
returns void
language plpgsql security definer set search_path = '' as $$
declare
  propietario uuid := auth.uid();
begin
  perform privado.exigir_sesion_verificada();
  if personas is null then
    raise exception 'Se requiere una lista de personas.' using errcode = 'invalid_parameter_value';
  end if;

  -- Serializa reemplazos del mismo autor incluso cuando la lista anterior estaba vacía.
  perform from public.perfiles p where p.id = propietario for no key update;
  delete from privado.historias_exclusiones e where e.autor = propietario;
  insert into privado.historias_exclusiones (autor, persona)
  select distinct propietario, excluida from unnest(personas) as lista(excluida);
end;
$$;

revoke all on function public.historias_publicar(uuid, text, uuid)
  from public, anon, authenticated, service_role;
grant execute on function public.historias_publicar(uuid, text, uuid) to service_role;

revoke all on function public.historias_listar(boolean), public.historias_permitida(uuid),
  public.historias_borrar(uuid), public.historias_ver(uuid), public.historias_reaccionar(uuid, boolean),
  public.historias_actividad(uuid), public.historias_ocultos(), public.historias_ocultar(uuid[])
  from public, anon, authenticated, service_role;
grant execute on function public.historias_listar(boolean), public.historias_permitida(uuid),
  public.historias_borrar(uuid), public.historias_ver(uuid), public.historias_reaccionar(uuid, boolean),
  public.historias_actividad(uuid), public.historias_ocultos(), public.historias_ocultar(uuid[])
  to authenticated;

alter table public.mensajes add column historia_id uuid references public.historias (id) on delete set null;
create index mensajes_por_historia on public.mensajes (historia_id) where historia_id is not null;

create function privado.validar_respuesta_a_historia()
returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select privado.sesion_verificada()) and new.autor_id = (select auth.uid())
    and exists (
      select from public.historias h
      join public.chats c on c.id = new.chat_id and c.tipo = 'directo'
      join public.chat_miembros destinatario on destinatario.chat_id = c.id and destinatario.persona_id = h.autor
      join public.chat_miembros remitente on remitente.chat_id = c.id and remitente.persona_id = new.autor_id
      where h.id = new.historia_id and h.autor <> new.autor_id
        and privado.historia_visible_a_amigo(h.autor, h.creada)
    ) then
    return new;
  end if;

  raise exception 'No se puede responder a esta historia en este chat.' using errcode = 'insufficient_privilege';
end;
$$;
revoke all on function privado.validar_respuesta_a_historia() from public, anon, authenticated, service_role;

create trigger validar_respuesta_a_historia before insert on public.mensajes
for each row when (new.historia_id is not null)
execute function privado.validar_respuesta_a_historia();
