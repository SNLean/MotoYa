-- Aplicación manual. El envío no lee ni modifica el consentimiento de perfiles.
begin;

create schema if not exists privado;
create table privado.campanas_legales (
  version integer primary key check (version > 0),
  huella text not null check (huella ~ '^[0-9a-f]{64}$'),
  corte timestamptz not null default now()
);
create table privado.avisos_legales (
  id uuid primary key default gen_random_uuid(),
  version integer not null references privado.campanas_legales,
  persona_id uuid not null references auth.users on delete cascade,
  intento smallint not null check (intento between 1 and 3),
  inicio timestamptz not null default now(),
  fin timestamptz,
  estado text not null default 'reservado'
    check (estado in ('reservado','aceptado','temporal','rechazado','incierto')),
  unique (version, persona_id, intento)
);
create index avisos_legales_inicio on privado.avisos_legales (inicio);
revoke all on privado.campanas_legales, privado.avisos_legales from public, anon, authenticated;

-- La consulta previa devuelve sólo cantidades. La reserva serializa incluso
-- campañas distintas para compartir el tope horario de la casilla.
create function public.proximo_aviso_legal(p_version integer, p_huella text, p_reservar boolean default false)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  campana privado.campanas_legales;
  candidato record;
  reserva uuid;
begin
  if p_reservar then
    perform pg_advisory_xact_lock(20261213000700);
    insert into privado.campanas_legales(version, huella) values (p_version, p_huella)
      on conflict do nothing;
  end if;
  select * into campana from privado.campanas_legales where version = p_version;
  if found and campana.huella is distinct from p_huella then
    raise exception 'Contenido distinto para la misma versión';
  end if;

  if p_reservar and (select count(*) from privado.avisos_legales
                     where inicio > now() - interval '1 hour') >= 40 then
    return '{"estado":"limite"}';
  end if;

  select u.id, u.email, coalesce(a.intento, 0) + 1 as intento,
         count(*) over () as disponibles
    into candidato
    from auth.users u
    left join lateral (
      select intento, estado, fin from privado.avisos_legales
      where version = p_version and persona_id = u.id
      order by intento desc limit 1
    ) a on true
    where u.created_at <= coalesce(campana.corte, now())
      and u.deleted_at is null and not coalesce(u.is_anonymous, false)
      and u.email_confirmed_at is not null and coalesce(u.email, '') <> ''
      and (a.intento is null or (a.estado = 'temporal' and a.intento < 3
           and a.fin <= now() - interval '1 hour'))
    order by u.id limit 1;

  if p_reservar is not true then
    return jsonb_build_object('disponibles', coalesce(candidato.disponibles, 0));
  end if;
  if candidato.id is null then
    return '{"estado":"sin_disponibles"}';
  end if;
  insert into privado.avisos_legales(version, persona_id, intento)
    values (p_version, candidato.id, candidato.intento) returning id into reserva;
  return jsonb_build_object('estado','reservado','id',reserva,'email',candidato.email);
end;
$$;

create function public.finalizar_aviso_legal(p_id uuid, p_estado text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  update privado.avisos_legales set estado = p_estado, fin = now()
    where id = p_id and estado = 'reservado' and p_estado <> 'reservado';
  return found;
end;
$$;

revoke all on function public.proximo_aviso_legal(integer,text,boolean),
  public.finalizar_aviso_legal(uuid,text) from public, anon, authenticated;
grant execute on function public.proximo_aviso_legal(integer,text,boolean),
  public.finalizar_aviso_legal(uuid,text) to service_role;
commit;
