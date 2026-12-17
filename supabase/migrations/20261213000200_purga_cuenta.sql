begin;

-- El SET NULL de la FK del conductor no debe borrar el historial del solicitante.
-- Solo se permite desde la cascada al desaparecer el perfil.
alter table public.pedidos drop constraint conductor_segun_estado,
  add constraint conductor_segun_estado check (
    estado = 'terminado' or (estado = 'aceptado') = (conductor_id is not null)
  );
create or replace function public.reglas_de_pedido() returns trigger
language plpgsql security invoker set search_path = '' as $$
declare
  yo uuid := (select auth.uid());
begin
  if (new.id, new.tipo, new.solicitante_id, new.origen, new.destino, new.detalle,
      new.precio_ofrecido, new.creado_en)
     is distinct from
     (old.id, old.tipo, old.solicitante_id, old.origen, old.destino, old.detalle,
      old.precio_ofrecido, old.creado_en) then
    raise exception 'Un pedido no se edita.' using errcode = 'check_violation';
  end if;
  if pg_trigger_depth() > 1 and old.conductor_id is not null and new.conductor_id is null
      and not exists (select from public.perfiles where id = old.conductor_id) then
    if old.estado = 'aceptado' then new.estado := 'cancelado'; end if;
    return new;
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

-- No borrar storage.objects con SQL: la Edge quita los objetos por Storage API
-- y vuelve a consultar hasta que no haya archivos. Nunca confiar en rutas del cliente.
create function public.purgar_cuenta(persona uuid) returns table(bucket text, ruta text)
language plpgsql security definer set search_path = '' as $$
begin
  perform from auth.users where id = persona for update;
  if not exists (select from privado.bajas where persona_id = persona and limite <= clock_timestamp())
    then return; end if;
  return query select o.bucket_id, o.name from storage.objects o
    where o.bucket_id in ('fotos-articulos','historias') and o.name like persona::text || '/%'
    limit 100;
  if found then return; end if;

  -- El par directo también contiene el UUID. Conservar los mensajes de la contraparte.
  update public.chats set par_directo = 'baja:' || id::text
    where tipo = 'directo' and persona::text = any(string_to_array(par_directo, ':'));
  delete from auth.users where id = persona;
end;
$$;
revoke all on function public.purgar_cuenta(uuid) from public, anon, authenticated;
grant execute on function public.purgar_cuenta(uuid) to service_role;

-- El turno aleatorio de un uso solo habilita la purga vencida que eligió cron.
-- No se envía la clave de servicio por HTTP ni se almacena en la base.
create function public.tomar_purga(ticket uuid) returns uuid
language sql security definer set search_path = '' as $$
  update privado.bajas set turno = null where turno = ticket and limite <= now()
    and ultimo_intento > now() - interval '5 minutes' returning persona_id;
$$;
revoke all on function public.tomar_purga(uuid) from public, anon, authenticated;
grant execute on function public.tomar_purga(uuid) to service_role;

-- Configurar Vault «project_url» con https://<ref>.supabase.co (sin barra final).
create function privado.purgar_cuentas_vencidas() returns void
language plpgsql set search_path = '' as $$
declare
  destino text;
  baja record;
  ticket uuid;
begin
  delete from privado.envios_cuenta where enviado <= now() - interval '1 hour';
  delete from privado.codigos_cuenta where vence <= now();
  for baja in select persona_id from privado.bajas where limite <= now()
    and (ultimo_intento is null or ultimo_intento <= now() - interval '5 minutes')
    order by ultimo_intento nulls first, limite limit 25
  loop
    begin
      -- Sin objetos pendientes, SQL completa la baja sin depender de la red.
      if exists (select from public.purgar_cuenta(baja.persona_id)) then
        select decrypted_secret into destino from vault.decrypted_secrets where name = 'project_url';
        if destino is null then raise exception 'Falta project_url en Vault'; end if;
        ticket := gen_random_uuid();
        update privado.bajas set turno = ticket, ultimo_intento = now() where persona_id = baja.persona_id;
        perform net.http_post(url := destino || '/functions/v1/gestion-cuenta',
          body := jsonb_build_object('turno', ticket), timeout_milliseconds := 30000);
      end if;
    exception when others then
      update privado.bajas set ultimo_intento = now() where persona_id = baja.persona_id;
      raise warning 'No se pudo purgar una cuenta (%)', sqlstate;
    end;
  end loop;
end;
$$;
revoke all on function privado.purgar_cuentas_vencidas() from public, anon, authenticated;
do $$
begin
  if exists (select from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    create extension if not exists pg_net;
    perform cron.schedule('purgar-cuentas', '*/5 * * * *', 'select privado.purgar_cuentas_vencidas()');
  end if;
end;
$$;

commit;
