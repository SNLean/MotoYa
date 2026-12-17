begin;

-- Los rechazos históricos siguen siendo corregibles aunque no tengan motivo.
alter table privado.anuncios add column motivo text
  check (motivo is null or (estado = 'rechazado' and length(motivo) between 5 and 500));

create table privado.avisos_ads (
  id uuid primary key default gen_random_uuid(),
  anuncio uuid not null references privado.anuncios(id) on delete cascade,
  tipo text not null check (tipo in ('aprobado','rechazado','vencido')),
  motivo text,
  fecha timestamptz not null default statement_timestamp(),
  leido boolean not null default false,
  check ((tipo = 'rechazado') = (motivo is not null))
);
alter table privado.avisos_ads enable row level security;
revoke all on privado.avisos_ads from public, anon, authenticated, service_role;
create index avisos_ads_por_anuncio on privado.avisos_ads(anuncio,fecha);

-- Programar al aprobar; ambas RPC ocultan el aviso hasta medianoche argentina.
-- Una prórroga reemplaza solo avisos futuros y conserva vencimientos ya vistos.
create function privado.avisar_ads() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.estado = 'rechazado' and old.estado is distinct from new.estado then
    if new.motivo is null then raise invalid_parameter_value using message = 'Falta el motivo de rechazo'; end if;
    insert into privado.avisos_ads(anuncio,tipo,motivo) values (new.id,'rechazado',new.motivo);
  elsif new.estado in ('activo','pausado') then
    if old.estado is null or old.estado = 'pendiente' then
      insert into privado.avisos_ads(anuncio,tipo) values (new.id,'aprobado');
    elsif old.fin is not distinct from new.fin then
      return new;
    end if;
    delete from privado.avisos_ads where anuncio = new.id and tipo = 'vencido' and fecha > statement_timestamp();
    if new.fin is not null then
      insert into privado.avisos_ads(anuncio,tipo,fecha)
        values (new.id,'vencido',(new.fin+1)::timestamp at time zone 'America/Argentina/Buenos_Aires')
        on conflict do nothing;
    end if;
  end if;
  return new;
end $$;
revoke all on function privado.avisar_ads() from public, anon, authenticated, service_role;
create unique index aviso_por_vencimiento on privado.avisos_ads(anuncio,fecha) where tipo = 'vencido';
create trigger avisar_ads after insert or update of estado,fin on privado.anuncios
  for each row execute function privado.avisar_ads();
insert into privado.avisos_ads(anuncio,tipo,fecha)
  select id,'vencido',(fin+1)::timestamp at time zone 'America/Argentina/Buenos_Aires'
  from privado.anuncios where estado in ('activo','pausado') and fin is not null;

create function privado.moderar_anuncio(anuncio uuid, accion text, revision integer, razon text) returns void
language plpgsql set search_path = '' as $$
declare
  ficha uuid;
  actual integer;
begin
  if not public.soy_admin_promociones() then raise insufficient_privilege; end if;
  razon := regexp_replace(razon,'^[[:space:]]+|[[:space:]]+$','','g');
  if accion = 'rechazar' and (razon is null or length(razon) not between 5 and 500) then
    raise invalid_parameter_value using message = 'El motivo debe tener entre 5 y 500 caracteres';
  end if;
  perform from privado.emprendimientos e join privado.anuncios a
    on a.emprendimiento_id = e.id where a.id = anuncio for update of e;
  select emprendimiento_id,version into ficha,actual from privado.anuncios
    where id = anuncio and estado = 'pendiente' for update;
  if not found then raise invalid_parameter_value using message = 'Anuncio no pendiente'; end if;
  if actual <> coalesce(revision,1) then raise serialization_failure using message = 'El anuncio cambió'; end if;
  if accion = 'aprobar' then
    update privado.anuncios set estado = 'activo' where id = anuncio;
    update privado.emprendimientos set estado = 'activo' where id = ficha;
  else
    update privado.anuncios set estado = 'rechazado', motivo = razon where id = anuncio;
    update privado.emprendimientos set estado = 'rechazado' where id = ficha and estado <> 'activo';
  end if;
