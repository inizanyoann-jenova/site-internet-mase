-- FICHIER GÉNÉRÉ à partir de supabase/migrations : installation complète sur un projet Supabase VIDE.
-- À coller une seule fois dans SQL Editor. En cas d'erreur, rien n'est appliqué.
begin;

-- ===== 20260602000000_create_matrices.sql =====
-- supabase/migrations/20260602_create_matrices.sql
create table if not exists matrices (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid references auth.users not null unique,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz default now()
);

alter table matrices enable row level security;

create policy "matrices_own_read"
  on matrices for select using (auth.uid() = user_id);

create policy "matrices_own_insert"
  on matrices for insert with check (auth.uid() = user_id);

create policy "matrices_own_update"
  on matrices for update using (auth.uid() = user_id);


-- ===== 20260602000001_purchases.sql =====
create table if not exists purchases (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid references auth.users not null,
  stripe_session_id text unique not null,
  amount_cents      int not null,
  created_at        timestamptz default now()
);

alter table purchases enable row level security;

create policy "Lecture par propriétaire"
  on purchases for select
  using (auth.uid() = user_id);


-- ===== 20260602000002_questionnaire_progress.sql =====
create table if not exists questionnaire_progress (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid references auth.users unique not null,
  answers    jsonb not null,
  updated_at timestamptz default now()
);

alter table questionnaire_progress enable row level security;

create policy "CRUD par propriétaire"
  on questionnaire_progress for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);


-- ===== 20260602000004_purchases_add_tool_slug.sql =====
-- Add tool_slug to purchases, backfill existing rows
alter table purchases
  add column if not exists tool_slug text not null default 'politique-sse';


-- ===== 20260602000010_companies.sql =====
-- supabase/migrations/20260602000010_companies.sql

-- Table des entreprises clientes
create table if not exists companies (
  id                   uuid primary key default gen_random_uuid(),
  name                 text not null,
  siret                text,
  admin_user_id        uuid references auth.users not null,
  stripe_customer_id   text unique,
  subscription_status  text not null default 'pending',
  tool_slug            text not null,
  created_at           timestamptz default now()
);

-- Contrainte : statuts valides
alter table companies
  add constraint companies_status_check
  check (subscription_status in ('pending', 'active', 'lifetime', 'canceled', 'past_due'));

-- Table des membres d'une entreprise
create table if not exists company_members (
  id                uuid primary key default gen_random_uuid(),
  company_id        uuid references companies not null,
  user_id           uuid references auth.users,
  email             text not null,
  role              text not null default 'lecteur',
  invitation_token  uuid unique,
  invited_at        timestamptz default now(),
  accepted_at       timestamptz
);

-- Contrainte : rôles valides
alter table company_members
  add constraint company_members_role_check
  check (role in ('admin', 'responsable_qhse', 'direction', 'lecteur', 'operateur'));

-- Index pour performances
create index on company_members (user_id);
create index on company_members (invitation_token) where invitation_token is not null;

-- Fonction helper : retourne le company_id de l'utilisateur courant (actif)
create or replace function get_user_company_id()
returns uuid
language sql
security definer
stable
as $$
  select cm.company_id
  from company_members cm
  join companies c on c.id = cm.company_id
  where cm.user_id = auth.uid()
    and cm.accepted_at is not null
    and c.subscription_status in ('active', 'lifetime')
  limit 1
$$;

-- RLS sur companies
alter table companies enable row level security;

create policy "Lecture membres actifs"
  on companies for select
  using (
    id = get_user_company_id()
    or admin_user_id = auth.uid()
  );

-- RLS sur company_members
alter table company_members enable row level security;

create policy "Lecture membres de sa company"
  on company_members for select
  using (company_id = get_user_company_id());

create policy "Admin peut inviter"
  on company_members for insert
  with check (
    company_id = get_user_company_id()
    and exists (
      select 1 from company_members cm2
      where cm2.company_id = company_id
        and cm2.user_id = auth.uid()
        and cm2.role = 'admin'
        and cm2.accepted_at is not null
    )
  );

create policy "Admin peut modifier les rôles"
  on company_members for update
  using (
    company_id = get_user_company_id()
    and exists (
      select 1 from company_members cm2
      where cm2.company_id = company_id
        and cm2.user_id = auth.uid()
        and cm2.role = 'admin'
        and cm2.accepted_at is not null
    )
  );

-- L'utilisateur peut accepter sa propre invitation (met à jour son user_id + accepted_at)
create policy "Accepter sa propre invitation"
  on company_members for update
  using (
    invitation_token is not null
    and email = (select email from auth.users where id = auth.uid())
  );


-- ===== 20260602000011_companies_security_fixes.sql =====
-- supabase/migrations/20260602000011_companies_security_fixes.sql
-- Fix RLS security issues found in 20260602000010_companies.sql

-- Fix 1 (Critical) — "Admin peut inviter" — ambiguous column reference
-- The INSERT policy's EXISTS subquery used bare `company_id` which is ambiguous.
-- Replace with get_user_company_id().

drop policy if exists "Admin peut inviter" on company_members;

create policy "Admin peut inviter"
  on company_members for insert
  with check (
    company_id = get_user_company_id()
    and exists (
      select 1 from company_members cm2
      where cm2.company_id = get_user_company_id()
        and cm2.user_id = auth.uid()
        and cm2.role = 'admin'
        and cm2.accepted_at is not null
    )
  );

-- Fix 2 (Critical) — "Accepter sa propre invitation" — add WITH CHECK to prevent privilege escalation
-- The UPDATE policy had no WITH CHECK, allowing a user to change their own role.
-- Add a WITH CHECK that constrains the new row.

drop policy if exists "Accepter sa propre invitation" on company_members;

