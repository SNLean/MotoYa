begin;

-- Alta y baja del dueño exclusivamente por SQL. No hay altas implícitas.
create table privado.administradores_promociones (
  persona_id uuid primary key references public.perfiles(id) on delete cascade
);

create table privado.promociones (
  publicacion_id uuid primary key references public.publicaciones(id) on delete cascade,
  marca text not null check (char_length(marca) between 1 and 60 and marca !~ '[[:cntrl:]]'),
  activa boolean not null,
  impresiones bigint not null default 0,
  alcance bigint not null default 0,
  clics bigint not null default 0
);

-- Dos lugares físicos por lector, día argentino y autor, aun entre sesiones.
-- Quitar la promoción no devuelve el cupo ni permite confirmar si se vuelve a crear.
create table privado.asignaciones_promociones (
  lector uuid not null references public.perfiles(id) on delete cascade,
  dia date not null,
  autor uuid not null references public.perfiles(id) on delete cascade,
  turno smallint not null check (turno in (1,2)),
  publicacion_id uuid references privado.promociones on delete set null,
  sesion uuid not null,
  asignada_en timestamptz not null default clock_timestamp(),
  vista boolean not null default false,
  clic boolean not null default false,
  primary key (lector,dia,autor,turno)
);
create index asignaciones_por_dia on privado.asignaciones_promociones(dia);
create index asignaciones_por_publicacion on privado.asignaciones_promociones(publicacion_id);
create index asignaciones_por_autor on privado.asignaciones_promociones(autor);

alter table privado.administradores_promociones enable row level security;
alter table privado.promociones enable row level security;
alter table privado.asignaciones_promociones enable row level security;
revoke all on privado.administradores_promociones, privado.promociones,
  privado.asignaciones_promociones from public, anon, authenticated, service_role;

-- Una vista aplica las políticas de su propietario, incluso dentro de las
-- RPC definer. El permiso de creación sólo existe dentro de esta transacción.
create view privado.originales_del_lector as
  select id, autor_id from public.publicaciones where repost_de is null;
grant create on schema privado to authenticated;
alter view privado.originales_del_lector owner to authenticated;
revoke create on schema privado from authenticated;

create function public.soy_admin_promociones() returns boolean
language plpgsql stable security definer set search_path = '' as $$
begin
  if privado.sesion_verificada() is not true then
    raise insufficient_privilege using message = 'Sesión no verificada';
  end if;
  return exists (select from privado.administradores_promociones where persona_id = auth.uid());
end $$;

create function public.administrar_promociones() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.soy_admin_promociones() then raise insufficient_privilege; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object(
    'id',publicacion_id,'marca',marca,'activa',activa,
    'impresiones',impresiones,'alcance',alcance,'clics',clics
  ) order by marca,publicacion_id),'[]'::jsonb) from privado.promociones);
end $$;

create function public.configurar_promocion(publicacion uuid, marca text, activa boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  autor uuid;
begin
  if not public.soy_admin_promociones() then raise insufficient_privilege; end if;
  select autor_id into autor from privado.originales_del_lector where id = publicacion;
  if not found then
    raise exception 'Se requiere una publicación original visible';
  end if;
  -- Una sola identidad activa por cuenta y por marca para que no se multiplique el cupo.
  if activa then
    perform pg_advisory_xact_lock(150002,1);
    if exists (select from privado.promociones m join public.publicaciones p on p.id = m.publicacion_id
      where m.activa and p.id <> publicacion
      and (p.autor_id = autor) <> (lower(m.marca) = lower(btrim($2)))) then
      raise exception 'La marca y su cuenta no coinciden' using errcode = '23505';
    end if;
  end if;
  insert into privado.promociones(publicacion_id,marca,activa)
  values (publicacion,btrim(marca),activa)
  on conflict (publicacion_id) do update set marca = excluded.marca, activa = excluded.activa;
end $$;

create function public.quitar_promocion(publicacion uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.soy_admin_promociones() then raise insufficient_privilege; end if;
  delete from privado.promociones where publicacion_id = publicacion;
end $$;

create function public.promociones_visibles() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if privado.sesion_verificada() is not true then raise insufficient_privilege; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object(
    'id',p.id,'marca',m.marca,'autor',p.autor_id
  ) order by p.id),'[]'::jsonb)
  from privado.promociones m join privado.originales_del_lector p on p.id = m.publicacion_id
  where m.activa);
end $$;

