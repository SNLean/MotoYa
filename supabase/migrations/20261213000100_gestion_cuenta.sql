begin;

-- Sin fila = activa. Una fecha pasada es irreversible, incluso si falla Storage.
create table privado.bajas (
  persona_id uuid primary key references auth.users(id) on delete cascade,
  limite timestamptz not null,
  ultimo_intento timestamptz,
  turno uuid
);
create index bajas_por_limite on privado.bajas(limite);

create table privado.codigos_cuenta (
  persona_id uuid primary key references auth.users(id) on delete cascade,
  accion text not null,
  hash bytea not null,
  vence timestamptz not null,
  intentos int not null
);
create table privado.envios_cuenta (
  persona_id uuid not null references auth.users(id) on delete cascade,
  enviado timestamptz not null
);
create index envios_cuenta_persona on privado.envios_cuenta(persona_id, enviado);
alter table privado.bajas enable row level security;
alter table privado.codigos_cuenta enable row level security;
alter table privado.envios_cuenta enable row level security;
revoke all on privado.bajas, privado.codigos_cuenta, privado.envios_cuenta
  from public, anon, authenticated;

create function public.cuenta_activa(persona uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select from auth.users where id = persona and deleted_at is null)
     and not exists (select from privado.bajas where persona_id = persona);
$$;
revoke all on function public.cuenta_activa(uuid) from public, anon;
grant execute on function public.cuenta_activa(uuid) to authenticated, service_role;

-- Única consulta previa al código de ingreso. No admite consultar otra cuenta.
create function public.estado_de_cuenta() returns text
language sql stable security definer set search_path = '' as $$
  select to_char(limite at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
  from privado.bajas where persona_id = (select auth.uid());
$$;
revoke all on function public.estado_de_cuenta() from public, anon;
grant execute on function public.estado_de_cuenta() to authenticated;

create or replace function privado.sesion_verificada() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select from privado.sesiones_verificadas
    where sesion_id = privado.sesion_actual() and persona_id = (select auth.uid())
      and public.cuenta_activa(persona_id)
  );
$$;

-- No emitir códigos de ingreso para cuentas suspendidas ni para sesiones ajenas.
alter function public.nuevo_codigo_de_ingreso(uuid,uuid) set schema privado;
create function public.nuevo_codigo_de_ingreso(persona uuid, sesion uuid) returns text
language plpgsql security definer set search_path = '' as $$
begin
  if public.cuenta_activa(persona) and exists (
    select from auth.sessions where id = sesion and user_id = persona
  ) then
    return privado.nuevo_codigo_de_ingreso(persona, sesion);
  end if;
  return null;
end;
$$;
revoke all on function public.nuevo_codigo_de_ingreso(uuid,uuid) from public, anon, authenticated;
grant execute on function public.nuevo_codigo_de_ingreso(uuid,uuid) to service_role;

-- La fila Auth serializa envíos, cambios de correo, intentos y transiciones.
-- Solo la función Edge recibe el código o el UUID que debe purgar.
create function public.gestionar_cuenta(correo text, accion text, codigo text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  persona uuid;
  limite_actual timestamptz;
  ahora timestamptz;
  desafio privado.codigos_cuenta;
  secreto text;
  contexto text;
begin
  if accion is null or accion not in ('desactivar','recuperar','eliminar') then return null; end if;
  select id into persona from auth.users
    where email = correo and email_confirmed_at is not null and deleted_at is null
      and not is_sso_user
    for update;
  if not found then return null; end if;
  select limite into limite_actual from privado.bajas where persona_id = persona;
  ahora := clock_timestamp();
  if limite_actual <= ahora
    or (accion = 'desactivar' and limite_actual is not null)
    or (accion = 'recuperar' and limite_actual is null) then return null; end if;

  contexto := ':' || persona::text || ':' || accion || ':' || correo;
  if codigo is null then
    if exists (select from privado.envios_cuenta where persona_id = persona
          and enviado > ahora - interval '1 minute')
      or (select count(*) from privado.envios_cuenta where persona_id = persona
          and enviado > ahora - interval '1 hour') >= 5 then return null; end if;
    secreto := lpad(((('x' || encode(extensions.gen_random_bytes(4),'hex'))::bit(32)::bigint)
      % 1000000)::text, 6, '0');
    insert into privado.codigos_cuenta values
      (persona, accion, extensions.digest(secreto || contexto,'sha256'), ahora + interval '10 minutes', 0)
    on conflict (persona_id) do update set accion = excluded.accion, hash = excluded.hash,
      vence = excluded.vence, intentos = 0;
    insert into privado.envios_cuenta values (persona, ahora);
    return secreto;
  end if;

  select * into desafio from privado.codigos_cuenta where persona_id = persona for update;
  if not found or desafio.vence <= ahora or desafio.intentos >= 5 then return null; end if;
  if desafio.accion <> accion or desafio.hash <> extensions.digest(codigo || contexto,'sha256') then
    update privado.codigos_cuenta set intentos = intentos + 1 where persona_id = persona;
    return null;
  end if;
  delete from privado.codigos_cuenta where persona_id = persona;
  -- CASCADE quita códigos de ingreso, verificaciones y refresh tokens. También
  -- al recuperar: ninguna sesión iniciada durante la baja queda habilitada.
  delete from auth.sessions where user_id = persona;
  if accion = 'recuperar' then
    delete from privado.bajas where persona_id = persona;
  else
    insert into privado.bajas(persona_id, limite)
    values (persona, case when accion = 'eliminar' then ahora else ahora + interval '8640 hours' end)
    on conflict (persona_id) do update set limite = excluded.limite;
  end if;
  return persona::text;
end;
$$;
revoke all on function public.gestionar_cuenta(text,text,text) from public, anon, authenticated;
grant execute on function public.gestionar_cuenta(text,text,text) to service_role;

commit;