create policy "Accepter sa propre invitation"
  on company_members for update
  using (
    invitation_token is not null
    and email = (select email from auth.users where id = auth.uid())
  )
  with check (
    user_id = auth.uid()
    and invitation_token is null
    and accepted_at is not null
  );

-- Fix 3 (Critical) — Missing DELETE policy on company_members
-- Without this, admins cannot revoke team members (silent failure).

create policy "Admin peut révoquer"
  on company_members for delete
  using (
    company_id = get_user_company_id()
    and exists (
      select 1 from company_members cm2
      where cm2.company_id = get_user_company_id()
        and cm2.user_id = auth.uid()
        and cm2.role = 'admin'
        and cm2.accepted_at is not null
    )
  );

-- Fix 4 (Important) — Missing UPDATE policy on companies (for onboarding)
-- Without this, the onboarding page cannot save the company name.

create policy "Admin peut modifier sa company"
  on companies for update
  using (admin_user_id = auth.uid())
  with check (admin_user_id = auth.uid());

-- Fix 5 (Important) — set search_path on get_user_company_id()
-- Replace the function to add `set search_path = ''` and qualify table names.

create or replace function get_user_company_id()
returns uuid
language sql
security definer
stable
set search_path = ''
as $$
  select cm.company_id
  from public.company_members cm
  join public.companies c on c.id = cm.company_id
  where cm.user_id = auth.uid()
    and cm.accepted_at is not null
    and c.subscription_status in ('active', 'lifetime')
  limit 1
$$;

-- Fix 6 (Important) — add index on companies(admin_user_id)

create index if not exists companies_admin_user_id_idx on companies (admin_user_id);


-- ===== 20260603000001_dashboard_modules.sql =====
-- ─── 1. TABLE risques (DUERP) ────────────────────────────────────────────────
create table if not exists risques (
  id                    uuid primary key default gen_random_uuid(),
  company_id            uuid not null references companies(id) on delete cascade,
  date_maj              date,
  unite_travail         text not null default '',
  famille_risque        text,
  danger                text not null,
  evenement_declencheur text,
  dommage_potentiel     text,
  personnes_exposees    text,
  gravite               int not null default 2 check (gravite between 1 and 4),
  probabilite           int not null default 2 check (probabilite between 1 and 4),
  criticite             int not null default 4,
  a_mesure_epc          boolean not null default false,
  mesures_epc           text,
  a_mesure_orga         boolean not null default false,
  mesures_orga          text,
  a_mesure_epi          boolean not null default false,
  mesures_epi           text,
  criticite_resid       int not null default 4,
  coefficient_reducteur numeric(4,2) not null default 1.00,
  action_preventive     text,
  pilote                text,
  echeance              date,
  archived_at           timestamptz,
  archived_by           text,
  created_at            timestamptz default now()
);

alter table risques enable row level security;

create policy "risques_select" on risques for select
  using (company_id = get_user_company_id());

create policy "risques_insert" on risques for insert
  with check (company_id = get_user_company_id());

create policy "risques_update" on risques for update
  using (company_id = get_user_company_id());

create policy "risques_delete" on risques for delete
  using (company_id = get_user_company_id());

create index on risques (company_id);

-- ─── 2. TABLE actions (PDCA) ─────────────────────────────────────────────────
create table if not exists actions (
  id                            uuid primary key default gen_random_uuid(),
  company_id                    uuid not null references companies(id) on delete cascade,
  origine                       text not null default 'Autre',
  reference_source              text,
  domaine                       text not null default 'Sécurité',
  type_action                   text default 'Corrective',
  action                        text not null,
  cause_racine                  text,
  pilote                        text,
  echeance                      date,
  date_cible_revisee            date,
  priorite                      text not null default '🟡 Normale',
  statut                        text not null default 'À lancer',
  avancement_pct                int not null default 0 check (avancement_pct between 0 and 100),
  cout_estime                   numeric(10,2),
  cout_reel                     numeric(10,2),
  date_verification_efficacite  date,
  resultat_efficacite           text default 'Non évalué',
  commentaire                   text,
  archived_at                   timestamptz,
  archived_by                   text,
  created_at                    timestamptz default now()
);

alter table actions enable row level security;

create policy "actions_select" on actions for select
  using (company_id = get_user_company_id());

create policy "actions_insert" on actions for insert
  with check (company_id = get_user_company_id());

create policy "actions_update" on actions for update
  using (company_id = get_user_company_id());

create policy "actions_delete" on actions for delete
  using (company_id = get_user_company_id());

create index on actions (company_id);

-- ─── 3. TABLE accidents ──────────────────────────────────────────────────────
create table if not exists accidents (
  id                  uuid primary key default gen_random_uuid(),
  company_id          uuid not null references companies(id) on delete cascade,
  date_evenement      date not null,
  type_evenement      text not null default 'Presqu''accident',
  lieu                text not null default 'Atelier',
  description         text not null default '',
  cause_immediate     text,
  victime             text,
  temoin              text,
  jours_perdus        int not null default 0,
  statut_enquete      text not null default 'À lancer',
  mesures_immediates  text,
  actions_correctives text,
  archived_at         timestamptz,
  archived_by         text,
  created_at          timestamptz default now()
);

alter table accidents enable row level security;

create policy "accidents_select" on accidents for select
  using (company_id = get_user_company_id());

create policy "accidents_insert" on accidents for insert
  with check (company_id = get_user_company_id());

create policy "accidents_update" on accidents for update
  using (company_id = get_user_company_id());

create policy "accidents_delete" on accidents for delete
  using (company_id = get_user_company_id());

create index on accidents (company_id);

-- ─── 4. TABLE habilitations ──────────────────────────────────────────────────
create table if not exists habilitations (
  id           uuid primary key default gen_random_uuid(),
  company_id   uuid not null references companies(id) on delete cascade,
  employe      text not null,
  domaine      text not null,
  obtention    date,
  validite_ans int not null default 2,
  created_at   timestamptz default now()
);

