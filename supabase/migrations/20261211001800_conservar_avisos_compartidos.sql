alter table public.notificaciones_muro
  alter column publicacion_id drop not null,
  add constraint aviso_sin_destino check (publicacion_id is not null or tipo in ('repost','cita'));

-- Desvincular solo estos avisos antes del CASCADE de likes y comentarios.
create function privado.conservar_aviso_compartido() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.notificaciones_muro set publicacion_id = null
  where publicacion_id = old.id and tipo in ('repost','cita');
  return old;
end;
$$;
revoke all on function privado.conservar_aviso_compartido() from public, anon, authenticated;
create trigger conservar_aviso_compartido before delete on public.publicaciones
  for each row when (old.repost_de is not null)
  execute function privado.conservar_aviso_compartido();

alter policy mis_notificaciones_muro on public.notificaciones_muro
  using (destinatario = (select auth.uid()) and (select privado.sesion_verificada())
    and privado.sin_bloqueo(actor)
    and (publicacion_id is null or exists (
      select from public.publicaciones p where p.id = notificaciones_muro.publicacion_id)));

create or replace function public.leer_notificaciones(ids uuid[]) returns void
language sql security definer set search_path = '' as $$
  update public.notificaciones_muro n
  set leida = true
  where n.id = any(ids) and not n.leida
    and n.destinatario = (select auth.uid()) and (select privado.sesion_verificada())
    and privado.sin_bloqueo(n.actor)
    and (n.publicacion_id is null or exists (
      select from public.publicaciones p where p.id = n.publicacion_id
        and privado.sin_bloqueo(p.autor_id) and privado.original_visible(p.repost_de)));
$$;
