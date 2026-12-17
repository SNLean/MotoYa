begin;

-- Instantánea mínima: quitar la pieza interrumpe pero no borra el informe.
-- La baja de cuenta sí lo purga. El límite es exclusivo, incluso sin cron.
create table privado.pruebas_ads (
  id uuid primary key default gen_random_uuid(),
  propietario uuid not null references public.perfiles on delete cascade,
  ficha uuid not null,
  marca text not null,
  a uuid not null, codigo_a text not null, version_a integer not null,
  b uuid not null, codigo_b text not null, version_b integer not null,
  inicio timestamptz not null,
  limite timestamptz not null,
  fin timestamptz,
  manual boolean not null default false,
  check (a <> b and inicio < limite)
);
create unique index prueba_abierta_ads on privado.pruebas_ads(ficha) where fin is null;
create table privado.resultados_ads (
  prueba uuid not null references privado.pruebas_ads on delete cascade,
  lector uuid not null references public.perfiles on delete cascade,
  anuncio uuid not null,
  impresiones integer not null,
  clics integer not null check (clics between 0 and impresiones),
  primary key (prueba,lector)
);
create index resultados_ads_lector on privado.resultados_ads(lector);
alter table privado.pruebas_ads enable row level security;
alter table privado.resultados_ads enable row level security;
revoke all on privado.pruebas_ads, privado.resultados_ads from public,anon,authenticated,service_role;
alter table privado.asignaciones_promociones add column prueba_id uuid
  references privado.pruebas_ads on delete set null;
create index asignaciones_prueba_ads on privado.asignaciones_promociones(prueba_id) where prueba_id is not null;

create function privado.interrumpir_ads() returns trigger
language plpgsql set search_path = '' as $$
begin
  update privado.pruebas_ads set fin = least(clock_timestamp(),limite)
    where ficha = old.emprendimiento_id and fin is null and old.id in (a,b);
  return null;
end $$;
create trigger interrumpir_ads after delete or update of estado,version,enlace,inicio,fin,emprendimiento_id,
  marca,texto,ciudad,provincia,logo,fotos,video
  on privado.anuncios for each row execute function privado.interrumpir_ads();

create function public.iniciar_prueba_ads(a uuid,b uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  negocio privado.emprendimientos;
  x privado.anuncios;
  y privado.anuncios;
  ahora timestamptz;
  hoy date;
  nueva uuid;
begin
  if not public.soy_admin_promociones() then raise insufficient_privilege; end if;
  -- Mismo orden de bloqueo que editar_anuncio y gestionar_anuncio.
  select e.* into negocio from privado.emprendimientos e join privado.anuncios p
    on p.emprendimiento_id = e.id where p.id = $1 and e.estado = 'activo' for update of e;
  select * into x from privado.anuncios where id = $1 for share;
  select * into y from privado.anuncios where id = $2 for share;
  ahora := clock_timestamp();
  hoy := (ahora at time zone 'America/Argentina/Buenos_Aires')::date;
  if negocio.id is null or x.id = y.id or x.enlace is null or y.enlace is null
    or x.emprendimiento_id <> negocio.id or y.emprendimiento_id <> negocio.id
    or x.estado <> 'activo' or y.estado <> 'activo'
    or greatest(x.inicio,y.inicio) > hoy or least(x.fin,y.fin) < hoy
    or privado.cuenta_activa(negocio.propietario) is not true then
    raise invalid_parameter_value using message = 'Elegí dos anuncios distintos, vigentes y con enlace de la misma ficha';
  end if;
  update privado.pruebas_ads set fin = limite
    where ficha = negocio.id and fin is null and limite <= ahora;
  insert into privado.pruebas_ads(propietario,ficha,marca,a,codigo_a,version_a,b,codigo_b,version_b,inicio,limite)
    values (negocio.propietario,negocio.id,negocio.nombre,x.id,x.codigo,x.version,y.id,y.codigo,y.version,
      ahora,least(ahora + interval '720 hours',
        (least(x.fin,y.fin)+1)::timestamp at time zone 'America/Argentina/Buenos_Aires'))
    on conflict (ficha) where fin is null do nothing returning id into nueva;
  if nueva is null then
    raise invalid_parameter_value using message = 'Ya hay una prueba activa para esta ficha';
  end if;
  return nueva;
end $$;

create function public.finalizar_prueba_ads(prueba uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.soy_admin_promociones() then raise insufficient_privilege; end if;
  update privado.pruebas_ads set fin = clock_timestamp(), manual = true
    where id = prueba and fin is null and limite > clock_timestamp();
  if not found then raise invalid_parameter_value using message = 'La prueba no está activa'; end if;
end $$;

create function public.pruebas_ads() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.soy_admin_promociones() then raise insufficient_privilege; end if;
  return (with informes as (
    select p.*, coalesce(p.fin,case when p.limite <= statement_timestamp() then p.limite end) cierre
    from privado.pruebas_ads p
  ), totales as (
    select prueba,anuncio,sum(impresiones) impresiones,sum(clics) clics,count(*) alcance
    from privado.resultados_ads group by prueba,anuncio
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'id',p.id,'inicio',p.inicio,'fin',p.cierre,'marca',p.marca,
    'estado',case when p.manual then 'finalizada' when p.cierre is null then 'activa' else 'interrumpida' end,
    'a',jsonb_build_object('id',a,'codigo',codigo_a,'version',version_a,
      'impresiones',coalesce(x.impresiones,0),'clics',coalesce(x.clics,0),'alcance',coalesce(x.alcance,0)),
    'b',jsonb_build_object('id',b,'codigo',codigo_b,'version',version_b,
      'impresiones',coalesce(y.impresiones,0),'clics',coalesce(y.clics,0),'alcance',coalesce(y.alcance,0))
  ) order by p.inicio desc),'[]'::jsonb)
  from informes p left join totales x on x.prueba=p.id and x.anuncio=p.a
    left join totales y on y.prueba=p.id and y.anuncio=p.b);
