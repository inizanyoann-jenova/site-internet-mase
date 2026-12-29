-- Document Unique : un document par utilisateur, stocké en JSON.
create table if not exists duerp_docs (
  user_id    uuid primary key references auth.users on delete cascade,
  data       jsonb not null,
  updated_at timestamptz not null default now()
);

alter table duerp_docs enable row level security;

drop policy if exists "CRUD par propriétaire" on duerp_docs;
create policy "CRUD par propriétaire"
  on duerp_docs for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Droits explicites : la règle ci-dessus limite chacun à son propre document.
grant select, insert, update, delete on duerp_docs to authenticated;
grant all on duerp_docs to service_role;
