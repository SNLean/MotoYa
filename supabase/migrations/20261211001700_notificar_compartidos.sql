alter table public.notificaciones_muro
  drop constraint notificaciones_muro_check1,
  add constraint tipo_aviso_muro check (
    (tipo in ('like','repost','cita') and comentario_id is null)
    or (tipo = 'comentario' and comentario_id is not null)
  );

-- Apuntar a la publicación nueva permite abrir la cita y quitar el aviso al borrarla.
create function privado.notificar_compartido() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.notificaciones_muro (destinatario, actor, publicacion_id, tipo)
  select p.autor_id, new.autor_id, new.id,
    case when new.texto = '' then 'repost' else 'cita' end
  from public.publicaciones p
  where p.id = new.repost_de and p.autor_id <> new.autor_id;
  return null;
end;
$$;
revoke all on function privado.notificar_compartido() from public, anon, authenticated;
create trigger notificar_compartido after insert on public.publicaciones
  for each row when (new.repost_de is not null)
  execute function privado.notificar_compartido();
