-- Chats directos y de grupo, con sus mensajes (decisión docs/decisiones/0028, paso 7).
--
-- Quién ve qué: un chat, sus integrantes y sus mensajes los ven solo quienes están en ese
-- chat. Cada persona escribe solo en nombre propio y solo en sus chats. Nadie edita ni borra
-- mensajes (la app todavía no lo ofrece).
--
-- Los chats no se crean con INSERT: se crean con dos funciones que validan las reglas.
-- - abrir_chat_directo(persona): devuelve el chat con esa persona, o lo crea (uno solo por par).
-- - crear_grupo(nombre, miembros): crea un grupo con quien lo crea y personas que son sus amigas.
--
-- Realtime: `mensajes` va en la publicación `supabase_realtime`. Los cambios en vivo
-- (postgres_changes) respetan la RLS: a cada persona le llegan solo los mensajes de sus chats.
--
-- Para crearla: Supabase > SQL Editor > pegar este archivo > Run (después de perfiles.sql
-- y amistades.sql).

create table if not exists public.chats (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('directo', 'grupo')),
  nombre text check (nombre is null or char_length(btrim(nombre)) between 1 and 40),
  -- Solo para los directos: el par de personas, para que haya uno solo por par.
  par_directo text unique,
  creado_por uuid references public.perfiles (id) on delete set null,
  creado_en timestamptz not null default now(),
  constraint nombre_segun_tipo check ((tipo = 'grupo') = (nombre is not null)),
  constraint par_segun_tipo check ((tipo = 'directo') = (par_directo is not null))
);

create table if not exists public.chat_miembros (
  chat_id uuid not null references public.chats (id) on delete cascade,
  persona_id uuid not null references public.perfiles (id) on delete cascade,
  primary key (chat_id, persona_id)
);
create index if not exists chat_miembros_persona on public.chat_miembros (persona_id);

create table if not exists public.mensajes (
  id uuid primary key default gen_random_uuid(),
  chat_id uuid not null references public.chats (id) on delete cascade,
  autor_id uuid not null references public.perfiles (id) on delete cascade,
  texto text not null check (char_length(btrim(texto)) between 1 and 1000),
  enviado_en timestamptz not null default now()
);
create index if not exists mensajes_chat on public.mensajes (chat_id, enviado_en);

-- Si la persona con sesión está en el chat. Security definer para que las políticas de
-- chat_miembros no se llamen a sí mismas; va en el esquema `privado`, que la API no expone,
-- así que solo la usan las políticas.
create schema if not exists privado;
revoke all on schema privado from public, anon;
grant usage on schema privado to authenticated;

create or replace function privado.estoy_en_el_chat(chat uuid)
  returns boolean
  language sql
  stable
  security definer
  set search_path = ''
as $$
  select exists (
    select 1 from public.chat_miembros m
    where m.chat_id = chat and m.persona_id = (select auth.uid())
  );
$$;

revoke execute on function privado.estoy_en_el_chat(uuid) from public, anon;
grant execute on function privado.estoy_en_el_chat(uuid) to authenticated;

-- Las dos funciones que crean chats son security definer a propósito: se llaman por RPC,
-- validan quién llama con auth.uid() y son la única forma de crear chats e integrantes.
-- El Security Advisor las marca («authenticated_security_definer_function_executable»):
-- es aceptado y queda anotado en docs/modelo-de-datos.md.
create or replace function public.abrir_chat_directo(persona uuid)
  returns uuid
  language plpgsql
  security definer
  set search_path = ''
as $$
declare
  yo uuid := (select auth.uid());
  par text;
  chat uuid;
