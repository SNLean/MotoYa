-- Un reporte por miembro y conversación. No copiar mensajes ni archivos privados.
create table public.reportes_chat (
  chat_id uuid not null references public.chats(id) on delete cascade,
  reportante_id uuid not null references auth.users(id) on delete cascade,
  motivo text not null check (motivo in ('Spam', 'Acoso', 'Otro motivo')),
  creado_en timestamptz not null default now(),
  primary key (chat_id, reportante_id)
);
create index reportes_chat_reportante on public.reportes_chat(reportante_id);
alter table public.reportes_chat enable row level security;
revoke all on public.reportes_chat from public, anon, authenticated;
grant insert (chat_id, reportante_id, motivo) on public.reportes_chat to authenticated;
create policy reportar_chat_propio on public.reportes_chat
  for insert to authenticated with check (
    reportante_id = (select auth.uid()) and (select privado.sesion_verificada())
    and exists (select 1 from public.chats c where c.id = reportes_chat.chat_id)
  );
