begin;

create table privado.anuncios (
  id uuid primary key default gen_random_uuid(),
  solicitante uuid not null references public.perfiles(id) on delete cascade,
  creado_en timestamptz not null default clock_timestamp(),
  estado text not null check (estado in ('pendiente','activo','pausado','rechazado')),
  marca text not null check (char_length(marca) between 1 and 60 and marca !~ '[[:cntrl:]]'),
  texto text not null check (char_length(texto) between 1 and 2000 and texto ~ '[^[:space:]]'),
  ciudad text check (char_length(ciudad) <= 120),
  provincia text check (char_length(provincia) <= 120),
  enlace text check (char_length(enlace) <= 2048 and enlace ~* '^https://[a-z0-9.-]+(:[0-9]+)?([/?#][^[:space:][:cntrl:]\\]*)?$'),
  inicio date,
  fin date,
  logo text,
  fotos text[] not null check (cardinality(fotos) <= 10),
  video text,
  impresiones bigint not null default 0,
  alcance bigint not null default 0,
  clics bigint not null default 0,
  check (inicio <= fin)
);
create index anuncios_por_solicitante on privado.anuncios(solicitante);
alter table privado.anuncios enable row level security;
revoke all on privado.anuncios from public, anon, authenticated, service_role;

-- La vigencia no modifica el estado editorial. La misma condición rige para
-- entregar el creativo, firmar sus archivos y aceptar una confirmación.
create view privado.anuncios_del_lector as
  select a.* from privado.anuncios a
  where estado = 'activo'
    and (statement_timestamp() at time zone 'America/Argentina/Buenos_Aires')::date
      between coalesce(inicio,'-infinity'::date) and coalesce(fin,'infinity'::date)
    and privado.cuenta_activa(solicitante) and privado.sin_bloqueo(solicitante);
revoke all on privado.anuncios_del_lector from public, anon, authenticated, service_role;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('ads','ads',false,157286400,array['image/jpeg','image/png','image/webp','video/mp4']);

create function privado.archivo_anuncio_propio(ruta text) returns boolean
language sql stable set search_path = '' as $$
  select split_part(ruta,'/',1) = auth.uid()::text
    and ruta ~ '^[0-9a-f-]+/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|jpeg|png|webp|mp4)$'
$$;
create function privado.archivo_anuncio_visible(ruta text) returns boolean
language sql stable security definer set search_path = '' as $$
  select privado.sesion_verificada() and (
    privado.archivo_anuncio_propio(ruta)
    or exists (select from privado.administradores_promociones where persona_id = auth.uid())
    or exists (select from privado.anuncios_del_lector
      where ruta in (logo,video) or ruta = any(fotos)))
$$;
revoke all on function privado.archivo_anuncio_propio(text), privado.archivo_anuncio_visible(text)
  from public, anon, service_role;
grant execute on function privado.archivo_anuncio_propio(text), privado.archivo_anuncio_visible(text)
  to authenticated;

-- Se pueden limpiar cargas fallidas, pero no sustituir el material ya enviado.
create function privado.archivo_anuncio_libre(ruta text) returns boolean
language sql stable security definer set search_path = '' as $$
  select privado.sesion_verificada() and privado.archivo_anuncio_propio(ruta)
    and not exists (select from privado.anuncios where solicitante = auth.uid()
      and (ruta in (logo,video) or ruta = any(fotos)))
$$;
revoke all on function privado.archivo_anuncio_libre(text) from public, anon, service_role;
grant execute on function privado.archivo_anuncio_libre(text) to authenticated;
create policy ads_subir on storage.objects for insert to authenticated
  with check (bucket_id = 'ads' and privado.archivo_anuncio_libre(name));
create policy ads_descartar on storage.objects for delete to authenticated
  using (bucket_id = 'ads' and privado.archivo_anuncio_libre(name));
create policy ads_leer on storage.objects for select to authenticated
  using (bucket_id = 'ads' and privado.archivo_anuncio_visible(name));

