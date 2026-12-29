-- Outils guidés (accueil, causerie, visite, plan de prévention, audit à blanc) :
-- un document par utilisateur et par outil, stocké en JSON.
create table if not exists outils_docs (
  user_id    uuid not null references auth.users on delete cascade,
  outil      text not null check (length(outil) between 1 and 40),
  data       jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, outil)
);

alter table outils_docs enable row level security;

drop policy if exists "CRUD par propriétaire" on outils_docs;
create policy "CRUD par propriétaire"
  on outils_docs for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on outils_docs from anon, authenticated;
grant select, insert, update, delete on outils_docs to authenticated;
grant all on outils_docs to service_role;
