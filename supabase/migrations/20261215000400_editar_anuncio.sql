begin;

alter table privado.anuncios add column version integer not null default 1;

-- El solicitante conserva acceso a su pieza incluso pausada y con archivos
-- subidos por moderación. Para terceros sigue rigiendo la vista del lector.
create or replace function privado.archivo_anuncio_visible(ruta text) returns boolean
language sql stable security definer set search_path = '' as $$
  select privado.sesion_verificada() and (
    privado.archivo_anuncio_propio(ruta)
    or exists (select from privado.administradores_promociones where persona_id = auth.uid())
    or exists (select from privado.anuncios where solicitante = auth.uid()
      and (ruta in (logo,video) or ruta = any(fotos)))
    or exists (select from privado.anuncios_del_lector
      where ruta in (logo,video) or ruta = any(fotos)))
$$;

create or replace function privado.archivo_anuncio_libre(ruta text) returns boolean
language sql stable security definer set search_path = '' as $$
  select privado.sesion_verificada() and privado.archivo_anuncio_propio(ruta)
    and not exists (select from privado.anuncios where ruta in (logo,video) or ruta = any(fotos))
$$;

-- El original proviene exclusivamente de la fila bloqueada, nunca del cliente.
create function privado.validar_anuncio(datos jsonb, original privado.anuncios)
returns privado.anuncios language plpgsql set search_path = '' as $$
declare
  pieza privado.anuncios;
  desde text := nullif(btrim(datos->>'inicio'),'');
  hasta text := nullif(btrim(datos->>'fin'),'');
  ruta text;
  conservada boolean;
begin
  if jsonb_typeof(datos) is distinct from 'object'
    or exists (select from jsonb_each(datos - 'fotos') where jsonb_typeof(value) not in ('string','null'))
    or desde !~ '^\d{4}-\d{2}-\d{2}$' or hasta !~ '^\d{4}-\d{2}-\d{2}$' then
    raise invalid_parameter_value using message = 'Datos de anuncio inválidos';
  end if;
  pieza.marca := btrim(datos->>'marca');
  pieza.texto := btrim(datos->>'texto');
  pieza.ciudad := nullif(btrim(datos->>'ciudad'),'');
  pieza.provincia := nullif(btrim(datos->>'provincia'),'');
  pieza.enlace := nullif(btrim(datos->>'enlace'),'');
  pieza.inicio := desde::date;
  pieza.fin := hasta::date;
  pieza.logo := nullif(btrim(datos->>'logo'),'');
  pieza.video := nullif(btrim(datos->>'video'),'');
  pieza.fotos := '{}';
  if datos->>'fotos' <> '' then
    pieza.fotos := array(select jsonb_array_elements_text(datos->'fotos'));
  end if;
  if cardinality(pieza.fotos) > 10 or array_position(pieza.fotos,null) is not null
    or pieza.video !~ '\.mp4$' or pieza.logo ~ '\.mp4$' or exists (
      select from unnest(pieza.fotos) f where f ~ '\.mp4$') then
    raise invalid_parameter_value using message = 'Formato de archivo inválido';
  end if;
  -- Bloquear en orden estable antes de comprobar que la carga sigue libre.
  for ruta in select distinct f from unnest(pieza.fotos || array[pieza.logo,pieza.video]) f
    where f is not null order by f
  loop
    conservada := (ruta in (original.logo,original.video) or ruta = any(original.fotos)) is true;
    if not conservada and not privado.archivo_anuncio_propio(ruta) then
      raise invalid_parameter_value using message = 'Carpeta de anuncio inválida';
    end if;
    perform from storage.objects o where o.bucket_id = 'ads' and o.name = ruta
      and (o.metadata->>'size')::bigint between 1 and
        case when ruta ~ '\.mp4$' then 157286400 else 10485760 end
      and o.metadata->>'mimetype' = case split_part(ruta,'.',2)
        when 'mp4' then 'video/mp4' when 'png' then 'image/png'
        when 'webp' then 'image/webp' else 'image/jpeg' end
      for update;
    if not found or (not conservada and not privado.archivo_anuncio_libre(ruta)) then
      raise invalid_parameter_value using message = 'Archivo de anuncio inválido';
    end if;
  end loop;
  return pieza;