create function public.guardar_anuncio(datos jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  admin boolean := public.soy_admin_promociones();
  nuevo uuid;
  imagenes text[] := '{}';
  icono text := nullif(btrim(datos->>'logo'),'');
  clip text := nullif(btrim(datos->>'video'),'');
  desde text := nullif(btrim(datos->>'inicio'),'');
  hasta text := nullif(btrim(datos->>'fin'),'');
  ruta text;
begin
  if jsonb_typeof(datos) is distinct from 'object'
    or exists (select from jsonb_each(datos - 'fotos') where jsonb_typeof(value) not in ('string','null'))
    or desde !~ '^\d{4}-\d{2}-\d{2}$' or hasta !~ '^\d{4}-\d{2}-\d{2}$' then
    raise invalid_parameter_value using message = 'Datos de anuncio inválidos';
  end if;
  if datos->>'fotos' <> '' then
    imagenes := array(select jsonb_array_elements_text(datos->'fotos'));
  end if;
  if cardinality(imagenes) > 10 or array_position(imagenes,null) is not null
    or clip !~ '\.mp4$' or icono ~ '\.mp4$' or exists (
      select from unnest(imagenes) f where f ~ '\.mp4$') then
    raise invalid_parameter_value using message = 'Formato de archivo inválido';
  end if;
  foreach ruta in array array_remove(imagenes || array[icono,clip],null) loop
    if not privado.archivo_anuncio_propio(ruta) or not exists (
      select from storage.objects o where o.bucket_id = 'ads' and o.name = ruta
        and (o.metadata->>'size')::bigint between 1 and
          case when ruta ~ '\.mp4$' then 157286400 else 10485760 end
        and o.metadata->>'mimetype' = case split_part(ruta,'.',2)
          when 'mp4' then 'video/mp4' when 'png' then 'image/png'
          when 'webp' then 'image/webp' else 'image/jpeg' end
    ) then raise invalid_parameter_value using message = 'Archivo de anuncio inválido'; end if;
  end loop;
  insert into privado.anuncios(solicitante,estado,marca,texto,ciudad,provincia,enlace,inicio,fin,logo,fotos,video)
  values (auth.uid(),case when admin then 'activo' else 'pendiente' end,
    btrim(datos->>'marca'),btrim(datos->>'texto'),nullif(btrim(datos->>'ciudad'),''),
    nullif(btrim(datos->>'provincia'),''),nullif(btrim(datos->>'enlace'),''),
    desde::date,hasta::date,icono,imagenes,clip) returning id into nuevo;
  return nuevo;
end $$;

create function public.gestionar_anuncio(anuncio uuid, accion text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.soy_admin_promociones() then raise insufficient_privilege; end if;
  if accion = 'quitar' then
    delete from privado.anuncios where id = anuncio;
  else
    update privado.anuncios set estado = case accion
      when 'rechazar' then 'rechazado' when 'pausar' then 'pausado' else 'activo' end
    where id = anuncio and (
      (accion in ('aprobar','rechazar') and estado = 'pendiente') or
      (accion = 'pausar' and estado = 'activo') or
      (accion = 'activar' and estado = 'pausado'));
  end if;
  if not found then raise invalid_parameter_value using message = 'Anuncio o transición inválida'; end if;
end $$;

create function public.banco_anuncios() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  admin boolean := public.soy_admin_promociones();
begin
  return (select coalesce(jsonb_agg(
    case when admin then to_jsonb(a) - 'creado_en'
         else to_jsonb(a) - array['creado_en','impresiones','alcance','clics'] end
    order by creado_en desc),'[]')
    from privado.anuncios a where admin or solicitante = auth.uid());
end $$;

revoke all on function public.guardar_anuncio(jsonb), public.gestionar_anuncio(uuid,text),
  public.banco_anuncios() from public, anon, service_role;
grant execute on function public.guardar_anuncio(jsonb), public.gestionar_anuncio(uuid,text),
  public.banco_anuncios() to authenticated;

-- Conservar reservas anteriores (incluso si se quitó el original). La marca
-- queda congelada al reservar y sobrevive a la baja de cualquiera de las piezas.
alter table privado.asignaciones_promociones
  add column marca text not null default '',
  add column banco boolean not null default false,
  add column anuncio_id uuid references privado.anuncios on delete set null,
  add check (case when banco then publicacion_id is null else anuncio_id is null end);
update privado.asignaciones_promociones s set marca = lower(m.marca)
  from privado.promociones m where m.publicacion_id = s.publicacion_id;
alter table privado.asignaciones_promociones
  drop constraint asignaciones_promociones_pkey,
  add primary key (lector,dia,autor,banco,marca,turno);
create index asignaciones_por_anuncio on privado.asignaciones_promociones(anuncio_id);

create or replace function public.elegir_promocion(excluir uuid[], anterior uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  yo uuid := auth.uid();
  hoy date := (statement_timestamp() at time zone 'America/Argentina/Buenos_Aires')::date;
  elegida record;
  ultima privado.asignaciones_promociones%rowtype;
  creativo jsonb;
begin
  if privado.sesion_verificada() is not true then raise insufficient_privilege; end if;
  perform pg_advisory_xact_lock(hashtextextended(yo::text,150002));
  delete from privado.asignaciones_promociones where dia < hoy;
  select * into ultima from privado.asignaciones_promociones
    where lector = yo and dia = hoy order by asignada_en desc limit 1;

  with reservas as (
    select * from privado.asignaciones_promociones where lector = yo and dia = hoy
  ), piezas as (
    select p.id,p.autor_id autor,m.marca,a.ciudad,m.impresiones,false banco
    from privado.promociones m
    join privado.originales_del_lector p on p.id = m.publicacion_id
    join public.perfiles_publicos a on a.id = p.autor_id
    where m.activa and p.autor_id is distinct from anterior
      and (ultima.banco or p.autor_id is distinct from ultima.autor)
    union all
    select id,solicitante,marca,ciudad,impresiones,true from privado.anuncios_del_lector
    where id is distinct from anterior
  ), candidatas as (
    select p.*,coalesce(c.usados,0) usados,
      (nullif(lower(btrim(p.ciudad)),'') = lower(btrim(l.ciudad))) is true cercana
    from piezas p join public.perfiles_publicos l on l.id = yo
    left join (select marca,count(*) usados from reservas group by marca) c on c.marca = lower(p.marca)
    where p.autor <> yo and lower(p.marca) is distinct from ultima.marca
      and coalesce(c.usados,0) < 2
      and (p.banco or (select count(*) from reservas r where not r.banco and r.autor = p.autor) < 2)
      and not exists (select from unnest(excluir) x where x = p.id)
  ), marcas as (
    select distinct on (lower(marca)) * from candidatas
    order by lower(marca), cercana desc, (banco is distinct from ultima.banco) desc, impresiones, random()
  )
  select * into elegida from marcas
    order by cercana desc, (banco is distinct from ultima.banco) desc, usados, impresiones, random() limit 1;
  if not found then return null; end if;

  if elegida.banco then
    select jsonb_build_object('id',id,'marca',marca,'texto',texto,'ciudad',ciudad,
      'provincia',provincia,'enlace',enlace,'inicio',inicio,'fin',fin,
      'logo',logo,'fotos',fotos,'video',video)
    into creativo from privado.anuncios_del_lector where id = elegida.id for share;
  else
    perform from privado.promociones where publicacion_id = elegida.id
      and activa and marca = elegida.marca for share;
  end if;
  if not found then return null; end if;
  insert into privado.asignaciones_promociones(lector,dia,autor,turno,publicacion_id,sesion,marca,banco,anuncio_id)
  values (yo,hoy,elegida.autor,elegida.usados+1,case when not elegida.banco then elegida.id end,
    privado.sesion_actual(),lower(elegida.marca),elegida.banco,case when elegida.banco then elegida.id end)
  on conflict do nothing;
  if not found then return null; end if;
  return jsonb_build_object('id',elegida.id,'marca',elegida.marca)
    || case when elegida.banco then jsonb_build_object('anuncio',creativo) else '{}'::jsonb end;
end $$;

create or replace function public.registrar_promocion(publicacion uuid, clic boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  yo uuid := auth.uid();
  hoy date := (statement_timestamp() at time zone 'America/Argentina/Buenos_Aires')::date;
  asignada privado.asignaciones_promociones%rowtype;
  primera boolean;
begin
  if privado.sesion_verificada() is not true then raise insufficient_privilege; end if;
  perform pg_advisory_xact_lock(hashtextextended(yo::text,150002));
  select * into asignada from privado.asignaciones_promociones
    where lector = yo and dia = hoy and sesion = privado.sesion_actual()
      and publicacion in (publicacion_id,anuncio_id)
    order by asignada_en desc limit 1;
  if not found or (asignada.vista and (asignada.clic or clic is not true)) then return; end if;

  if asignada.banco then
    perform from privado.anuncios_del_lector where id = publicacion for update;
  else
    perform from privado.promociones m join privado.originales_del_lector p on p.id = m.publicacion_id
      where m.publicacion_id = publicacion and m.activa for update of m;
  end if;
  if not found then return; end if;
  primera := not exists (select from privado.asignaciones_promociones
    where lector = yo and dia = hoy and banco = asignada.banco
      and publicacion in (publicacion_id,anuncio_id) and vista);
  update privado.asignaciones_promociones s set vista = true, clic = s.clic or $2 is true
    where lector = yo and dia = hoy and autor = asignada.autor and turno = asignada.turno
      and banco = asignada.banco and marca = asignada.marca and publicacion in (publicacion_id,anuncio_id);
  if not found then return; end if;
  if asignada.banco then
    update privado.anuncios set impresiones = impresiones + (not asignada.vista)::int,
      alcance = alcance + primera::int, clics = clics + ($2 is true and not asignada.clic)::int
      where id = publicacion;
  else
    update privado.promociones set impresiones = impresiones + (not asignada.vista)::int,
      alcance = alcance + primera::int, clics = clics + ($2 is true and not asignada.clic)::int
      where publicacion_id = publicacion;
  end if;
end $$;

-- La Edge elimina los objetos por API antes de purgar la cuenta.
create or replace function public.purgar_cuenta(persona uuid) returns table(bucket text, ruta text)
language plpgsql security definer set search_path = '' as $$
begin
  perform from auth.users where id = persona for update;
  if not exists (select from privado.bajas where persona_id = persona and limite <= clock_timestamp())
    then return; end if;
  return query select o.bucket_id, o.name from storage.objects o
    where o.bucket_id in ('fotos-articulos','historias','ads') and o.name like persona::text || '/%'
    limit 100;
  if found then return; end if;
  update public.chats set par_directo = 'baja:' || id::text
    where tipo = 'directo' and persona::text = any(string_to_array(par_directo, ':'));
  delete from auth.users where id = persona;
end $$;

commit;
