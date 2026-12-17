begin;

-- Una preferencia por pieza y cuenta, también para promociones del Muro.
create table privado.promociones_ocultas (
  lector uuid not null references public.perfiles(id) on delete cascade,
  anuncio_id uuid references privado.anuncios(id) on delete cascade,
  publicacion_id uuid references privado.promociones(publicacion_id) on delete cascade,
  check (num_nonnulls(anuncio_id,publicacion_id) = 1),
  unique(lector,anuncio_id), unique(lector,publicacion_id)
);
alter table privado.promociones_ocultas enable row level security;
revoke all on privado.promociones_ocultas from public, anon, authenticated, service_role;

create function public.ocultar_promocion(publicacion uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  yo uuid := auth.uid();
begin
  if privado.sesion_verificada() is not true then raise insufficient_privilege; end if;
  perform pg_advisory_xact_lock(hashtextextended(yo::text,150002));
  insert into privado.promociones_ocultas(lector,anuncio_id,publicacion_id)
    select yo,anuncio_id,publicacion_id from privado.asignaciones_promociones
    where lector = yo and sesion = privado.sesion_actual()
      and publicacion in (anuncio_id,publicacion_id)
    order by asignada_en desc limit 1
    on conflict do nothing;
  if not found and not exists (select from privado.promociones_ocultas
    where lector = yo and publicacion in (anuncio_id,publicacion_id))
  then raise insufficient_privilege; end if;
end $$;
revoke all on function public.ocultar_promocion(uuid) from public,anon,service_role;
grant execute on function public.ocultar_promocion(uuid) to authenticated;

-- Conservar el cupo al editar la marca o quitar una pieza. Se purga con la reserva diaria.
alter table privado.asignaciones_promociones add column emprendimiento_id uuid,
  add column categoria text;
update privado.asignaciones_promociones r set emprendimiento_id = a.emprendimiento_id,
  categoria = e.categoria from privado.anuncios a
  join privado.emprendimientos e on e.id = a.emprendimiento_id where r.anuncio_id = a.id;

create function privado.zona_ads(valor text) returns text
language sql immutable strict set search_path = '' as $$
  select case when clave in ('c.a.b.a.', 'capital federal','ciudad autonoma de buenos aires',
    'ciudad de buenos aires') then 'caba' else nullif(clave,'') end
  from (select privado.lugar_ads(regexp_replace(valor,'[[:space:]]+',' ','g')) clave) z
$$;

create function privado.cubre_ads(tipo text, base text, zonas text[], ciudad text, provincia text)
returns boolean language sql immutable set search_path = '' as $$
  select case tipo
    when 'nacional' then true
    when 'provincial' then privado.zona_ads(base) = provincia
    when 'regional' then exists (select from unnest(zonas) z where privado.zona_ads(z) = provincia)
    when 'local' then privado.zona_ads(base) = provincia and
      exists (select from unnest(zonas) z where privado.zona_ads(z) = ciudad
        or (provincia = 'caba' and privado.zona_ads(z) = 'caba'))
    else false end is true
$$;
revoke all on function privado.zona_ads(text), privado.cubre_ads(text,text,text[],text,text)
  from public,anon,authenticated,service_role;

create or replace function public.elegir_promocion(excluir uuid[], anterior uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  yo uuid := auth.uid();
  hoy date := (statement_timestamp() at time zone 'America/Argentina/Buenos_Aires')::date;
  elegida record;
  ultima privado.asignaciones_promociones%rowtype;
  creativo jsonb;
  localidad text;
  jurisdiccion text;
begin
  if privado.sesion_verificada() is not true then raise insufficient_privilege; end if;
  perform pg_advisory_xact_lock(hashtextextended(yo::text,150002));
  delete from privado.asignaciones_promociones where lector = yo and dia < hoy;
  select privado.zona_ads(split_part(ciudad,',',1)), privado.zona_ads(split_part(ciudad,',',2))
    into localidad,jurisdiccion from public.perfiles_publicos where id = yo;
  if not found then return null; end if;
  if localidad = 'caba' then jurisdiccion := 'caba'; end if;
  select * into ultima from privado.asignaciones_promociones
    where lector = yo and dia = hoy order by asignada_en desc limit 1;

  with reservas as (
    select * from privado.asignaciones_promociones where lector = yo and dia = hoy
  ), piezas as (
    select p.id,p.autor_id autor,m.marca,m.impresiones,false banco,
      null::uuid negocio,null::text categoria,null::integer version,
      (privado.zona_ads(split_part(a.ciudad,',',1)) = localidad) is true cercana
    from privado.promociones m
    join privado.originales_del_lector p on p.id = m.publicacion_id
    join public.perfiles_publicos a on a.id = p.autor_id
    where m.activa and p.autor_id is distinct from anterior
      and (ultima.banco or p.autor_id is distinct from ultima.autor)
    union all
    select a.id,a.solicitante,a.marca,a.impresiones,true,e.id,e.categoria,a.version,
      e.cobertura = 'local' or (privado.zona_ads(a.ciudad) = localidad and
        (jurisdiccion is null or privado.zona_ads(a.provincia) = jurisdiccion)) is true
    from privado.anuncios_del_lector v join privado.anuncios a on a.id = v.id
    join privado.emprendimientos e on e.id = a.emprendimiento_id
    where a.id is distinct from anterior and e.estado = 'activo'
      and e.propietario is distinct from yo
      and privado.cubre_ads(e.cobertura,e.provincia,e.zonas,localidad,jurisdiccion)
  ), candidatas as (
    select p.*, c.usados, coalesce(p.negocio::text,lower(btrim(p.marca))) identidad
    from piezas p cross join lateral (
      select count(*) usados from reservas r
      where r.marca = lower(btrim(p.marca)) or r.emprendimiento_id = p.negocio
    ) c
    where p.autor <> yo and lower(btrim(p.marca)) is distinct from ultima.marca
      and (p.negocio is null or p.negocio is distinct from ultima.emprendimiento_id)
      and c.usados < 2
      and (p.banco or (select count(*) from reservas r where not r.banco and r.autor = p.autor) < 2)
      and not exists (select from unnest(excluir) x where x = p.id)
      and not exists (select from privado.promociones_ocultas o where o.lector = yo
        and p.id in (o.anuncio_id,o.publicacion_id))
  ), negocios as (
    -- Una sola oportunidad por emprendimiento, aunque tenga muchas piezas nuevas.
    select distinct on (identidad) *,sum(impresiones) over (partition by identidad) vistas
    from candidatas order by identidad,cercana desc,impresiones,random()
  ), marcas as (
    select distinct on (lower(btrim(marca))) * from negocios
    order by lower(btrim(marca)),cercana desc,(banco is distinct from ultima.banco) desc,vistas,random()
  )
  select * into elegida from marcas
    order by cercana desc,usados,
      (categoria is not null and categoria = ultima.categoria) is true,
      (banco is distinct from ultima.banco) desc,vistas,random() limit 1;
  if not found then return null; end if;

  if elegida.banco then
    select jsonb_build_object('id',a.id,'marca',a.marca,'texto',a.texto,'ciudad',a.ciudad,
      'provincia',a.provincia,'enlace',a.enlace,'inicio',a.inicio,'fin',a.fin,
      'logo',a.logo,'fotos',a.fotos,'video',a.video)
    into creativo from privado.anuncios_del_lector v join privado.anuncios a on a.id = v.id
    join privado.emprendimientos e on e.id = a.emprendimiento_id
    where a.id = elegida.id and a.version = elegida.version and e.id = elegida.negocio
      and e.estado = 'activo' and privado.cubre_ads(e.cobertura,e.provincia,e.zonas,localidad,jurisdiccion)
    for share of a,e;
  else
    perform from privado.promociones where publicacion_id = elegida.id
      and activa and marca = elegida.marca for share;
  end if;
  if not found then return null; end if;
  insert into privado.asignaciones_promociones(lector,dia,autor,turno,publicacion_id,sesion,marca,
    banco,anuncio_id,emprendimiento_id,categoria)
  values (yo,hoy,elegida.autor,elegida.usados+1,case when not elegida.banco then elegida.id end,
    privado.sesion_actual(),lower(btrim(elegida.marca)),elegida.banco,
    case when elegida.banco then elegida.id end,elegida.negocio,elegida.categoria)
  on conflict do nothing;
  if not found then return null; end if;
  return jsonb_build_object('id',elegida.id,'marca',elegida.marca)
    || case when elegida.banco then jsonb_build_object('anuncio',creativo) else '{}'::jsonb end;
end $$;
commit;