alter table habilitations enable row level security;

create policy "habilitations_select" on habilitations for select
  using (company_id = get_user_company_id());

create policy "habilitations_insert" on habilitations for insert
  with check (company_id = get_user_company_id());

create policy "habilitations_update" on habilitations for update
  using (company_id = get_user_company_id());

create policy "habilitations_delete" on habilitations for delete
  using (company_id = get_user_company_id());

create index on habilitations (company_id);

-- ─── 5. TABLE kpi_objectifs (config KPIs par company) ───────────────────────
create table if not exists kpi_objectifs (
  id              uuid primary key default gen_random_uuid(),
  company_id      uuid not null unique references companies(id) on delete cascade,
  effectif        int not null default 50,
  h_an            int not null default 1607,
  tf              numeric(5,2) not null default 10,
  tg              numeric(5,2) not null default 1,
  taux_cloture    int not null default 70,
  taux_habs       int not null default 90,
  taux_maitrise   int not null default 70,
  acc_arret       int not null default 0,
  actions_retard  int not null default 0,
  satisfaction    numeric(3,1) not null default 7.0,
  updated_at      timestamptz default now()
);

alter table kpi_objectifs enable row level security;

create policy "kpi_objectifs_select" on kpi_objectifs for select
  using (company_id = get_user_company_id());

create policy "kpi_objectifs_insert" on kpi_objectifs for insert
  with check (company_id = get_user_company_id());

create policy "kpi_objectifs_update" on kpi_objectifs for update
  using (company_id = get_user_company_id());

create index on kpi_objectifs (company_id);


-- ===== 20260603000002_phase3_modules.sql =====
-- ─── 1. TABLE objectifs_qhse ─────────────────────────────────────────────────
create table if not exists objectifs_qhse (
  id            uuid primary key default gen_random_uuid(),
  company_id    uuid not null references companies(id) on delete cascade,
  annee         integer not null default extract(year from now())::integer,
  categorie     text not null default 'securite',
  titre         text not null,
  description   text,
  valeur_cible  numeric not null default 0,
  valeur_reelle numeric,
  unite         text not null default '%',
  sens          text not null default 'max',
  actif         boolean not null default true,
  created_at    timestamptz default now()
);
alter table objectifs_qhse enable row level security;
create policy "objectifs_qhse_select" on objectifs_qhse for select using (company_id = get_user_company_id());
create policy "objectifs_qhse_insert" on objectifs_qhse for insert with check (company_id = get_user_company_id());
create policy "objectifs_qhse_update" on objectifs_qhse for update using (company_id = get_user_company_id());
create policy "objectifs_qhse_delete" on objectifs_qhse for delete using (company_id = get_user_company_id());
create index on objectifs_qhse (company_id);

-- ─── 2. TABLE reunions_qhse ──────────────────────────────────────────────────
create table if not exists reunions_qhse (
  id            uuid primary key default gen_random_uuid(),
  company_id    uuid not null references companies(id) on delete cascade,
  date          date not null,
  type          text not null default 'Réunion Sécurité',
  lieu          text,
  animateur     text,
  participants  text,
  ordre_du_jour text,
  decisions     text,
  statut        text not null default 'Planifiée',
  actions_json  text not null default '[]',
  created_at    timestamptz default now()
);
alter table reunions_qhse enable row level security;
create policy "reunions_qhse_select" on reunions_qhse for select using (company_id = get_user_company_id());
create policy "reunions_qhse_insert" on reunions_qhse for insert with check (company_id = get_user_company_id());
create policy "reunions_qhse_update" on reunions_qhse for update using (company_id = get_user_company_id());
create policy "reunions_qhse_delete" on reunions_qhse for delete using (company_id = get_user_company_id());
create index on reunions_qhse (company_id);

-- ─── 3. TABLE qualite_audits ─────────────────────────────────────────────────
create table if not exists qualite_audits (
  id          uuid primary key default gen_random_uuid(),
  company_id  uuid not null references companies(id) on delete cascade,
  titre       text not null default 'Audit',
  type_audit  text not null default 'Audit interne',
  processus   text not null default 'Direction',
  auditeur    text,
  date        date,
  statut      text not null default 'Planifié',
  score       integer not null default 0,
  created_at  timestamptz default now()
);
alter table qualite_audits enable row level security;
create policy "qualite_audits_select" on qualite_audits for select using (company_id = get_user_company_id());
create policy "qualite_audits_insert" on qualite_audits for insert with check (company_id = get_user_company_id());
create policy "qualite_audits_update" on qualite_audits for update using (company_id = get_user_company_id());
create policy "qualite_audits_delete" on qualite_audits for delete using (company_id = get_user_company_id());
create index on qualite_audits (company_id);

-- ─── 4. TABLE qualite_nc ─────────────────────────────────────────────────────
create table if not exists qualite_nc (
  id                uuid primary key default gen_random_uuid(),
  company_id        uuid not null references companies(id) on delete cascade,
  date_nc           date,
  processus         text not null default 'Direction',
  origine           text not null default 'Interne',
  type_nc           text not null default 'Mineure',
  description       text not null default '',
  action_corrective text not null default '',
  statut_nc         text not null default 'Ouverte',
  archived_at       timestamptz,
  created_at        timestamptz default now()
);
alter table qualite_nc enable row level security;
create policy "qualite_nc_select" on qualite_nc for select using (company_id = get_user_company_id());
create policy "qualite_nc_insert" on qualite_nc for insert with check (company_id = get_user_company_id());
create policy "qualite_nc_update" on qualite_nc for update using (company_id = get_user_company_id());
create policy "qualite_nc_delete" on qualite_nc for delete using (company_id = get_user_company_id());
create index on qualite_nc (company_id);

