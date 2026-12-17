begin;

-- Lista cerrada en cada nivel: ni metadatos de GPS ni datos de sesión.
create or replace function privado.ruta_compartida_valida(ruta jsonb)
returns boolean language plpgsql immutable strict set search_path = '' as $$
declare
  puntos jsonb := ruta->'puntos';
  paradas jsonb := ruta->'paradas';
  parada jsonb;
  punto jsonb;
  metros numeric;
  segundos numeric;
begin
  if jsonb_typeof(ruta) <> 'object' then return false; end if;
  if ruta - array['tipo','puntos','paradas','distanciaMetros','duracionSegundos'] <> '{}'
    or (ruta->>'tipo' in ('planificada','recorrida')) is not true
    or jsonb_typeof(puntos) is distinct from 'array'
    or jsonb_typeof(paradas) is distinct from 'array'
    or jsonb_typeof(ruta->'distanciaMetros') is distinct from 'number'
    or jsonb_typeof(ruta->'duracionSegundos') is distinct from 'number'
  then return false; end if;

  metros := (ruta->>'distanciaMetros')::numeric;
  segundos := (ruta->>'duracionSegundos')::numeric;
  if metros not between 1 and 10000000 or metros <> trunc(metros)
    or segundos not between 1 and 604800 or segundos <> trunc(segundos)
    or jsonb_array_length(puntos) not between 2 and 3000
    or jsonb_array_length(paradas) not between 2 and 8
    or paradas->0->'coordenada' is distinct from puntos->0
    or paradas -> -1 -> 'coordenada' is distinct from puntos -> -1
  then return false; end if;

  for parada in select value from jsonb_array_elements(paradas) loop
    if jsonb_typeof(parada) <> 'object' then return false; end if;
    if parada - array['nombre','coordenada'] <> '{}'
      or jsonb_typeof(parada->'nombre') is distinct from 'string'
      or char_length(parada->>'nombre') not between 1 and 100
      or parada->>'nombre' !~ '[^[:space:]]'
    then return false; end if;
  end loop;

  for punto in
    select value from jsonb_array_elements(puntos)
    union all
    select value->'coordenada' from jsonb_array_elements(paradas)
  loop
    if jsonb_typeof(punto) is distinct from 'object' then return false; end if;
    if punto - array['latitude','longitude'] <> '{}'
      or jsonb_typeof(punto->'latitude') is distinct from 'number'
      or jsonb_typeof(punto->'longitude') is distinct from 'number'
    then return false; end if;
    if (punto->>'latitude')::numeric not between -90 and 90
      or (punto->>'longitude')::numeric not between -180 and 180
    then return false; end if;
  end loop;
  return true;
end;
$$;

revoke all on function privado.ruta_compartida_valida(jsonb) from public, anon;
grant execute on function privado.ruta_compartida_valida(jsonb) to authenticated, service_role;

-- Las publicaciones anteriores y los clientes sin rutas siguen usando NULL.
alter table public.publicaciones
  add column if not exists ruta jsonb,
  drop constraint if exists ruta_compartida_valida;
alter table public.publicaciones add constraint ruta_compartida_valida check (
  ruta is null or (texto ~ '[^[:space:]]' and privado.ruta_compartida_valida(ruta))
);

commit;
