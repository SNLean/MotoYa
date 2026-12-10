-- Market: artículos en venta y sus fotos en Supabase Storage (decisión
-- docs/decisiones/0028, paso 5; fotos: decisión 0025).
--
-- Los artículos los ve cualquier persona con sesión; cada persona publica, edita, marca
-- vendido y borra solo los suyos. Un vendido sigue a la vista 10 minutos
-- (VENDIDO_A_LA_VISTA_MS en src/lib/vendidos.ts) y después solo lo ve quien lo vende, cuya
-- app lo borra con sus fotos. Un vendido no se edita (solo se puede desmarcar).
--
-- Las fotos van al bucket privado `fotos-articulos`, en la carpeta de quien vende
-- (`<id de la cuenta>/<archivo>.jpg`): se ven solo con sesión, por direcciones firmadas que
-- vencen. Ya llegan recodificadas en JPEG y sin EXIF desde el teléfono.
--
-- Para crearla: Supabase > SQL Editor > pegar este archivo > Run (después de perfiles.sql).

-- Cada foto de un artículo está en la carpeta de quien lo vende.
create or replace function public.fotos_de_quien_vende(vendedor uuid, fotos text[])
  returns boolean
  language sql
  immutable
  set search_path = ''
as $$
  select not exists (
    select 1 from unnest(fotos) as f
    where f !~ ('^' || vendedor::text || '/[A-Za-z0-9_-]+\.jpg$')
  );
$$;

create table if not exists public.articulos (
  id uuid primary key default gen_random_uuid(),
  vendedor_id uuid not null references public.perfiles (id) on delete cascade,
  titulo text not null check (char_length(btrim(titulo)) between 1 and 60),
  -- En pesos argentinos.
  precio bigint not null check (precio > 0),
  -- Precio antes de una rebaja: solo mientras el precio sea menor.
  precio_anterior bigint check (precio_anterior > precio),
  categoria text not null
    check (categoria in ('Motos', 'Repuestos', 'Indumentaria', 'Accesorios', 'Otros')),
  estado text not null check (estado in ('Nuevo', 'Usado')),
  descripcion text not null default '' check (char_length(descripcion) <= 500),
  ubicacion text not null check (char_length(btrim(ubicacion)) between 1 and 60),
  -- En orden; la primera es la portada. Rutas dentro del bucket fotos-articulos.
  fotos text[] not null check (
    cardinality(fotos) between 1 and 10 and public.fotos_de_quien_vende(vendedor_id, fotos)
  ),
  creado_en timestamptz not null default now(),
  vendido_en timestamptz
);
create index if not exists articulos_creado_en on public.articulos (creado_en desc);
create index if not exists articulos_vendedor on public.articulos (vendedor_id);

-- Un vendido no se edita (solo se desmarca), y la hora de la venta la pone la base.
create or replace function public.reglas_de_articulo()
  returns trigger
  language plpgsql
  security invoker
  set search_path = ''
as $$
begin
  if old.vendido_en is not null and new.vendido_en is not null then
    raise exception 'Un artículo vendido no se edita.' using errcode = 'check_violation';
  end if;
  if old.vendido_en is not null and (
    new.titulo, new.precio, new.precio_anterior, new.categoria, new.estado,
    new.descripcion, new.ubicacion, new.fotos
  ) is distinct from (
    old.titulo, old.precio, old.precio_anterior, old.categoria, old.estado,
    old.descripcion, old.ubicacion, old.fotos
  ) then
    raise exception 'Un artículo vendido no se edita.' using errcode = 'check_violation';
  end if;
  if old.vendido_en is null and new.vendido_en is not null then
    new.vendido_en := now();
  end if;
  return new;
end;
$$;

revoke execute on function public.reglas_de_articulo() from public, anon, authenticated;

drop trigger if exists reglas_de_articulo on public.articulos;
create trigger reglas_de_articulo
  before update on public.articulos
  for each row execute function public.reglas_de_articulo();

alter table public.articulos enable row level security;

revoke all on table public.articulos from anon, authenticated;
grant select, insert, delete on table public.articulos to authenticated;
grant update (
  titulo, precio, precio_anterior, categoria, estado, descripcion, ubicacion, fotos, vendido_en
) on table public.articulos to authenticated;

-- Los vendidos hace más de 10 minutos solo los ve quien vende (para borrarlos).
create policy "Con sesión se ven los artículos a la venta"
  on public.articulos for select
  to authenticated
  using (
    vendido_en is null
    or vendido_en > now() - interval '10 minutes'
    or (select auth.uid()) = vendedor_id
  );

create policy "Cada persona publica sus artículos"
  on public.articulos for insert
  to authenticated
  with check ((select auth.uid()) = vendedor_id and vendido_en is null);

create policy "Cada persona edita sus artículos"
  on public.articulos for update
  to authenticated
  using ((select auth.uid()) = vendedor_id)
  with check ((select auth.uid()) = vendedor_id);

create policy "Cada persona borra sus artículos"
  on public.articulos for delete
  to authenticated
  using ((select auth.uid()) = vendedor_id);

-- Fotos: bucket privado, solo JPEG de hasta 2 MB.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos-articulos', 'fotos-articulos', false, 2097152, array['image/jpeg'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Con sesión se ven las fotos de los artículos" on storage.objects;
create policy "Con sesión se ven las fotos de los artículos"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'fotos-articulos');

drop policy if exists "Cada persona sube fotos a su carpeta" on storage.objects;
create policy "Cada persona sube fotos a su carpeta"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'fotos-articulos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Cada persona borra fotos de su carpeta" on storage.objects;
create policy "Cada persona borra fotos de su carpeta"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'fotos-articulos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
