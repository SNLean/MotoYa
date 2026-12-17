-- Sólo en base descartable con auth.users vacía y la migración instalada.
begin;
do $$
declare
  huella text := repeat('a',64);
  r jsonb;
begin
  assert not has_function_privilege('authenticated',
    'public.proximo_aviso_legal(integer,text,boolean)', 'execute');
  assert not has_function_privilege('anon','public.finalizar_aviso_legal(uuid,text)', 'execute');
  insert into auth.users(id, email, created_at, email_confirmed_at)
    values (gen_random_uuid(), 'a@example.org', now(), now()),
           (gen_random_uuid(), 'b@example.org', now(), null);
  assert public.proximo_aviso_legal(2,huella) = '{"disponibles":1}'::jsonb;
  assert not exists (select from privado.campanas_legales);
  for n in 1..3 loop
    r := public.proximo_aviso_legal(2,huella,true);
    assert r->>'email' = 'a@example.org';
    assert public.proximo_aviso_legal(2,huella,true)->>'estado' = 'sin_disponibles';
    assert public.finalizar_aviso_legal((r->>'id')::uuid,'temporal');
    assert not public.finalizar_aviso_legal((r->>'id')::uuid,'aceptado');
    assert public.proximo_aviso_legal(2,huella,true)->>'estado' = 'sin_disponibles';
    update privado.avisos_legales set fin = now() - interval '2 hours';
  end loop;
  assert public.proximo_aviso_legal(2,huella,true)->>'estado' = 'sin_disponibles';
  r := public.proximo_aviso_legal(3,huella,true);
  assert public.finalizar_aviso_legal((r->>'id')::uuid,'aceptado');
  assert public.proximo_aviso_legal(3,huella,true)->>'estado' = 'sin_disponibles';
  begin
    perform public.proximo_aviso_legal(3,repeat('b',64),true);
    assert false;
  exception when raise_exception then
    assert sqlerrm = 'Contenido distinto para la misma versión';
  end;
  r := public.proximo_aviso_legal(4,huella,true);
  assert public.finalizar_aviso_legal((r->>'id')::uuid,'incierto');
  assert public.proximo_aviso_legal(4,huella,true)->>'estado' = 'sin_disponibles';
  for v in 5..39 loop
    assert public.proximo_aviso_legal(v,huella,true)->>'estado' = 'reservado';
  end loop;
  assert public.proximo_aviso_legal(40,huella,true)->>'estado' = 'limite';
end;
$$;
rollback;
