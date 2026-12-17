begin;
-- No hay FK: la huella debe sobrevivir a la eliminación de auth.users.
-- Sin correo, DNI, tokens ni UUID en claro. No se expone por PostgREST.
create table privado.registro_bajas (
  numero bigint generated always as identity primary key,
  huella text not null,
  estado text not null check (estado in ('activa','pendiente','eliminada')),
  registrado timestamptz not null default clock_timestamp(),
  limite timestamptz,
  check ((estado = 'pendiente') = (limite is not null))
);
alter table privado.registro_bajas enable row level security;
revoke all on privado.registro_bajas from public, anon, authenticated, service_role;
create index registro_bajas_persona on privado.registro_bajas(huella, numero desc);

create function privado.registrar_baja() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  persona uuid;
  vence timestamptz;
  estado_actual text := 'activa';
begin
  if tg_table_schema = 'auth' then
    if tg_op = 'DELETE' then
      persona := old.id;
      estado_actual := 'eliminada';
    elsif tg_op = 'UPDATE' and new.deleted_at is not distinct from old.deleted_at then
      return null;
    else
      persona := new.id;
      if new.deleted_at is not null then estado_actual := 'eliminada'; end if;
    end if;
  elsif tg_op = 'DELETE' then
    persona := old.persona_id;
    -- El borrado en cascada de la baja NO es una recuperación.
    if not exists (select from auth.users where id = persona and deleted_at is null) then
      return null;
    end if;
    if old.limite <= statement_timestamp() then raise exception 'Baja irreversible'; end if;
  else
    persona := new.persona_id;
    if new.limite <= clock_timestamp() then estado_actual := 'eliminada';
    else estado_actual := 'pendiente'; vence := new.limite;
    end if;
  end if;
  insert into privado.registro_bajas(huella,estado,limite)
    values (encode(sha256(convert_to(persona::text,'UTF8')),'hex'),estado_actual,vence);
  return null;
end $$;
revoke all on function privado.registrar_baja() from public, anon, authenticated, service_role;

create trigger registrar_cuenta after insert or delete or update of deleted_at on auth.users
  for each row execute function privado.registrar_baja();
create trigger registrar_estado after insert or delete or update of limite on privado.bajas
  for each row execute function privado.registrar_baja();

-- Línea base con ambos triggers instalados en la misma transacción.
insert into privado.registro_bajas(huella,estado,limite)
select encode(sha256(convert_to(u.id::text,'UTF8')),'hex'),
  case when u.deleted_at is not null or b.limite <= now() then 'eliminada'
       when b.limite is not null then 'pendiente' else 'activa' end,
  case when u.deleted_at is null and b.limite > now() then b.limite end
from auth.users u left join privado.bajas b on b.persona_id = u.id;
commit;