-- ─── 5. TABLE qualite_satisfaction ──────────────────────────────────────────
create table if not exists qualite_satisfaction (
  id            uuid primary key default gen_random_uuid(),
  company_id    uuid not null references companies(id) on delete cascade,
  date_enquete  date,
  client        text not null default '',
  projet        text not null default '',
  note_globale  numeric not null default 8,
  commentaire   text,
  created_at    timestamptz default now()
);
alter table qualite_satisfaction enable row level security;
create policy "qualite_satisfaction_select" on qualite_satisfaction for select using (company_id = get_user_company_id());
create policy "qualite_satisfaction_insert" on qualite_satisfaction for insert with check (company_id = get_user_company_id());
create policy "qualite_satisfaction_update" on qualite_satisfaction for update using (company_id = get_user_company_id());
create policy "qualite_satisfaction_delete" on qualite_satisfaction for delete using (company_id = get_user_company_id());
create index on qualite_satisfaction (company_id);

-- ─── 6. TABLE qualite_qvt ────────────────────────────────────────────────────
create table if not exists qualite_qvt (
  id              uuid primary key default gen_random_uuid(),
  company_id      uuid not null references companies(id) on delete cascade,
  date_campagne   date,
  nom_campagne    text not null default 'Sondage QVT',
  effectif_total  integer not null default 10,
  reponses        integer not null default 0,
  note_moyenne    numeric not null default 5,
  created_at      timestamptz default now()
);
alter table qualite_qvt enable row level security;
create policy "qualite_qvt_select" on qualite_qvt for select using (company_id = get_user_company_id());
create policy "qualite_qvt_insert" on qualite_qvt for insert with check (company_id = get_user_company_id());
create policy "qualite_qvt_update" on qualite_qvt for update using (company_id = get_user_company_id());
create policy "qualite_qvt_delete" on qualite_qvt for delete using (company_id = get_user_company_id());
create index on qualite_qvt (company_id);

-- ─── 7. TABLE rh_employes ────────────────────────────────────────────────────
create table if not exists rh_employes (
  id           uuid primary key default gen_random_uuid(),
  company_id   uuid not null references companies(id) on delete cascade,
  nom          text not null,
  prenom       text not null default '',
  poste        text not null default 'Opérateur',
  service      text not null default 'Production',
  contrat      text not null default 'CDI',
  date_entree  date,
  actif        boolean not null default true,
  created_at   timestamptz default now()
);
alter table rh_employes enable row level security;
create policy "rh_employes_select" on rh_employes for select using (company_id = get_user_company_id());
create policy "rh_employes_insert" on rh_employes for insert with check (company_id = get_user_company_id());
create policy "rh_employes_update" on rh_employes for update using (company_id = get_user_company_id());
create policy "rh_employes_delete" on rh_employes for delete using (company_id = get_user_company_id());
create index on rh_employes (company_id);

-- ─── 8. TABLE rh_formations ──────────────────────────────────────────────────
create table if not exists rh_formations (
  id              uuid primary key default gen_random_uuid(),
  company_id      uuid not null references companies(id) on delete cascade,
  titre           text not null,
  type_formation  text not null default 'Sécurité',
  organisme       text not null default 'Organisme interne',
  date_debut      date,
  date_fin        date,
  participants    text not null default '',
  statut          text not null default 'Planifiée',
  duree_heures    numeric,
  created_at      timestamptz default now()
);
alter table rh_formations enable row level security;
create policy "rh_formations_select" on rh_formations for select using (company_id = get_user_company_id());
create policy "rh_formations_insert" on rh_formations for insert with check (company_id = get_user_company_id());
create policy "rh_formations_update" on rh_formations for update using (company_id = get_user_company_id());
create policy "rh_formations_delete" on rh_formations for delete using (company_id = get_user_company_id());
create index on rh_formations (company_id);


-- ===== 20260604000001_parametres.sql =====
-- supabase/migrations/20260604000001_parametres.sql
-- Ajout du profil entreprise (siret existe déjà)
alter table companies
  add column if not exists secteur   text,
  add column if not exists adresse   text,
  add column if not exists telephone text,
  add column if not exists logo_url  text;

-- Politique RLS : l'admin peut modifier sa company (drop si déjà créée par 20260602000011)
drop policy if exists "Admin peut modifier sa company" on companies;
create policy "Admin peut modifier sa company"
  on companies for update
  using (admin_user_id = auth.uid())
  with check (admin_user_id = auth.uid());


-- ===== 20260604000002_journal_audit.sql =====
-- supabase/migrations/20260604000002_journal_audit.sql

-- Table journal d'audit
create table if not exists audit_log (
  id          uuid primary key default gen_random_uuid(),
  company_id  uuid not null references companies(id) on delete cascade,
  table_name  text not null,
  action      text not null check (action in ('INSERT', 'UPDATE', 'DELETE')),
  record_id   uuid,
  user_id     uuid references auth.users,
  user_email  text,
  old_data    jsonb,
  new_data    jsonb,
  created_at  timestamptz default now()
);

create index on audit_log (company_id, created_at desc);
create index on audit_log (company_id, table_name);

alter table audit_log enable row level security;

create policy "audit_log_select"
  on audit_log for select
  using (company_id = get_user_company_id());

-- Fonction générique de trigger d'audit
create or replace function fn_audit_log()
returns trigger
language plpgsql
security definer
as $$
declare
  v_company_id uuid;
  v_record_id  uuid;
  v_old        jsonb;
  v_new        jsonb;
  v_user_email text;
