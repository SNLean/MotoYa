-- Pedidos (decisión docs/decisiones/0028, paso 6): la tabla pedidos, su RLS y el disparador
-- reglas_de_pedido con las reglas del store (quién cancela, acepta y termina).
--
-- NO se aplica sola. Aplicarla a mano, una vez, primero en el proyecto de prueba («MotoYa»)
-- y en «MotoYa Producción» solo con el OK del dueño: Supabase > SQL Editor > pegar este
-- archivo > Run. Va entera en una transacción: si algo falla, no cambia nada. Después,
-- correr supabase/pruebas/pedidos.sql y revisar el Security Advisor.
--
-- El resultado es el mismo que supabase/schemas/pedidos.sql (tabla nueva: se crea una sola vez).

begin;

create table if not exists public.pedidos (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('viaje', 'paquete')),
  solicitante_id uuid not null references public.perfiles (id) on delete cascade,
  origen text not null check (char_length(btrim(origen)) between 1 and 80),
  destino text not null check (char_length(btrim(destino)) between 1 and 80),
  detalle text not null default '' check (char_length(detalle) <= 140),
  -- En pesos argentinos.
  precio_ofrecido bigint not null check (precio_ofrecido > 0),
  estado text not null default 'buscando'
    check (estado in ('buscando', 'aceptado', 'terminado', 'cancelado')),
  conductor_id uuid references public.perfiles (id) on delete set null,
  creado_en timestamptz not null default now(),
  -- Un paquete dice qué se envía.
  constraint paquete_con_detalle check (tipo <> 'paquete' or char_length(btrim(detalle)) >= 1),
  -- Aceptado o terminado tiene conductor; buscando o cancelado, no.
  constraint conductor_segun_estado check (
    (estado in ('aceptado', 'terminado')) = (conductor_id is not null)
  )
);
create index if not exists pedidos_estado on public.pedidos (estado);
create index if not exists pedidos_solicitante on public.pedidos (solicitante_id);
create index if not exists pedidos_conductor on public.pedidos (conductor_id);

create or replace function public.reglas_de_pedido()
  returns trigger
  language plpgsql
  security invoker
  set search_path = ''
as $$
declare
  yo uuid := (select auth.uid());
begin
  -- Lo demás del pedido no cambia después de crearlo.
  if (new.id, new.tipo, new.solicitante_id, new.origen, new.destino, new.detalle,
      new.precio_ofrecido, new.creado_en)
     is distinct from
     (old.id, old.tipo, old.solicitante_id, old.origen, old.destino, old.detalle,
      old.precio_ofrecido, old.creado_en) then
    raise exception 'Un pedido no se edita.' using errcode = 'check_violation';
  end if;

  if old.estado = 'buscando' and new.estado = 'cancelado' and new.conductor_id is null
     and yo = old.solicitante_id then
    return new;
  end if;

  if old.estado = 'buscando' and new.estado = 'aceptado' and new.conductor_id = yo
     and yo <> old.solicitante_id
     and exists (select 1 from public.perfiles p where p.id = yo and p.moto_marca is not null) then
    return new;
  end if;

  if old.estado = 'aceptado' and new.estado = 'terminado' and new.conductor_id = old.conductor_id
     and yo = old.conductor_id then
    return new;
  end if;

  raise exception 'Ese cambio en el pedido no se puede hacer.' using errcode = 'check_violation';
end;
$$;

revoke execute on function public.reglas_de_pedido() from public, anon, authenticated;

drop trigger if exists reglas_de_pedido on public.pedidos;
create trigger reglas_de_pedido
  before update on public.pedidos
  for each row execute function public.reglas_de_pedido();

alter table public.pedidos enable row level security;

revoke all on table public.pedidos from anon, authenticated;
grant select, insert on table public.pedidos to authenticated;
grant update (estado, conductor_id) on table public.pedidos to authenticated;

create policy "Se ven los pedidos que buscan y los propios"
  on public.pedidos for select
  to authenticated
  using (
    estado = 'buscando'
    or (select auth.uid()) in (solicitante_id, conductor_id)
  );

create policy "Cada persona pide en nombre propio"
  on public.pedidos for insert
  to authenticated
  with check (
    (select auth.uid()) = solicitante_id and estado = 'buscando' and conductor_id is null
  );

-- Qué cambio de estado vale lo decide el disparador; acá, sobre qué pedidos se puede intentar.
create policy "Se cambian los pedidos que buscan y los propios"
  on public.pedidos for update
  to authenticated
  using (
    estado = 'buscando'
    or (select auth.uid()) in (solicitante_id, conductor_id)
  )
  with check ((select auth.uid()) in (solicitante_id, conductor_id));

commit;
