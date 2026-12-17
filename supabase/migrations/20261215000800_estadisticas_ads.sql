begin;

-- No se puede reconstruir alcance único ni días desde los acumulados anteriores.
create table privado.inicio_ads (
  unica boolean primary key default true check (unica),
  dia date not null
);
insert into privado.inicio_ads(dia)
values ((statement_timestamp() at time zone 'America/Argentina/Buenos_Aires')::date);

-- Una fila por cuenta, día y versión, sin sesión, hora, ubicación ni creativo.
-- La FK permite purgar al lector sin mantener otra tabla de correspondencias.
create table privado.historial_ads (
  dia date not null,
  lector uuid not null references public.perfiles(id) on delete cascade,
  anuncio_id uuid references privado.anuncios(id) on delete cascade,
  publicacion_id uuid references privado.promociones(publicacion_id) on delete cascade,
  version integer not null,
  impresiones integer not null check (impresiones > 0),
  clics integer not null check (clics between 0 and impresiones),
  check (num_nonnulls(anuncio_id,publicacion_id) = 1),
  unique nulls not distinct (dia,lector,anuncio_id,publicacion_id,version)
);
create index historial_ads_lector on privado.historial_ads(lector);
create index historial_ads_anuncio on privado.historial_ads(anuncio_id) where anuncio_id is not null;
create index historial_ads_original on privado.historial_ads(publicacion_id) where publicacion_id is not null;
alter table privado.inicio_ads enable row level security;
alter table privado.historial_ads enable row level security;
revoke all on privado.inicio_ads, privado.historial_ads from public, anon, authenticated, service_role;

-- elegir_promocion ya mantiene FOR SHARE sobre el creativo hasta insertar.
-- Nunca inferir la versión al confirmar: pudo editarse después de la entrega.
-- Reservas previas a la activación (NULL) sólo afectan los acumulados históricos.
alter table privado.asignaciones_promociones add column version_entregada integer;
create function privado.medir_ads() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.version_entregada := case when new.banco then
      (select version from privado.anuncios where id = new.anuncio_id) else 1 end;
    return new;
  end if;

  -- Sólo las transiciones confirmadas por registrar_promocion. Un clic puede
  -- llegar con la primera vista o después de ella, sin repetir la impresión.
  insert into privado.historial_ads as h(dia,lector,anuncio_id,publicacion_id,version,impresiones,clics)
  values (new.dia,new.lector,new.anuncio_id,new.publicacion_id,new.version_entregada,1,new.clic::int)
  on conflict (dia,lector,anuncio_id,publicacion_id,version) do update
    set impresiones = h.impresiones + (not old.vista)::int,
        clics = h.clics + (new.clic and not old.clic)::int;
  return null;
end $$;
revoke all on function privado.medir_ads() from public, anon, authenticated, service_role;
create trigger version_entregada_ads before insert on privado.asignaciones_promociones
  for each row execute function privado.medir_ads();
create trigger medir_ads after update of vista,clic on privado.asignaciones_promociones
  for each row when (new.version_entregada is not null and new.vista
    and (not old.vista or (new.clic and not old.clic)))
  execute function privado.medir_ads();

-- 90 fechas argentinas incluyendo hoy, también sin tráfico. UTC 03:00 = 00:00.
select cron.schedule('purgar-historial-ads','0 3 * * *',
  $purga$delete from privado.historial_ads
    where dia < (statement_timestamp() at time zone 'America/Argentina/Buenos_Aires')::date - 89;$purga$);

create function public.estadisticas_ads(desde date default null, hasta date default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  hoy date := (statement_timestamp() at time zone 'America/Argentina/Buenos_Aires')::date;
  inicio date;
  primero date;
  ultimo date := coalesce(hasta,hoy);
  cero constant jsonb := '{"impresiones":0,"alcance":0,"clics":0}';
begin
  if not public.soy_admin_promociones() then raise insufficient_privilege; end if;
  if not isfinite(ultimo) or not isfinite(desde) or desde > ultimo then
    raise invalid_parameter_value using message = 'Rango de fechas inválido';
  end if;
  select greatest(dia,hoy-89) into strict inicio from privado.inicio_ads;
  primero := greatest(inicio,coalesce(desde,greatest(inicio,ultimo)-29));
  ultimo := least(ultimo,hoy);

  return (
    with piezas as (
      select id,marca,'banco' origen,estado = 'activo' activa,version,codigo,texto
      from privado.anuncios where estado in ('activo','pausado')
      union all
      select m.publicacion_id,m.marca,'muro',m.activa,1,null,p.texto
      from privado.promociones m
      left join privado.originales_del_lector v on v.id = m.publicacion_id
      left join public.publicaciones p on p.id = v.id
    ), datos as (
      select coalesce(anuncio_id,publicacion_id) id,
        case when anuncio_id is null then 'muro' else 'banco' end origen,
        dia,version,lector,impresiones,clics
      from privado.historial_ads where dia between primero and ultimo
    ), resumen as (
      -- DISTINCT independiente en cada nivel: nunca sumar alcances diarios.
      select id,origen,dia,version,jsonb_build_object(
        'impresiones',coalesce(sum(impresiones),0),'alcance',count(distinct lector),
        'clics',coalesce(sum(clics),0)) metricas
      from datos group by grouping sets ((),(dia),(id,origen),(id,origen,dia,version))
    ), series as (
      select id,origen,jsonb_agg(metricas || jsonb_build_object('dia',dia,'version',version)
        order by dia,version) diario
      from resumen where version is not null group by id,origen
    )
    select jsonb_build_object(
      'inicio',inicio,'hoy',hoy,
      'total',(select metricas from resumen where id is null and dia is null),
      'diario',(select coalesce(jsonb_agg(jsonb_build_object('dia',primero+n)
          || coalesce(r.metricas,cero) order by n),'[]')
        from generate_series(0,ultimo-primero) n
        left join resumen r on r.id is null and r.dia = primero+n),
      'campanas',(select coalesce(jsonb_agg(to_jsonb(p) || coalesce(r.metricas,cero)
          || jsonb_build_object('diario',coalesce(s.diario,'[]')) order by p.marca,p.origen,p.id),'[]')
        from piezas p left join resumen r on r.id = p.id and r.origen = p.origen and r.dia is null
        left join series s on s.id = p.id and s.origen = p.origen)
    )
  );
end $$;
revoke all on function public.estadisticas_ads(date,date) from public, anon, service_role;
grant execute on function public.estadisticas_ads(date,date) to authenticated;
commit;