begin
  if TG_OP = 'DELETE' then
    v_company_id := OLD.company_id;
    v_record_id  := OLD.id;
    v_old        := to_jsonb(OLD);
    v_new        := null;
  elsif TG_OP = 'INSERT' then
    v_company_id := NEW.company_id;
    v_record_id  := NEW.id;
    v_old        := null;
    v_new        := to_jsonb(NEW);
  else -- UPDATE
    v_company_id := NEW.company_id;
    v_record_id  := NEW.id;
    v_old        := to_jsonb(OLD);
    v_new        := to_jsonb(NEW);
  end if;

  select email into v_user_email
  from auth.users
  where id = auth.uid();

  insert into audit_log (company_id, table_name, action, record_id, user_id, user_email, old_data, new_data)
  values (v_company_id, TG_TABLE_NAME, TG_OP, v_record_id, auth.uid(), v_user_email, v_old, v_new);

  return null;
end;
$$;

-- Triggers sur toutes les tables métier
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'risques','actions','accidents','habilitations','kpi_objectifs',
    'objectifs_qhse','reunions_qhse','qualite_audits','qualite_nc',
    'rh_employes','rh_formations'
  ] loop
    execute format(
      'create trigger audit_%I
       after insert or update or delete on %I
       for each row execute function fn_audit_log();',
      tbl, tbl
    );
  end loop;
end;
$$;


-- ===== 20260604000003_environnement.sql =====
-- supabase/migrations/20260604000003_environnement.sql

create table if not exists flux_environnement (
  id          uuid primary key default gen_random_uuid(),
  company_id  uuid not null references companies(id) on delete cascade,
  annee       int not null,
  mois        int not null check (mois between 1 and 12),
  type_flux   text not null check (type_flux in ('energie_kwh','eau_m3','dechets_kg','co2_kg','autre')),
  valeur      numeric(12,2) not null default 0,
  commentaire text,
  created_at  timestamptz default now(),
  unique (company_id, annee, mois, type_flux)
);

create index on flux_environnement (company_id, annee, mois);

alter table flux_environnement enable row level security;

create policy "env_select" on flux_environnement for select using (company_id = get_user_company_id());
create policy "env_insert" on flux_environnement for insert with check (company_id = get_user_company_id());
create policy "env_update" on flux_environnement for update using (company_id = get_user_company_id());
create policy "env_delete" on flux_environnement for delete using (company_id = get_user_company_id());

create table if not exists objectifs_environnement (
  id            uuid primary key default gen_random_uuid(),
  company_id    uuid not null references companies(id) on delete cascade,
  annee         int not null,
  type_flux     text not null,
  cible_annuelle numeric(12,2),
  unique (company_id, annee, type_flux)
);

alter table objectifs_environnement enable row level security;

create policy "obj_env_select" on objectifs_environnement for select using (company_id = get_user_company_id());
create policy "obj_env_insert" on objectifs_environnement for insert with check (company_id = get_user_company_id());
create policy "obj_env_update" on objectifs_environnement for update using (company_id = get_user_company_id());
create policy "obj_env_delete" on objectifs_environnement for delete using (company_id = get_user_company_id());


-- ===== 20260604000004_fournisseurs.sql =====
-- supabase/migrations/20260604000004_fournisseurs.sql

create table if not exists fournisseurs (
  id             uuid primary key default gen_random_uuid(),
  company_id     uuid not null references companies(id) on delete cascade,
  nom            text not null,
  activite       text,
  contact_nom    text,
  contact_email  text,
  contact_tel    text,
  statut         text not null default 'actif' check (statut in ('actif','suspendu','archivé')),
  note_globale   numeric(3,1),
  derniere_eval  date,
  created_at     timestamptz default now()
);

create index on fournisseurs (company_id);

alter table fournisseurs enable row level security;

create policy "fourn_select" on fournisseurs for select using (company_id = get_user_company_id());
create policy "fourn_insert" on fournisseurs for insert with check (company_id = get_user_company_id());
create policy "fourn_update" on fournisseurs for update using (company_id = get_user_company_id());
create policy "fourn_delete" on fournisseurs for delete using (company_id = get_user_company_id());

create table if not exists evaluations_fournisseur (
  id               uuid primary key default gen_random_uuid(),
  company_id       uuid not null references companies(id) on delete cascade,
  fournisseur_id   uuid not null references fournisseurs(id) on delete cascade,
  date_evaluation  date not null default current_date,
  note_qualite     int not null default 3 check (note_qualite between 1 and 5),
  note_delais      int not null default 3 check (note_delais between 1 and 5),
  note_securite    int not null default 3 check (note_securite between 1 and 5),
  note_prix        int not null default 3 check (note_prix between 1 and 5),
  note_service     int not null default 3 check (note_service between 1 and 5),
  note_globale     numeric(3,1) generated always as (
    (note_qualite + note_delais + note_securite + note_prix + note_service)::numeric / 5
  ) stored,
  evaluateur       text,
  commentaire      text,
  created_at       timestamptz default now()
);

create index on evaluations_fournisseur (company_id, fournisseur_id);

alter table evaluations_fournisseur enable row level security;

create policy "eval_fourn_select" on evaluations_fournisseur for select using (company_id = get_user_company_id());
create policy "eval_fourn_insert" on evaluations_fournisseur for insert with check (company_id = get_user_company_id());
create policy "eval_fourn_update" on evaluations_fournisseur for update using (company_id = get_user_company_id());
create policy "eval_fourn_delete" on evaluations_fournisseur for delete using (company_id = get_user_company_id());


-- ===== 20260604000005_rgpd.sql =====
-- supabase/migrations/20260604000005_rgpd.sql

