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

-- 4. Droits d'accès explicites : certains nouveaux projets Supabase ne les
--    accordent plus par défaut. Les règles RLS continuent de filtrer les lignes.
grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;
grant insert on public.tool_notifications to anon;
