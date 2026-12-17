-- Supabase alojado, detrás de Cloudflare. Antes de habilitar el alta verificar
-- que el gateway sobrescribe CF-Connecting-IP y no permite acceso directo.
begin;

-- La vigente acompaña VERSION_TERMINOS. Las campañas informativas no cambian
-- el mínimo exigido a quienes ya dieron consentimiento.
create function privado.version_vigente() returns smallint
language sql immutable set search_path = '' as $$ select 1::smallint $$;

create function privado.version_exigida() returns smallint
language sql immutable set search_path = '' as $$ select 1::smallint $$;

create function privado.es_mayor(fecha date) returns boolean
language sql stable set search_path = '' as $$
  select fecha between date '1000-01-01' and
    ((statement_timestamp() at time zone 'America/Argentina/Buenos_Aires')::date - interval '18 years')::date;
$$;

create table privado.nacimientos (
  persona_id uuid primary key references auth.users on delete cascade,
  fecha date not null check (privado.es_mayor(fecha))
);

create table privado.consentimientos (
  persona_id uuid not null references auth.users on delete cascade,
  version smallint not null check (version > 0),
  aceptado_en timestamptz not null default statement_timestamp(),
  ip inet,
  modelo text,
  sistema text,
  historico boolean not null default false,
  primary key (persona_id, version),
  check ((historico and ip is null and modelo is null and sistema is null) or
         (not historico and ip is not null and modelo is not null and sistema is not null
          and length(btrim(modelo)) between 1 and 120 and length(btrim(sistema)) between 1 and 120))
);
-- La fecha histórica la declaró el cliente; no inventar datos de auditoría.
-- Antes el cliente podía mandar cualquier versión, incluso una futura.
insert into privado.consentimientos(persona_id, version, aceptado_en, historico)
  select id, terminos_version, terminos_aceptados_en, true from public.perfiles
  where terminos_version = 1 and isfinite(terminos_aceptados_en);

-- El registro por mail aún no tiene auth.uid(). El comprobante se canjea
-- exclusivamente al INSERT de Auth, nunca al editar los metadatos de usuario.
create table privado.altas_pendientes (
  comprobante uuid primary key default gen_random_uuid(),
  correo_hash bytea not null,
  fecha date not null check (privado.es_mayor(fecha)),
  version smallint not null,
  aceptado_en timestamptz not null default statement_timestamp(),
  ip inet not null,
  modelo text not null check (length(btrim(modelo)) between 1 and 120),
  sistema text not null check (length(btrim(sistema)) between 1 and 120)
);
create index altas_por_fecha on privado.altas_pendientes(aceptado_en);
create index altas_por_ip on privado.altas_pendientes(ip);
alter table privado.nacimientos enable row level security;
alter table privado.consentimientos enable row level security;
alter table privado.altas_pendientes enable row level security;
revoke all on privado.nacimientos, privado.consentimientos, privado.altas_pendientes
  from public, anon, authenticated, service_role;

create function privado.ip_de_aceptacion() returns inet
language plpgsql stable set search_path = '' as $$
declare
  ip text := nullif(current_setting('request.headers', true),'')::jsonb ->> 'cf-connecting-ip';
begin
  -- Sin fallback a X-Forwarded-For, al cuerpo o a la IP del pool de la base.
  if ip is null or ip !~ '^[0-9a-fA-F:.]+$' then raise exception 'Sin IP del gateway'; end if;
  return ip::inet;
end;
$$;