create table if not exists registre_traitements (
  id                    uuid primary key default gen_random_uuid(),
  company_id            uuid not null references companies(id) on delete cascade,
  nom_traitement        text not null,
  finalite              text not null,
  responsable_nom       text,
  sous_traitants        text,
  categories_personnes  text not null default 'Employés',
  categories_donnees    text not null,
  destinataires         text,
  transfert_hors_ue     boolean not null default false,
  pays_transfert        text,
  duree_conservation    text not null,
  base_legale           text not null default 'Intérêt légitime',
  mesures_securite      text,
  statut_conformite     text not null default 'en_cours' check (statut_conformite in ('conforme','en_cours','non_conforme')),
  notes                 text,
  created_at            timestamptz default now(),
  updated_at            timestamptz default now()
);

create index on registre_traitements (company_id);

alter table registre_traitements enable row level security;

create policy "rgpd_select" on registre_traitements for select using (company_id = get_user_company_id());
create policy "rgpd_insert" on registre_traitements for insert with check (company_id = get_user_company_id());
create policy "rgpd_update" on registre_traitements for update using (company_id = get_user_company_id());
create policy "rgpd_delete" on registre_traitements for delete using (company_id = get_user_company_id());


-- ===== 20260604000006_calendrier_qhse.sql =====
-- supabase/migrations/20260604000006_calendrier_qhse.sql

create table if not exists calendrier_qhse (
  id           uuid primary key default gen_random_uuid(),
  company_id   uuid not null references companies(id) on delete cascade,
  titre        text not null,
  type_evenement text not null default 'Autre'
    check (type_evenement in ('Audit','Formation','Réunion','Échéance','Visite','Exercice','Autre')),
  date_debut   date not null,
  date_fin     date,
  heure        text,
  lieu         text,
  responsable  text,
  description  text,
  statut       text not null default 'planifié'
    check (statut in ('planifié','réalisé','annulé','reporté')),
  created_at   timestamptz default now()
);

create index on calendrier_qhse (company_id, date_debut);

alter table calendrier_qhse enable row level security;

create policy "cal_select" on calendrier_qhse for select using (company_id = get_user_company_id());
create policy "cal_insert" on calendrier_qhse for insert with check (company_id = get_user_company_id());
create policy "cal_update" on calendrier_qhse for update using (company_id = get_user_company_id());
create policy "cal_delete" on calendrier_qhse for delete using (company_id = get_user_company_id());


-- ===== 20260604000007_veille_reglementaire.sql =====
-- supabase/migrations/20260604000007_veille_reglementaire.sql

create table if not exists textes_reglementaires (
  id                  uuid primary key default gen_random_uuid(),
  company_id          uuid not null references companies(id) on delete cascade,
  reference           text not null,
  titre               text not null,
  domaine             text not null default 'Sécurité'
    check (domaine in ('Sécurité','Environnement','Travail','Qualité','MASE','Autre')),
  type_texte          text not null default 'Loi'
    check (type_texte in ('Loi','Décret','Arrêté','Norme','Circulaire','Référentiel','Autre')),
  date_parution       date,
  date_echeance       date,
  statut_conformite   text not null default 'en_cours'
    check (statut_conformite in ('conforme','en_cours','non_conforme','sans_objet')),
  actions_requises    text,
  responsable         text,
  notes               text,
  lien_url            text,
  created_at          timestamptz default now(),
  updated_at          timestamptz default now()
);

create index on textes_reglementaires (company_id, domaine);
create index on textes_reglementaires (company_id, date_echeance) where date_echeance is not null;

alter table textes_reglementaires enable row level security;

create policy "veille_select" on textes_reglementaires for select using (company_id = get_user_company_id());
create policy "veille_insert" on textes_reglementaires for insert with check (company_id = get_user_company_id());
create policy "veille_update" on textes_reglementaires for update using (company_id = get_user_company_id());
create policy "veille_delete" on textes_reglementaires for delete using (company_id = get_user_company_id());


-- ===== 20260604000008_notifications.sql =====
-- supabase/migrations/20260604000008_notifications.sql

create table if not exists notification_preferences (
  id                    uuid primary key default gen_random_uuid(),
  company_id            uuid not null references companies(id) on delete cascade,
  notif_habilitations   boolean not null default true,
  hab_jours_avant       int[] not null default '{30,14,7}',
  notif_actions_retard  boolean not null default true,
  notif_reunions        boolean not null default false,
  reunions_jours_avant  int not null default 3,
  emails_destinataires  text not null default '',
  heure_envoi           text not null default '07:00',
  updated_at            timestamptz default now(),
  unique (company_id)
);

alter table notification_preferences enable row level security;

create policy "notif_pref_select" on notification_preferences for select using (company_id = get_user_company_id());
create policy "notif_pref_insert" on notification_preferences for insert with check (company_id = get_user_company_id());
create policy "notif_pref_update" on notification_preferences for update using (company_id = get_user_company_id());


-- ===== 20260604000009_search_indexes.sql =====
-- supabase/migrations/20260604000009_search_indexes.sql
-- Index pour accélérer les recherches ILIKE (expression index sur lower())

create index if not exists idx_risques_search on risques using gin(to_tsvector('french', coalesce(danger,'') || ' ' || coalesce(unite_travail,'')));
create index if not exists idx_actions_search on actions using gin(to_tsvector('french', coalesce(action,'') || ' ' || coalesce(pilote,'')));
create index if not exists idx_accidents_search on accidents using gin(to_tsvector('french', coalesce("description",'') || ' ' || coalesce(victime,'')));
create index if not exists idx_habilitations_search on habilitations (lower(employe), lower(domaine));


-- ===== 20260604000010_risques_chantier.sql =====
-- supabase/migrations/20260604000010_risques_chantier.sql

create table if not exists risques_chantier (
  id               uuid primary key default gen_random_uuid(),
  company_id       uuid not null references companies(id) on delete cascade,
  chantier         text not null,
  localisation     text,
  date_analyse     date not null default current_date,
  heure_debut      text,
  risques_identifies jsonb not null default '[]',
  niveau_risque    text not null default 'Moyen'
    check (niveau_risque in ('Faible','Moyen','Élevé','Inacceptable')),
  mesures_retenues text,
  operateur        text not null,
  statut           text not null default 'en_cours'
    check (statut in ('en_cours','validé','terminé')),
  visa_responsable text,
  notes            text,
  created_at       timestamptz default now()
);

