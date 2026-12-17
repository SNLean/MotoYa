begin;
set local plpgsql.check_asserts = on;
do $$
declare
  persona uuid := gen_random_uuid();
  hash text := encode(sha256(convert_to(persona::text,'UTF8')),'hex');
  vence timestamptz := now() + interval '360 days';
begin
  assert not has_table_privilege('authenticated','privado.registro_bajas','select,insert,delete,update');
  assert not has_table_privilege('anon','privado.registro_bajas','select,insert,delete,update');
  insert into auth.users(id,email) values (persona,persona::text||'@example.invalid');
  insert into privado.bajas(persona_id,limite) values (persona,vence);
  assert exists(select from privado.registro_bajas where huella=hash and limite=vence);
  update privado.bajas set ultimo_intento=now() where persona_id=persona;
  delete from privado.bajas where persona_id=persona;
  insert into privado.bajas(persona_id,limite) values (persona,now());
  assert (select estado from privado.registro_bajas where huella=hash order by numero desc limit 1)='eliminada';
  perform public.purgar_cuenta(persona);
  assert not exists(select from auth.users where id=persona);
  assert (select array_agg(estado order by numero) from privado.registro_bajas where huella=hash)
    = array['activa','pendiente','activa','eliminada','eliminada'];
end $$;
rollback;
