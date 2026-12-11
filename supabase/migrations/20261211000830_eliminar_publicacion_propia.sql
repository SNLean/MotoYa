grant delete on public.publicaciones to authenticated;
create policy eliminar_propia on public.publicaciones for delete to authenticated
  using (autor_id = (select auth.uid()) and (select privado.sesion_verificada()));