create index on risques_chantier (company_id, date_analyse desc);

alter table risques_chantier enable row level security;

create policy "rc_select" on risques_chantier for select using (company_id = get_user_company_id());
create policy "rc_insert" on risques_chantier for insert with check (company_id = get_user_company_id());
create policy "rc_update" on risques_chantier for update using (company_id = get_user_company_id());
create policy "rc_delete" on risques_chantier for delete using (company_id = get_user_company_id());


-- ===== 20260605000000_process_maps.sql =====
-- supabase/migrations/20260605000000_process_maps.sql

-- Table principale : une cartographie par utilisateur (modifiable chaque année)
CREATE TABLE IF NOT EXISTS public.process_maps (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  company_name      text NOT NULL,
  sector            text NOT NULL DEFAULT '',
  headcount         integer NOT NULL DEFAULT 0,
  sse_manager_name  text NOT NULL DEFAULT '',
  sse_manager_role  text NOT NULL DEFAULT '',
  document_date     date NOT NULL DEFAULT CURRENT_DATE,
  phase_1_completed boolean NOT NULL DEFAULT false,
  phase_2_completed boolean NOT NULL DEFAULT false,
  cartography_data  jsonb NOT NULL DEFAULT '{"processes":[]}'::jsonb,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now()
);

-- Table des fiches de processus (une par processus de la cartographie)
CREATE TABLE IF NOT EXISTS public.process_sheets (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  map_id              uuid NOT NULL REFERENCES public.process_maps(id) ON DELETE CASCADE,
  process_type        text NOT NULL CHECK (process_type IN ('pilotage','realisation','support')),
  process_name        text NOT NULL,
  pilot_name          text NOT NULL DEFAULT '',
  pilot_role          text NOT NULL DEFAULT '',
  participants        text[] NOT NULL DEFAULT '{}',
  purpose             text NOT NULL DEFAULT '',
  inputs              jsonb NOT NULL DEFAULT '[]'::jsonb,
  activities          jsonb NOT NULL DEFAULT '[]'::jsonb,
  outputs             jsonb NOT NULL DEFAULT '[]'::jsonb,
  resources           jsonb NOT NULL DEFAULT '[]'::jsonb,
  smart_objective     jsonb NOT NULL DEFAULT '{}'::jsonb,
  kpi_lagging         text NOT NULL DEFAULT '',
  kpi_leading         text NOT NULL DEFAULT '',
  risks               jsonb NOT NULL DEFAULT '[]'::jsonb,
  documents           text[] NOT NULL DEFAULT '{}',
  revision_frequency  text NOT NULL DEFAULT 'Annuelle',
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now()
);

-- RLS process_maps
ALTER TABLE public.process_maps ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "process_maps: lecture utilisateur" ON public.process_maps;
CREATE POLICY "process_maps: lecture utilisateur"
  ON public.process_maps FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "process_maps: insertion utilisateur" ON public.process_maps;
CREATE POLICY "process_maps: insertion utilisateur"
  ON public.process_maps FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "process_maps: mise à jour utilisateur" ON public.process_maps;
CREATE POLICY "process_maps: mise à jour utilisateur"
  ON public.process_maps FOR UPDATE
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "process_maps: suppression utilisateur" ON public.process_maps;
CREATE POLICY "process_maps: suppression utilisateur"
  ON public.process_maps FOR DELETE
  USING (auth.uid() = user_id);

-- RLS process_sheets (via JOIN sur process_maps)
ALTER TABLE public.process_sheets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "process_sheets: lecture utilisateur" ON public.process_sheets;
CREATE POLICY "process_sheets: lecture utilisateur"
  ON public.process_sheets FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.process_maps
      WHERE process_maps.id = process_sheets.map_id
        AND process_maps.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "process_sheets: insertion utilisateur" ON public.process_sheets;
CREATE POLICY "process_sheets: insertion utilisateur"
  ON public.process_sheets FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.process_maps
      WHERE process_maps.id = process_sheets.map_id
        AND process_maps.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "process_sheets: mise à jour utilisateur" ON public.process_sheets;
CREATE POLICY "process_sheets: mise à jour utilisateur"
  ON public.process_sheets FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.process_maps
      WHERE process_maps.id = process_sheets.map_id
        AND process_maps.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "process_sheets: suppression utilisateur" ON public.process_sheets;
CREATE POLICY "process_sheets: suppression utilisateur"
  ON public.process_sheets FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.process_maps
      WHERE process_maps.id = process_sheets.map_id
        AND process_maps.user_id = auth.uid()
    )
  );

-- Trigger updated_at automatique
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$;

DROP TRIGGER IF EXISTS process_maps_updated_at ON public.process_maps;
CREATE TRIGGER process_maps_updated_at
  BEFORE UPDATE ON public.process_maps
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS process_sheets_updated_at ON public.process_sheets;
CREATE TRIGGER process_sheets_updated_at
  BEFORE UPDATE ON public.process_sheets
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


-- ===== 20260605_procedure_docs.sql =====
-- supabase/migrations/20260605_procedure_docs.sql
-- Table procedure_docs pour le générateur de procédures MASE

create table if not exists procedure_docs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  title text not null,
  reference text not null default '',
  version text not null default 'V1.0',
  document_date date,
  direction text not null default '',
  responsible text not null default '',
  status text not null default 'brouillon',
  process_parent text not null default '',
  map_id uuid references process_maps(id),
  objective text not null default '',
  domain text not null default '',
  docs_in text not null default '',
  docs_out text not null default '',
  kpi text not null default '',
  steps jsonb not null default '[]',
  risks jsonb not null default '[]',
  approvers jsonb not null default '[]',
  revisions jsonb not null default '[]',
  revision_frequency text,
  phase_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table procedure_docs enable row level security;

