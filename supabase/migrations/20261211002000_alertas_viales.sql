begin;

create table public.alertas_viales (
  id uuid primary key default gen_random_uuid(),
  autor uuid not null default auth.uid() references public.perfiles(id) on delete cascade,
  tipo text not null check (tipo in ('control', 'calle', 'robo', 'accidente', 'cierre')),
  latitud double precision not null check (latitud between -90 and 90),
  longitud double precision not null check (longitud between -180 and 180),
  creada timestamptz not null default clock_timestamp(),
  vence timestamptz not null
);

-- Una columna ordinaria incluye el vencimiento en los eventos de Realtime.
create function privado.fijar_vencimiento_alerta_vial() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.vence := new.creada +
    case when new.tipo = 'robo' then interval '24 hours' else interval '6 hours' end;
  return new;
end;
$$;

revoke all on function privado.fijar_vencimiento_alerta_vial() from public, anon, authenticated;

create trigger fijar_vencimiento_alerta_vial
before insert on public.alertas_viales
for each row execute function privado.fijar_vencimiento_alerta_vial();

create index alertas_viales_vence on public.alertas_viales (vence);
create index alertas_viales_autor on public.alertas_viales (autor);

alter table public.alertas_viales enable row level security;
revoke all on public.alertas_viales from public, anon, authenticated;
grant select, delete on public.alertas_viales to authenticated;
grant insert (tipo, latitud, longitud) on public.alertas_viales to authenticated;

create policy alertas_viales_visibles on public.alertas_viales for select to authenticated
  using (vence > statement_timestamp() and (select privado.sesion_verificada())
    and privado.sin_bloqueo(autor));
create policy publicar_alerta_vial on public.alertas_viales for insert to authenticated
  with check (autor = (select auth.uid()) and (select privado.sesion_verificada()));
create policy borrar_alerta_vial on public.alertas_viales for delete to authenticated
  using (autor = (select auth.uid()) and (select privado.sesion_verificada())
    and vence > statement_timestamp());

-- La última publicación por autor y tipo sobrevive al borrado de la alerta.
create table privado.ultimas_alertas_viales (
  autor uuid not null references public.perfiles(id) on delete cascade,
  tipo text not null,
  creada timestamptz not null,
  primary key (autor, tipo)
);
alter table privado.ultimas_alertas_viales enable row level security;
revoke all on privado.ultimas_alertas_viales from public, anon, authenticated;

create function privado.limitar_alerta_vial() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into privado.ultimas_alertas_viales as ultima (autor, tipo, creada)
  values (new.autor, new.tipo, new.creada)
  on conflict (autor, tipo) do update set creada = excluded.creada
    where ultima.creada <= excluded.creada - interval '1 minute';

  if not found then
    raise exception 'Ya publicaste una alerta vial de ese tipo en el último minuto.'
      using errcode = '23505';
  end if;
  return null;
end;
$$;
revoke all on function privado.limitar_alerta_vial() from public, anon, authenticated;

create trigger limitar_alerta_vial
after insert on public.alertas_viales
for each row execute function privado.limitar_alerta_vial();

alter publication supabase_realtime add table public.alertas_viales;

do $$
begin
  if exists (select from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule(
      'purgar-alertas-viales', '*/15 * * * *',
      $purga$delete from public.alertas_viales where vence <= statement_timestamp();
      delete from privado.ultimas_alertas_viales where creada <= statement_timestamp() - interval '1 minute';$purga$
    );
  end if;
end;
$$;

commit;