create function public.preparar_registro(correo text, nacimiento date, version_aceptada smallint,
                                        modelo text, sistema text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  origen inet := privado.ip_de_aceptacion();
  clave uuid;
begin
  if version_aceptada is distinct from privado.version_vigente()
     or privado.es_mayor(nacimiento) is not true
     or length(btrim(correo)) not between 3 and 320 then raise exception 'Registro inválido'; end if;
  perform pg_advisory_xact_lock(hashtext(host(origen)));
  delete from privado.altas_pendientes where aceptado_en < now() - interval '10 minutes';
  if (select count(*) from privado.altas_pendientes where ip = origen) >= 10 then
    raise exception 'Demasiados intentos';
  end if;
  insert into privado.altas_pendientes(correo_hash,fecha,version,ip,modelo,sistema)
    values (extensions.digest(lower(btrim(correo)), 'sha256'),nacimiento,version_aceptada,origen,modelo,sistema)
    returning comprobante into clave;
  return clave;
end;
$$;
revoke all on function public.preparar_registro(text,date,smallint,text,text) from public, authenticated;
grant execute on function public.preparar_registro(text,date,smallint,text,text) to anon;

create function privado.validar_alta() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  alta privado.altas_pendientes;
begin
  -- Las altas federadas completan sus datos después del código de ingreso.
  if new.raw_app_meta_data->>'provider' is distinct from 'email'
     and coalesce(new.encrypted_password,'') = '' then return new; end if;
  delete from privado.altas_pendientes
    where comprobante = (new.raw_user_meta_data #>> '{registro,terminos,comprobante}')::uuid
      and correo_hash = extensions.digest(lower(btrim(new.email)), 'sha256')
      and aceptado_en >= now() - interval '10 minutes'
      and version = privado.version_vigente()
    returning * into alta;
  if not found then raise exception 'Falta validar el registro'; end if;
  insert into privado.nacimientos values (new.id, alta.fecha);
  insert into privado.consentimientos(persona_id,version,aceptado_en,ip,modelo,sistema)
    values (new.id,alta.version,alta.aceptado_en,alta.ip,alta.modelo,alta.sistema);
  return new;
end;
$$;
create trigger validar_alta after insert on auth.users for each row execute function privado.validar_alta();

-- El código sigue siendo el requisito para leer el perfil propio y completar
-- los datos. El resto de las RLS/RPC usa la guarda más estricta de abajo.
create or replace function public.mi_sesion_esta_verificada() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select from privado.sesiones_verificadas
    where sesion_id = privado.sesion_actual() and persona_id = (select auth.uid())
      and public.cuenta_activa(persona_id));
$$;

create function public.mi_privacidad() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  yo uuid := auth.uid();
begin
  if not public.mi_sesion_esta_verificada() then raise insufficient_privilege; end if;
  return jsonb_build_object(
    'fecha', not exists (select from privado.nacimientos where persona_id = yo),
    'aceptar', not exists (select from privado.consentimientos where persona_id = yo and version >= privado.version_exigida()),
    'version', privado.version_vigente());
end;
$$;

create function public.completar_privacidad(nacimiento date, version_aceptada smallint, modelo text, sistema text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  yo uuid := auth.uid();
  pendientes jsonb;
begin
  perform 1 from auth.users where id = yo for update;
  pendientes := public.mi_privacidad();
  if (pendientes->>'fecha')::boolean then
    if privado.es_mayor(nacimiento) is not true then raise exception 'Fecha inválida'; end if;
    insert into privado.nacimientos values (yo,nacimiento);
  elsif nacimiento is not null then
    raise exception 'La fecha ya está registrada';
  end if;
  if (pendientes->>'aceptar')::boolean then
    if version_aceptada is distinct from privado.version_vigente() then raise exception 'Falta aceptar'; end if;
    insert into privado.consentimientos(persona_id,version,ip,modelo,sistema)
      values (yo,version_aceptada,privado.ip_de_aceptacion(),modelo,sistema);
    update public.perfiles set terminos_version = version_aceptada, terminos_aceptados_en = statement_timestamp()
      where id = yo;
  end if;
end;
$$;
revoke all on function public.mi_privacidad(), public.completar_privacidad(date,smallint,text,text)
  from public, anon;
grant execute on function public.mi_privacidad(), public.completar_privacidad(date,smallint,text,text)
  to authenticated;

create or replace function privado.sesion_verificada() returns boolean
language sql stable security definer set search_path = '' as $$
  select public.mi_sesion_esta_verificada()
    and exists (select from privado.nacimientos where persona_id = auth.uid())
    and exists (select from privado.consentimientos where persona_id = auth.uid() and version >= privado.version_exigida());
$$;
drop policy "Solo con el código del mail" on public.perfiles;
create policy "Leer perfil propio con código" on public.perfiles as restrictive for select
  to authenticated using ((select public.mi_sesion_esta_verificada()));
create policy "Alta con privacidad" on public.perfiles as restrictive for insert
  to authenticated with check ((select privado.sesion_verificada()));
create policy "Edición con privacidad" on public.perfiles as restrictive for update
  to authenticated using ((select privado.sesion_verificada())) with check ((select privado.sesion_verificada()));

-- El cliente antiguo manda su reloj y versión. Nunca usarlos como prueba.
create function privado.constancia_del_perfil() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  select version, aceptado_en into new.terminos_version, new.terminos_aceptados_en
    from privado.consentimientos where persona_id = new.id and version >= privado.version_exigida()
    order by version desc limit 1;
  return new;
end;
$$;
create trigger constancia_del_perfil before insert on public.perfiles
  for each row execute function privado.constancia_del_perfil();
revoke all on function privado.constancia_del_perfil(), privado.validar_alta(), privado.ip_de_aceptacion(),
  privado.version_exigida(), privado.version_vigente(), privado.es_mayor(date) from public, anon, authenticated;

commit;