drop policy if exists "Users manage own procedure_docs" on procedure_docs;
create policy "Users manage own procedure_docs"
  on procedure_docs for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());


-- ===== 20260606000001_process_sheets_process_id.sql =====
-- Ajout de process_id sur process_sheets pour relier une fiche à son processus source
-- Permet d'éviter les doublons lors des sauvegardes répétées (Phase 2)
ALTER TABLE public.process_sheets
  ADD COLUMN IF NOT EXISTS process_id text DEFAULT NULL;

-- Index partiel unique : une seule fiche par processus par map
CREATE UNIQUE INDEX IF NOT EXISTS process_sheets_map_process_id_uniq
  ON public.process_sheets (map_id, process_id)
  WHERE process_id IS NOT NULL;


-- ===== 20260606_company_self_signup.sql =====
-- Permet à un utilisateur de créer sa propre company (normalement fait via webhook Stripe)
create policy "Créer sa propre company"
  on companies for insert
  with check (admin_user_id = auth.uid());

-- Permet à l'admin de s'ajouter comme premier membre de sa propre company
create policy "Premier membre admin"
  on company_members for insert
  with check (
    user_id = auth.uid()
    and role = 'admin'
    and accepted_at is not null
    and exists (
      select 1 from companies c
      where c.id = company_id
        and c.admin_user_id = auth.uid()
    )
  );


-- ===== 20260606_modes_operatoires.sql =====
CREATE TABLE IF NOT EXISTS modes_operatoires (
  id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id              uuid REFERENCES auth.users NOT NULL,
  title                text NOT NULL,
  reference            text,
  version              text DEFAULT 'V1.0',
  document_date        date,
  operation_type       text NOT NULL,
  habilitations        text[] DEFAULT '{}',
  consignes_sse        jsonb DEFAULT '{}',
  epis                 jsonb DEFAULT '[]',
  phases               jsonb DEFAULT '{"preparation":[],"execution":[],"finTache":[]}',
  urgences             jsonb DEFAULT '[]',
  point_rassemblement  text,
  approvers            jsonb DEFAULT '[]',
  revisions            jsonb DEFAULT '[]',
  revision_frequency   text,
  status               text DEFAULT 'brouillon',
  created_at           timestamptz DEFAULT now(),
  updated_at           timestamptz DEFAULT now()
);

ALTER TABLE modes_operatoires ENABLE ROW LEVEL SECURITY;

CREATE POLICY "users own their modes operatoires"
  ON modes_operatoires FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);


-- ===== 20261229000000_complements_recreation.sql =====
-- Éléments créés à la main sur l'ancienne base et absents des migrations.
-- Nécessaires pour recréer l'application sur un nouveau projet Supabase.

-- 1. Entreprise créée automatiquement tant que PAYMENT_SUSPENDED = true.
--    À supprimer à la réactivation des paiements :
--    drop function if exists public.setup_dev_company();
create or replace function public.setup_dev_company()
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id    uuid := auth.uid();
  v_company_id uuid;
begin
  if v_user_id is null then
    raise exception 'Connexion requise';
  end if;

  -- Évite les doublons si deux pages appellent la fonction en même temps
  perform pg_advisory_xact_lock(hashtextextended(v_user_id::text, 0));

  select company_id into v_company_id
  from public.company_members
  where user_id = v_user_id and accepted_at is not null
  limit 1;

  if v_company_id is not null then
    return v_company_id;
  end if;

  insert into public.companies (name, admin_user_id, subscription_status, tool_slug)
  values ('Mon entreprise', v_user_id, 'active', 'smi-dashboard')
  returning id into v_company_id;

  insert into public.company_members (company_id, user_id, email, role, accepted_at)
  select v_company_id, v_user_id, coalesce(u.email, ''), 'admin', now()
  from auth.users u
  where u.id = v_user_id;

  return v_company_id;
end;
$$;

revoke all on function public.setup_dev_company() from public, anon;
grant execute on function public.setup_dev_company() to authenticated;

-- 2. Inscriptions « me prévenir » (NotifyModal) : ajout seul, lecture interdite.
create table if not exists public.tool_notifications (
  id         uuid primary key default gen_random_uuid(),
  email      text not null check (char_length(email) between 3 and 320),
  tool_slug  text not null check (char_length(tool_slug) <= 100),
  created_at timestamptz not null default now()
);

alter table public.tool_notifications enable row level security;

drop policy if exists "Inscription ouverte" on public.tool_notifications;
create policy "Inscription ouverte"
  on public.tool_notifications for insert
  to anon, authenticated
  with check (true);

-- 3. Logos d'entreprise : lecture publique, écriture par l'admin de l'entreprise.
--    Chemin utilisé par l'application : <company_id>/logo.<ext>
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('logos', 'logos', true, 2097152, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists "Logos : gestion par l'admin" on storage.objects;
create policy "Logos : gestion par l'admin"
  on storage.objects for all
  to authenticated
  using (
    bucket_id = 'logos'
    and split_part(name, '/', 1) in (
      select c.id::text from public.companies c where c.admin_user_id = auth.uid()
    )
  )
  with check (
    bucket_id = 'logos'
    and split_part(name, '/', 1) in (
      select c.id::text from public.companies c where c.admin_user_id = auth.uid()
    )
  );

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

-- 4. Droits d'accès explicites : certains nouveaux projets Supabase ne les
--    accordent plus par défaut. Les règles RLS continuent de filtrer les lignes.
grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;
grant insert on public.tool_notifications to anon;

commit;
