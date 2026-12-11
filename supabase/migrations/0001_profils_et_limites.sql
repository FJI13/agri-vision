-- AGRI VISION · migration 1 : profils, rôles, limites anti-robots
-- Appliquée avec : node outils/appliquer-sql.mjs site/supabase/migrations/0001_profils_et_limites.sql

-- Profil lié au compte Supabase Auth (un par utilisateur)
create table if not exists public.profils (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  nom         text not null check (char_length(nom) between 2 and 80),
  telephone   text check (telephone is null or telephone ~ '^\+225[0-9]{10}$'),
  region      text check (region is null or char_length(region) <= 60),
  role        text not null default 'agriculteur' check (role in ('agriculteur', 'admin')),
  cree_le     timestamptz not null default now()
);

alter table public.profils enable row level security;

-- Rôle de l'utilisateur connecté (security definer : évite la récursion des politiques)
create or replace function public.mon_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select role from public.profils where user_id = (select auth.uid());
$$;

create or replace function public.est_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select role = 'admin' from public.profils where user_id = (select auth.uid())), false);
$$;

revoke all on function public.mon_role() from public, anon;
revoke all on function public.est_admin() from public, anon;
grant execute on function public.mon_role() to authenticated;
grant execute on function public.est_admin() to authenticated;

drop policy if exists "profil : lire le sien ou admin" on public.profils;
create policy "profil : lire le sien ou admin" on public.profils
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.est_admin()));

-- Mise à jour de son propre profil : nom, téléphone, région seulement (le rôle est protégé par le déclencheur)
drop policy if exists "profil : modifier le sien" on public.profils;
create policy "profil : modifier le sien" on public.profils
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Personne ne peut changer son rôle soi-même (seule la clé secrète, côté serveur, le peut)
create or replace function public.proteger_role()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.role is distinct from old.role and (select auth.role()) <> 'service_role' then
    raise exception 'Modification du rôle interdite';
  end if;
  return new;
end;
$$;

drop trigger if exists proteger_role on public.profils;
create trigger proteger_role before update on public.profils
  for each row execute function public.proteger_role();

-- Aucune insertion ni suppression par le navigateur : l'inscription passe par le serveur (clé secrète)
revoke insert, delete on public.profils from anon, authenticated;
revoke all on public.profils from anon;

-- Limites anti-robots (même principe qu'AUTOZEN) : compte les tentatives par clé sur une fenêtre glissante
create table if not exists public.tentatives (
  cle    text not null,
  le     timestamptz not null default now()
);
create index if not exists tentatives_cle_le on public.tentatives (cle, le);
alter table public.tentatives enable row level security; -- aucune politique : invisible pour anon / authenticated

create or replace function public.tentative_permise(p_cle text, p_max int, p_fenetre int)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  n int;
begin
  delete from public.tentatives where le < now() - interval '2 days';
  select count(*) into n from public.tentatives
    where cle = p_cle and le > now() - make_interval(secs => p_fenetre);
  if n >= p_max then
    return false;
  end if;
  insert into public.tentatives (cle) values (p_cle);
  return true;
end;
$$;

revoke all on function public.tentative_permise(text, int, int) from public, anon, authenticated;
grant execute on function public.tentative_permise(text, int, int) to service_role;