create function public.elegir_promocion(excluir uuid[], anterior uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  yo uuid := auth.uid();
  hoy date := (statement_timestamp() at time zone 'America/Argentina/Buenos_Aires')::date;
  elegida record;
  ultima uuid;
begin
  if privado.sesion_verificada() is not true then raise insufficient_privilege; end if;
  perform pg_advisory_xact_lock(hashtextextended(yo::text, 150002));
  delete from privado.asignaciones_promociones where dia < hoy;
  select autor into ultima from privado.asignaciones_promociones
    where lector = yo and dia = hoy order by asignada_en desc limit 1;

  -- Un boleto por autor, aunque tenga muchas publicaciones aprobadas.
  with cupos as (
    select autor, count(*) usados from privado.asignaciones_promociones
    where lector = yo and dia = hoy group by autor
  ), candidatas as (
    select distinct on (p.autor_id) p.id, p.autor_id, coalesce(c.usados,0) usados,
      nullif(lower(btrim(a.ciudad)),'') = lower(btrim(l.ciudad)) as local
    from privado.promociones m
    join privado.originales_del_lector p on p.id = m.publicacion_id
    join public.perfiles_publicos a on a.id = p.autor_id
    join public.perfiles_publicos l on l.id = yo
    left join cupos c on c.autor = p.autor_id
    where m.activa and p.autor_id <> yo and p.autor_id is distinct from anterior
      and p.autor_id is distinct from ultima
      and coalesce(c.usados,0) < 2
      and not exists (select from unnest(excluir) x where x = p.id)
    order by p.autor_id, random()
  )
  select c.*, m.marca into elegida from candidatas c
  join privado.promociones m on m.publicacion_id = c.id and m.activa
  order by c.local is true desc, c.usados, random()
  limit 1 for share of m;
  if not found then return null; end if;

  insert into privado.asignaciones_promociones(lector,dia,autor,turno,publicacion_id,sesion)
  values (yo,hoy,elegida.autor_id,elegida.usados+1,elegida.id,privado.sesion_actual())
  on conflict do nothing;
  if not found then return null; end if;
  return jsonb_build_object('id',elegida.id,'marca',elegida.marca);
end $$;

create function public.registrar_promocion(publicacion uuid, clic boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  yo uuid := auth.uid();
  hoy date := (statement_timestamp() at time zone 'America/Argentina/Buenos_Aires')::date;
  asignada privado.asignaciones_promociones%rowtype;
  primera boolean;
begin
  if privado.sesion_verificada() is not true then raise insufficient_privilege; end if;
  perform pg_advisory_xact_lock(hashtextextended(yo::text, 150002));
  -- El cliente identifica la última asignación de esa publicación en su sesión.
  select s.* into asignada from privado.asignaciones_promociones s
  join privado.promociones m on m.publicacion_id = s.publicacion_id
  join privado.originales_del_lector p on p.id = m.publicacion_id
  where s.lector = yo and s.dia = hoy and s.sesion = privado.sesion_actual()
    and s.publicacion_id = publicacion and m.activa
  order by s.turno desc limit 1 for update of m,s;
  if not found or (asignada.vista and (asignada.clic or clic is not true)) then return; end if;

  -- Alcance acumulado en lectores únicos por publicación y día, sin historial.
  primera := not exists (select from privado.asignaciones_promociones
    where lector = yo and dia = hoy and publicacion_id = publicacion and vista);
  update privado.asignaciones_promociones s set vista = true, clic = s.clic or $2 is true
    where lector = yo and dia = hoy and autor = asignada.autor and turno = asignada.turno;
  update privado.promociones set
    impresiones = impresiones + (not asignada.vista)::int,
    alcance = alcance + primera::int,
    clics = clics + ($2 is true and not asignada.clic)::int
    where publicacion_id = publicacion;
end $$;

revoke all on function public.soy_admin_promociones(), public.administrar_promociones(),
  public.configurar_promocion(uuid,text,boolean), public.quitar_promocion(uuid),
  public.promociones_visibles(), public.elegir_promocion(uuid[],uuid),
  public.registrar_promocion(uuid,boolean) from public, anon, service_role;
grant execute on function public.soy_admin_promociones(), public.administrar_promociones(),
  public.configurar_promocion(uuid,text,boolean), public.quitar_promocion(uuid),
  public.promociones_visibles(), public.elegir_promocion(uuid[],uuid),
  public.registrar_promocion(uuid,boolean) to authenticated;

-- También purgar sin tráfico en Supabase. El reloj del cron está en UTC.
do $$
begin
  if exists (select from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('purgar-asignaciones-promociones','5 3 * * *',
      $purga$delete from privado.asignaciones_promociones
      where dia < (statement_timestamp() at time zone 'America/Argentina/Buenos_Aires')::date;$purga$);
  end if;
end $$;

commit;
