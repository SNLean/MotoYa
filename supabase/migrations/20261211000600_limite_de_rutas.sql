-- Límite de pedidos de ruta por persona (decisión docs/decisiones/0028, paso 9): la tabla
-- pedidos_de_ruta y la función gastar_pedido_de_ruta, que usa calcular-ruta.
--
-- NO se aplica sola. Aplicarla a mano, una vez, primero en el proyecto de prueba («MotoYa»)
-- y en «MotoYa Producción» solo con el OK del dueño: Supabase > SQL Editor > pegar este
-- archivo > Run. Va entera en una transacción: si algo falla, no cambia nada. Después,
-- correr supabase/pruebas/limite_de_rutas.sql, revisar el Security Advisor y volver a
-- publicar la función calcular-ruta.
--
-- El resultado es el mismo que supabase/schemas/limite_de_rutas.sql.

begin;

create table if not exists public.pedidos_de_ruta (
  persona_id uuid not null references auth.users (id) on delete cascade,
  hora timestamptz not null,
  cantidad integer not null default 0 check (cantidad >= 0),
  primary key (persona_id, hora)
);

create index if not exists pedidos_de_ruta_hora on public.pedidos_de_ruta (hora);

-- Nadie la lee ni la escribe desde la API: solo la función de abajo.
alter table public.pedidos_de_ruta enable row level security;
revoke all on public.pedidos_de_ruta from public, anon, authenticated;

-- Suma un pedido a la hora actual de quien llama y dice si todavía está dentro del límite
-- (30 por hora). shortcut: ventana fija por hora, así que en el cambio de hora se pueden
-- juntar hasta 60 seguidos; pasar a ventana móvil si eso llega a pesar en la factura.
create or replace function public.gastar_pedido_de_ruta()
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  yo uuid := (select auth.uid());
  usados integer;
begin
  if yo is null then
    raise exception 'Sin sesión' using errcode = '42501';
  end if;

  delete from public.pedidos_de_ruta where hora < now() - interval '1 day';

  insert into public.pedidos_de_ruta as p (persona_id, hora, cantidad)
  values (yo, date_trunc('hour', now()), 1)
  on conflict (persona_id, hora) do update set cantidad = p.cantidad + 1
  returning cantidad into usados;

  return usados <= 30;
end;
$$;

revoke all on function public.gastar_pedido_de_ruta() from public, anon;
grant execute on function public.gastar_pedido_de_ruta() to authenticated;

commit;