begin
  -- Sin el código del mail, la sesión no hace nada (supabase/schemas/codigo_de_ingreso.sql).
  perform privado.exigir_sesion_verificada();
  if yo is null then
    raise exception 'Se necesita una sesión.' using errcode = 'insufficient_privilege';
  end if;
  if persona is null or persona = yo
     or not exists (select 1 from public.perfiles p where p.id = persona) then
    raise exception 'No se puede abrir ese chat.' using errcode = 'check_violation';
  end if;
  par := least(yo, persona)::text || ':' || greatest(yo, persona)::text;
  select c.id into chat from public.chats c where c.par_directo = par;
  if chat is null then
    insert into public.chats (tipo, par_directo, creado_por)
      values ('directo', par, yo)
      on conflict (par_directo) do nothing
      returning id into chat;
    -- Si otra persona lo creó en el mismo instante, se usa ese.
    if chat is null then
      select c.id into chat from public.chats c where c.par_directo = par;
    else
      insert into public.chat_miembros (chat_id, persona_id) values (chat, yo), (chat, persona);
    end if;
  end if;
  return chat;
end;
$$;

revoke execute on function public.abrir_chat_directo(uuid) from public, anon;
grant execute on function public.abrir_chat_directo(uuid) to authenticated;

create or replace function public.crear_grupo(nombre text, miembros uuid[])
  returns uuid
  language plpgsql
  security definer
  set search_path = ''
as $$
declare
  yo uuid := (select auth.uid());
  otros uuid[];
  chat uuid;
begin
  -- Sin el código del mail, la sesión no hace nada (supabase/schemas/codigo_de_ingreso.sql).
  perform privado.exigir_sesion_verificada();
  if yo is null then
    raise exception 'Se necesita una sesión.' using errcode = 'insufficient_privilege';
  end if;
  select coalesce(array_agg(distinct m), '{}') into otros
    from unnest(miembros) m where m is not null and m <> yo;
  if cardinality(otros) = 0 then
    raise exception 'Un grupo necesita al menos una persona más.' using errcode = 'check_violation';
  end if;
  -- Solo se suma a amigas o amigos de quien crea el grupo.
  if exists (
    select 1 from unnest(otros) m
    where not exists (
      select 1 from public.amistades a
      where a.persona_a = least(yo, m) and a.persona_b = greatest(yo, m)
    )
  ) then
    raise exception 'Solo podés sumar a tus amigos.' using errcode = 'check_violation';
  end if;
  insert into public.chats (tipo, nombre, creado_por)
    values ('grupo', btrim(nombre), yo)
    returning id into chat;
  insert into public.chat_miembros (chat_id, persona_id)
    select chat, m from unnest(array_append(otros, yo)) m;
  return chat;
end;
$$;

revoke execute on function public.crear_grupo(text, uuid[]) from public, anon;
grant execute on function public.crear_grupo(text, uuid[]) to authenticated;

alter table public.chats enable row level security;
alter table public.chat_miembros enable row level security;
alter table public.mensajes enable row level security;

revoke all on table public.chats from anon, authenticated;
revoke all on table public.chat_miembros from anon, authenticated;
revoke all on table public.mensajes from anon, authenticated;
grant select on table public.chats to authenticated;
grant select on table public.chat_miembros to authenticated;
grant select, insert on table public.mensajes to authenticated;

create policy "Se ven los chats propios"
  on public.chats for select
  to authenticated
  using ((select privado.estoy_en_el_chat(id)));

create policy "Se ven los integrantes de los chats propios"
  on public.chat_miembros for select
  to authenticated
  using ((select privado.estoy_en_el_chat(chat_id)));

create policy "Se ven los mensajes de los chats propios"
  on public.mensajes for select
  to authenticated
  using ((select privado.estoy_en_el_chat(chat_id)));

create policy "Cada persona escribe en nombre propio y en sus chats"
  on public.mensajes for insert
  to authenticated
  with check (
    (select auth.uid()) = autor_id
    and (select privado.estoy_en_el_chat(chat_id))
  );

-- Mensajes en vivo (respetan la RLS de arriba).
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'mensajes'
  ) then
    alter publication supabase_realtime add table public.mensajes;
  end if;
end $$;
