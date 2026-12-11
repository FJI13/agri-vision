-- AGRI VISION · migration 3 : corrections demandées par l'analyseur Supabase (sécurité + performance)

/* 1. Fonctions de rôle dans un schéma privé (non exposé par l'API REST) ------------------------- */
create schema if not exists prive;
revoke all on schema prive from public, anon;
grant usage on schema prive to authenticated, service_role;

create or replace function prive.est_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select role = 'admin' from public.profils where user_id = (select auth.uid())), false);
$$;
revoke all on function prive.est_admin() from public, anon;
grant execute on function prive.est_admin() to authenticated, service_role;

-- Politiques réécrites : lecture et écriture séparées (une seule politique par action)
drop policy if exists "profil : lire le sien ou admin" on public.profils;
create policy "profil : lire le sien ou admin" on public.profils for select to authenticated
  using (user_id = (select auth.uid()) or (select prive.est_admin()));

drop policy if exists "cultures : lecture" on public.cultures;
drop policy if exists "cultures : admin" on public.cultures;
create policy "cultures : lecture" on public.cultures for select to authenticated using (true);
create policy "cultures : ajout admin" on public.cultures for insert to authenticated with check ((select prive.est_admin()));
create policy "cultures : modif admin" on public.cultures for update to authenticated
  using ((select prive.est_admin())) with check ((select prive.est_admin()));
create policy "cultures : suppression admin" on public.cultures for delete to authenticated using ((select prive.est_admin()));

drop policy if exists "exploitations : lire" on public.exploitations;
drop policy if exists "exploitations : écrire les siennes" on public.exploitations;
create policy "exploitations : lire" on public.exploitations for select to authenticated
  using (user_id = (select auth.uid()) or (select prive.est_admin()));
create policy "exploitations : ajouter" on public.exploitations for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "exploitations : modifier" on public.exploitations for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "exploitations : supprimer" on public.exploitations for delete to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "parcelles : lire" on public.parcelles;
drop policy if exists "parcelles : écrire les siennes" on public.parcelles;
create policy "parcelles : lire" on public.parcelles for select to authenticated
  using (user_id = (select auth.uid()) or (select prive.est_admin()));
create policy "parcelles : ajouter" on public.parcelles for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.exploitations e where e.id = exploitation_id and e.user_id = (select auth.uid()))
  );
create policy "parcelles : modifier" on public.parcelles for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.exploitations e where e.id = exploitation_id and e.user_id = (select auth.uid()))
  );
create policy "parcelles : supprimer" on public.parcelles for delete to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "analyses : lire" on public.analyses;
create policy "analyses : lire" on public.analyses for select to authenticated
  using (user_id = (select auth.uid()) or (select prive.est_admin()));

-- Anciennes fonctions publiques supprimées (plus utilisées)
drop function if exists public.est_admin();
drop function if exists public.mon_role();

/* 2. Fonction interne créée par Supabase, ouverte par défaut : on la ferme ----------------------- */
do $$
begin
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
             where n.nspname = 'public' and p.proname = 'rls_auto_enable') then
    execute 'revoke execute on function public.rls_auto_enable() from public, anon, authenticated';
  end if;
end $$;

/* 3. Performance --------------------------------------------------------------------------------- */
create index if not exists parcelles_culture on public.parcelles (culture_id);
alter table public.tentatives add column if not exists id bigint generated always as identity;
do $$
begin
  if not exists (select 1 from pg_constraint where conrelid = 'public.tentatives'::regclass and contype = 'p') then
    alter table public.tentatives add primary key (id);
  end if;
end $$;
-- « tentatives » : RLS active SANS politique, c'est voulu (table réservée au serveur)
comment on table public.tentatives is 'Compteur anti-robots. RLS sans politique volontaire : accessible uniquement par la clé secrète (fonction tentative_permise).';