end $$;
revoke all on function privado.moderar_anuncio(uuid,text,integer,text) from public, anon, authenticated, service_role;

create function public.rechazar_anuncio(anuncio uuid, motivo text, version integer default null) returns void
language sql security definer set search_path = '' as $$
  select privado.moderar_anuncio(anuncio,'rechazar',version,motivo)
$$;
create function public.aprobar_anuncio(anuncio uuid, version integer) returns void
language sql security definer set search_path = '' as $$
  select privado.moderar_anuncio(anuncio,'aprobar',version,null)
$$;

create or replace function public.gestionar_anuncio(anuncio uuid, accion text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  ficha uuid;
begin
  if accion in ('aprobar','rechazar') then
    perform privado.moderar_anuncio(anuncio,accion,1,null);
    return;
  end if;
  if not public.soy_admin_promociones() then raise insufficient_privilege; end if;
  perform from privado.emprendimientos e join privado.anuncios a
    on a.emprendimiento_id = e.id where a.id = anuncio for update of e;
  if accion = 'quitar' then
    delete from privado.anuncios where id = anuncio returning emprendimiento_id into ficha;
  else
    update privado.anuncios set estado = case accion when 'pausar' then 'pausado' else 'activo' end
      where id = anuncio and ((accion = 'pausar' and estado = 'activo') or
        (accion = 'activar' and estado = 'pausado'));
  end if;
  if not found then raise invalid_parameter_value using message = 'Anuncio o transición inválida'; end if;
  if accion = 'quitar' then
    delete from privado.emprendimientos where id = ficha
      and not exists (select from privado.anuncios where emprendimiento_id = ficha);
  end if;
end $$;

create function privado.ficha_corregible(a privado.anuncios, e privado.emprendimientos) returns boolean
language sql stable set search_path = '' as $$
  select a.estado = 'rechazado' and e.estado = 'rechazado'
    and not exists (select from privado.anuncios otra where otra.emprendimiento_id = e.id and otra.id <> a.id)
$$;
revoke all on function privado.ficha_corregible(privado.anuncios,privado.emprendimientos)
  from public, anon, authenticated, service_role;

create function public.reenviar_anuncio(anuncio uuid, datos jsonb, version integer) returns void
language plpgsql security definer set search_path = '' as $$
declare
  anterior privado.anuncios;
  pieza privado.anuncios;
  ficha privado.emprendimientos;
  editable boolean;
begin
  if privado.sesion_verificada() is not true then raise insufficient_privilege; end if;
  select e.* into ficha from privado.emprendimientos e join privado.anuncios a
    on a.emprendimiento_id = e.id where a.id = anuncio and a.solicitante = auth.uid() for update of e;
  if not found then raise insufficient_privilege; end if;
  select * into anterior from privado.anuncios where id = anuncio and solicitante = auth.uid() for update;
  if not found then raise insufficient_privilege; end if;
  if anterior.estado <> 'rechazado' then raise invalid_parameter_value using message = 'Anuncio no rechazado'; end if;
  if anterior.version is distinct from version then raise serialization_failure using message = 'El anuncio cambió'; end if;
  editable := privado.ficha_corregible(anterior,ficha);
  if jsonb_typeof(datos->'emprendimiento') is distinct from 'object'
    or (not editable and datos->'emprendimiento' <> jsonb_build_object('id',ficha.id)) then
    raise invalid_parameter_value using message = 'Ficha no editable';
  end if;
  pieza := privado.validar_anuncio(datos - 'emprendimiento',anterior);
  pieza.solicitante := anterior.solicitante;
  pieza.estado := 'pendiente';
  pieza.emprendimiento_id := ficha.id;
  perform privado.ficha_anuncio(pieza,datos->'emprendimiento',false);
  if editable then
    update privado.emprendimientos set estado = 'pendiente' where id = ficha.id;
  end if;
  update privado.anuncios set estado = 'pendiente', motivo = null, version = anterior.version + 1,
    marca = pieza.marca, texto = pieza.texto, ciudad = pieza.ciudad, provincia = pieza.provincia,
    enlace = pieza.enlace, inicio = pieza.inicio, fin = pieza.fin, logo = pieza.logo,
    fotos = pieza.fotos, video = pieza.video where id = anuncio;
end $$;

-- La consola conserva la firma anterior. En el portal propias=true también para ADMIN.
create function public.banco_anuncios(propias boolean) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  admin boolean := public.soy_admin_promociones() and propias is false;
begin
  return (select coalesce(jsonb_agg(
    (to_jsonb(a) - array['creado_en','emprendimiento_id']
      - case when admin then '{}'::text[] else array['impresiones','alcance','clics'] end)
    || jsonb_build_object('emprendimiento',to_jsonb(e) || jsonb_build_object('logo',a.logo),
      'puede_editar_ficha',a.solicitante = auth.uid() and privado.ficha_corregible(a,e))
    order by a.creado_en desc),'[]')
    from privado.anuncios a join privado.emprendimientos e on e.id = a.emprendimiento_id
    where admin or a.solicitante = auth.uid());
end $$;
create or replace function public.banco_anuncios() returns jsonb
language sql stable security definer set search_path = '' as $$
  select public.banco_anuncios(false)
$$;

create function public.avisos_ads() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if privado.sesion_verificada() is not true then raise insufficient_privilege; end if;
  return (select coalesce(jsonb_agg(to_jsonb(v) || jsonb_build_object('codigo',a.codigo)
    order by v.fecha desc,v.id),'[]')
    from privado.avisos_ads v join privado.anuncios a on a.id = v.anuncio
    where a.solicitante = auth.uid() and v.fecha <= statement_timestamp());
end $$;

create function public.leer_aviso_ads(aviso uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if privado.sesion_verificada() is not true then raise insufficient_privilege; end if;
  update privado.avisos_ads v set leido = true from privado.anuncios a
    where v.id = aviso and not v.leido and v.fecha <= statement_timestamp()
      and a.id = v.anuncio and a.solicitante = auth.uid();
end $$;

create function public.mis_estadisticas_ads() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  hoy date := (statement_timestamp() at time zone 'America/Argentina/Buenos_Aires')::date;
  primero date;
begin
  if privado.sesion_verificada() is not true then raise insufficient_privilege; end if;
  select greatest(dia,hoy-29) into strict primero from privado.inicio_ads;
  return (select jsonb_build_object('inicio',primero,'hoy',hoy,
    'campanas',coalesce(jsonb_agg(to_jsonb(c) order by c.codigo desc),'[]'))
    from (
      select a.id,a.codigo,a.marca,coalesce(sum(h.impresiones),0) impresiones,
        count(distinct h.lector) alcance,coalesce(sum(h.clics),0) clics
      from privado.anuncios a left join privado.historial_ads h
        on h.anuncio_id = a.id and h.dia between primero and hoy
      where a.solicitante = auth.uid() and a.estado in ('activo','pausado')
      group by a.id
    ) c);
end $$;

revoke all on function public.rechazar_anuncio(uuid,text,integer), public.aprobar_anuncio(uuid,integer), public.reenviar_anuncio(uuid,jsonb,integer),
  public.banco_anuncios(boolean), public.avisos_ads(), public.leer_aviso_ads(uuid), public.mis_estadisticas_ads()
  from public, anon, authenticated, service_role;
grant execute on function public.rechazar_anuncio(uuid,text,integer), public.aprobar_anuncio(uuid,integer), public.reenviar_anuncio(uuid,jsonb,integer),
  public.banco_anuncios(boolean), public.avisos_ads(), public.leer_aviso_ads(uuid), public.mis_estadisticas_ads()
  to authenticated;

commit;
