-- AGRI VISION · migration 6 : notifications dans l'application (§8.8 du cahier)
-- Écrites uniquement par le serveur ; l'utilisateur lit, marque comme lu, supprime les siennes.

create table if not exists public.notifications (
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid not null references public.profils (user_id) on delete cascade,
  type      text not null check (type in ('a_verifier', 'avis_conseiller', 'rappel_suivi', 'compte')),
  titre     text not null check (char_length(titre) <= 120),
  contenu   text check (contenu is null or char_length(contenu) <= 400),
  lien      text check (lien is null or lien ~ '^/[A-Za-z0-9/_?=&-]*$'),
  parcelle_id uuid references public.parcelles (id) on delete cascade, -- pour éviter les rappels en double
  lu        boolean not null default false,
  cree_le   timestamptz not null default now()
);
create index if not exists notifications_user_date on public.notifications (user_id, cree_le desc);
create index if not exists notifications_parcelle on public.notifications (parcelle_id);
alter table public.notifications enable row level security;

drop policy if exists "notifications : lire les siennes" on public.notifications;
create policy "notifications : lire les siennes" on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));
drop policy if exists "notifications : marquer lues" on public.notifications;
create policy "notifications : marquer lues" on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "notifications : supprimer les siennes" on public.notifications;
create policy "notifications : supprimer les siennes" on public.notifications for delete to authenticated
  using (user_id = (select auth.uid()));

revoke insert, update on public.notifications from authenticated, anon;
grant update (lu) on public.notifications to authenticated;
revoke all on public.notifications from anon;

-- Rappels de suivi : parcelles dont la DERNIÈRE analyse est « à surveiller » ou « à vérifier » depuis plus de
-- p_jours, sans rappel envoyé pour cette parcelle depuis p_jours. Appelée par la tâche quotidienne (clé secrète).
create or replace function public.rappels_a_envoyer(p_jours int default 7)
returns table (user_id uuid, parcelle_id uuid, parcelle text, statut text, jours int)
language sql
stable
security definer
set search_path = ''
as $$
  with derniere as (
    select distinct on (a.parcelle_id) a.parcelle_id, a.user_id, a.statut, a.cree_le
    from public.analyses a
    where a.etat = 'terminee' and not a.hors_perimetre
    order by a.parcelle_id, a.cree_le desc
  )
  select d.user_id, d.parcelle_id, p.nom, d.statut, extract(day from now() - d.cree_le)::int
  from derniere d
  join public.parcelles p on p.id = d.parcelle_id
  where d.statut in ('a_surveiller', 'a_verifier')
    and d.cree_le < now() - make_interval(days => p_jours)
    and not exists (
      select 1 from public.notifications n
      where n.parcelle_id = d.parcelle_id and n.type = 'rappel_suivi' and n.cree_le > now() - make_interval(days => p_jours)
    )
  limit 500;
$$;
revoke all on function public.rappels_a_envoyer(int) from public, anon, authenticated;
grant execute on function public.rappels_a_envoyer(int) to service_role;