end $$;
revoke all on function privado.validar_anuncio(jsonb,privado.anuncios)
  from public, anon, authenticated, service_role;

create or replace function public.guardar_anuncio(datos jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  admin boolean := public.soy_admin_promociones();
  pieza privado.anuncios := privado.validar_anuncio(datos,null);
  nuevo uuid;
begin
  insert into privado.anuncios(solicitante,estado,marca,texto,ciudad,provincia,enlace,inicio,fin,logo,fotos,video)
  values (auth.uid(),case when admin then 'activo' else 'pendiente' end,
    pieza.marca,pieza.texto,pieza.ciudad,pieza.provincia,pieza.enlace,
    pieza.inicio,pieza.fin,pieza.logo,pieza.fotos,pieza.video) returning id into nuevo;
  return nuevo;
end $$;

create function public.editar_anuncio(anuncio uuid, datos jsonb, version integer) returns void
language plpgsql security definer set search_path = '' as $$
declare
  anterior privado.anuncios;
  pieza privado.anuncios;
begin
  if not public.soy_admin_promociones() then raise insufficient_privilege; end if;
  select * into anterior from privado.anuncios where id = anuncio for update;
  if not found or anterior.estado not in ('activo','pausado') then
    raise invalid_parameter_value using message = 'Anuncio no editable';
  end if;
  if anterior.version is distinct from version then
    raise serialization_failure using message = 'El anuncio cambió. Volvé a cargarlo antes de editar.';
  end if;
  pieza := privado.validar_anuncio(datos,anterior);
  update privado.anuncios set marca = pieza.marca, texto = pieza.texto,
    ciudad = pieza.ciudad, provincia = pieza.provincia, enlace = pieza.enlace,
    inicio = pieza.inicio, fin = pieza.fin, logo = pieza.logo, fotos = pieza.fotos,
    video = pieza.video, version = anterior.version + 1
  where id = anuncio;
end $$;
revoke all on function public.editar_anuncio(uuid,jsonb,integer) from public, anon, service_role;
grant execute on function public.editar_anuncio(uuid,jsonb,integer) to authenticated;

-- Solo el administrador necesita la versión. Conservar el contrato de solicitudes.
create or replace function public.banco_anuncios() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  admin boolean := public.soy_admin_promociones();
begin
  return (select coalesce(jsonb_agg(
    case when admin then to_jsonb(a) - 'creado_en'
         else to_jsonb(a) - array['creado_en','impresiones','alcance','clics','version'] end
    order by creado_en desc),'[]')
    from privado.anuncios a where admin or solicitante = auth.uid());
end $$;

-- La Edge borra por API. Los adjuntos en uso se purgan con el solicitante,
-- no con quien los subió; los descartados siguen la carpeta de origen.
create or replace function public.purgar_cuenta(persona uuid) returns table(bucket text, ruta text)
language plpgsql security definer set search_path = '' as $$
begin
  perform from auth.users where id = persona for update;
  if not exists (select from privado.bajas where persona_id = persona and limite <= clock_timestamp())
    then return; end if;
  return query select o.bucket_id, o.name from storage.objects o
    where (o.bucket_id in ('fotos-articulos','historias') and o.name like persona::text || '/%')
      or (o.bucket_id = 'ads' and (
        o.name like persona::text || '/%' or exists (
          select from privado.anuncios a where a.solicitante = persona
            and (o.name in (a.logo,a.video) or o.name = any(a.fotos))))
        and not exists (select from privado.anuncios a where a.solicitante <> persona
          and (o.name in (a.logo,a.video) or o.name = any(a.fotos))))
    limit 100;
  if found then return; end if;
  update public.chats set par_directo = 'baja:' || id::text
    where tipo = 'directo' and persona::text = any(string_to_array(par_directo, ':'));
  delete from auth.users where id = persona;
end $$;

commit;