end $$;

-- La reserva fija la prueba. Nunca atribuir por fecha de confirmación solamente.
create function privado.medir_prueba_ads() returns trigger
language plpgsql set search_path = '' as $$
begin
  perform from privado.pruebas_ads p where p.id = new.prueba_id and p.fin is null
    and p.limite > clock_timestamp() and new.asignada_en >= p.inicio
    and ((new.anuncio_id = p.a and new.version_entregada = p.version_a)
      or (new.anuncio_id = p.b and new.version_entregada = p.version_b)) for share;
  if not found then return null; end if;
  insert into privado.resultados_ads as r(prueba,lector,anuncio,impresiones,clics)
    values(new.prueba_id,new.lector,new.anuncio_id,1,new.clic::int)
    on conflict (prueba,lector) do update set
      impresiones = r.impresiones + (not old.vista)::int,
      clics = r.clics + (new.clic and not old.clic)::int
    where r.anuncio = new.anuncio_id;
  return null;
end $$;
create trigger medir_prueba_ads after update of vista,clic on privado.asignaciones_promociones
  for each row when (new.prueba_id is not null and new.vista and (not old.vista or (new.clic and not old.clic)))
  execute function privado.medir_prueba_ads();

revoke all on function privado.interrumpir_ads(),privado.medir_prueba_ads()
  from public,anon,authenticated,service_role;
revoke all on function public.iniciar_prueba_ads(uuid,uuid),public.finalizar_prueba_ads(uuid),public.pruebas_ads()
  from public,anon,service_role;
grant execute on function public.iniciar_prueba_ads(uuid,uuid),public.finalizar_prueba_ads(uuid),public.pruebas_ads()
  to authenticated;
select cron.schedule('purgar-pruebas-ads','0 3 * * *',
  $purga$delete from privado.pruebas_ads where
    (inicio at time zone 'America/Argentina/Buenos_Aires')::date <
    (statement_timestamp() at time zone 'America/Argentina/Buenos_Aires')::date - 89;$purga$);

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
  vigente uuid;
  explorar boolean := random() < 0.20;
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
  ), reparto as (
    -- El UUID aleatorio de cada prueba fija el reparto entre sesiones.
    -- Si el brazo asignado está excluido u oculto, nunca sustituirlo por el otro.
    select c.*,t.id prueba,sum(c.impresiones) over (partition by c.identidad) vistas,
      case when get_bit(sha256(uuid_send(t.id) || uuid_send(yo)),0) = 0 then t.a else t.b end brazo
    from candidatas c left join privado.pruebas_ads t
      on t.ficha = c.negocio and t.fin is null and t.limite > statement_timestamp()
  ), negocios as (
    select distinct on (identidad) * from reparto where prueba is null or id = brazo
    order by identidad,cercana desc,impresiones,random()
  ), marcas as (
    select distinct on (lower(btrim(marca))) * from negocios
    order by lower(btrim(marca)),cercana desc,(banco is distinct from ultima.banco) desc,vistas,random()
  ), ganadora as materialized (
    select * from marcas
    order by cercana desc,usados,
      (categoria is not null and categoria = ultima.categoria) is true,
      (banco is distinct from ultima.banco) desc,vistas,random() limit 1
  )
  -- La ficha ya ganó por las reglas de 00700. Sólo comparar sus piezas
  -- equivalentes en cercanía. Prior de 1 clic en 20; explorar las menos vistas.
  select r.* into elegida from ganadora g join reparto r
    on r.id = g.id and r.banco = g.banco
      or (g.banco and g.prueba is null and r.negocio = g.negocio and r.cercana = g.cercana)
  left join lateral (
    select sum(h.impresiones) n,sum(h.clics) clics from privado.historial_ads h
    where g.banco and g.prueba is null and h.anuncio_id = r.id and h.version = r.version
      and h.dia between hoy-6 and hoy
  ) muestra on true
  order by case when not explorar and muestra.n >= 30 then
    (muestra.clics+1)::numeric/(muestra.n+20) end desc nulls last,
    coalesce(muestra.n,0),r.impresiones,random() limit 1;
  if not found then return null; end if;

  if elegida.banco then
    perform from privado.emprendimientos where id = elegida.negocio for share;
    select id into vigente from privado.pruebas_ads where ficha = elegida.negocio
      and fin is null and limite > clock_timestamp() for share;
    if vigente is distinct from elegida.prueba then return null; end if;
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
    banco,anuncio_id,emprendimiento_id,categoria,prueba_id)
  values (yo,hoy,elegida.autor,elegida.usados+1,case when not elegida.banco then elegida.id end,
    privado.sesion_actual(),lower(btrim(elegida.marca)),elegida.banco,
    case when elegida.banco then elegida.id end,elegida.negocio,elegida.categoria,elegida.prueba)
  on conflict do nothing;
  if not found then return null; end if;
  return jsonb_build_object('id',elegida.id,'marca',elegida.marca)
    || case when elegida.banco then jsonb_build_object('anuncio',creativo) else '{}'::jsonb end;
end $$;
commit;
