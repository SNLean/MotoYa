-- Publicaciones del inicio, sus «me gusta» y sus comentarios (decisión
-- docs/decisiones/0028, paso 4).
--
-- Todo lo publicado lo ve cualquier persona con sesión (es el muro de la comunidad); cada
-- persona publica, comenta y pone «me gusta» solo en nombre propio, y saca solo sus «me
-- gusta». Nadie edita ni borra publicaciones ni comentarios desde la app (la app todavía no
-- lo ofrece). Un repost apunta siempre a la publicación original, nunca a otro repost.
--
-- Para crearla: Supabase > SQL Editor > pegar este archivo > Run (después de perfiles.sql).

create table if not exists public.publicaciones (
  id uuid primary key default gen_random_uuid(),
  autor_id uuid not null references public.perfiles (id) on delete cascade,
  texto text not null default '',
  creada_en timestamptz not null default now(),
  -- Si es un repost, la publicación original.
  repost_de uuid references public.publicaciones (id) on delete cascade,
  -- Una publicación tiene texto (hasta 1000); un repost no.
  constraint texto_o_repost check (
    (repost_de is null and char_length(btrim(texto)) between 1 and 1000)
    or (repost_de is not null and (texto = '' or (btrim(texto) <> '' and char_length(texto) <= 1000)))
  )
);
create index if not exists publicaciones_creada_en on public.publicaciones (creada_en desc);
create index if not exists publicaciones_repost_de on public.publicaciones (repost_de);
create index if not exists publicaciones_autor on public.publicaciones (autor_id);

create table if not exists public.me_gusta (
  publicacion_id uuid not null references public.publicaciones (id) on delete cascade,
  persona_id uuid not null references public.perfiles (id) on delete cascade,
  creado_en timestamptz not null default now(),
  primary key (publicacion_id, persona_id)
);
create index if not exists me_gusta_persona on public.me_gusta (persona_id);

create table if not exists public.comentarios (
  id uuid primary key default gen_random_uuid(),
  publicacion_id uuid not null references public.publicaciones (id) on delete cascade,
  autor_id uuid not null references public.perfiles (id) on delete cascade,
  texto text not null check (char_length(btrim(texto)) between 1 and 1000),
  creado_en timestamptz not null default now()
);
create index if not exists comentarios_publicacion on public.comentarios (publicacion_id);
create index if not exists comentarios_autor on public.comentarios (autor_id);

-- Un repost de un repost no vale: hay que compartir la original (la app ya lo hace).
create or replace function public.repost_a_la_original()
  returns trigger
  language plpgsql
  security invoker
  set search_path = ''
as $$
begin
  if new.repost_de is not null and exists (
    select 1 from public.publicaciones p where p.id = new.repost_de and p.repost_de is not null
  ) then
    raise exception 'Un repost tiene que apuntar a la publicación original.'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

revoke execute on function public.repost_a_la_original() from public, anon, authenticated;

drop trigger if exists repost_a_la_original on public.publicaciones;
create trigger repost_a_la_original
  before insert on public.publicaciones
  for each row execute function public.repost_a_la_original();

alter table public.publicaciones enable row level security;
alter table public.me_gusta enable row level security;
alter table public.comentarios enable row level security;

revoke all on table public.publicaciones from anon, authenticated;
revoke all on table public.me_gusta from anon, authenticated;
revoke all on table public.comentarios from anon, authenticated;
grant select, insert on table public.publicaciones to authenticated;
grant select, insert, delete on table public.me_gusta to authenticated;
grant select, insert on table public.comentarios to authenticated;

create policy "Con sesión se ven las publicaciones"
  on public.publicaciones for select
  to authenticated
  using (true);

create policy "Cada persona publica en nombre propio"
  on public.publicaciones for insert
  to authenticated
  with check ((select auth.uid()) = autor_id);

create policy "Con sesión se ven los me gusta"
  on public.me_gusta for select
  to authenticated
  using (true);

create policy "Cada persona pone sus me gusta"
  on public.me_gusta for insert
  to authenticated
  with check ((select auth.uid()) = persona_id);

create policy "Cada persona saca sus me gusta"
  on public.me_gusta for delete
  to authenticated
  using ((select auth.uid()) = persona_id);

create policy "Con sesión se ven los comentarios"
  on public.comentarios for select
  to authenticated
  using (true);

create policy "Cada persona comenta en nombre propio"
  on public.comentarios for insert
  to authenticated
  with check ((select auth.uid()) = autor_id);
