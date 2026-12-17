begin;

-- La RLS de amistades sigue reservando los vínculos a sus participantes.
create function public.cantidad_amigos(persona uuid) returns bigint
language sql stable security definer set search_path = '' as $$
  select case when privado.sin_bloqueo(persona)
    and privado.cuenta_activa(persona)
    and exists (select from public.perfiles_publicos p where p.id = persona)
  then (
    select count(*) from public.amistades a
    where (a.persona_a = persona or a.persona_b = persona)
      and privado.cuenta_activa(case when a.persona_a = persona then a.persona_b else a.persona_a end)
  ) end
$$;

revoke all on function public.cantidad_amigos(uuid) from public, anon;
grant execute on function public.cantidad_amigos(uuid) to authenticated;
commit;
