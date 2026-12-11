-- AGRI VISION · migration 5 : partage d'une analyse avec un conseiller (§8.9 du cahier)
-- Lien secret (jeton aléatoire), valable 7 jours, révocable par l'agriculteur. Le conseiller n'a pas de compte :
-- la page publique et l'avis passent par le serveur (clé secrète) après vérification du jeton.

create table if not exists public.partages (
  id            uuid primary key default gen_random_uuid(),
  jeton         text not null unique check (char_length(jeton) >= 32),
  analyse_id    uuid not null references public.analyses (id) on delete cascade,
  user_id       uuid not null references public.profils (user_id) on delete cascade,
  destinataire  text check (destinataire is null or char_length(destinataire) <= 80),
  expire_le     timestamptz not null default now() + interval '7 days',
  revoque       boolean not null default false,
  avis_verdict  text check (avis_verdict is null or avis_verdict in ('confirme', 'a_corriger', 'inconclusif')),
  avis_nom      text check (avis_nom is null or char_length(avis_nom) <= 80),
  avis_texte    text check (avis_texte is null or char_length(avis_texte) <= 1500),
  avis_le       timestamptz,
  cree_le       timestamptz not null default now()
);
create index if not exists partages_analyse on public.partages (analyse_id);
create index if not exists partages_user on public.partages (user_id);
alter table public.partages enable row level security;

-- L'agriculteur voit ses partages (l'admin aussi, en lecture)
drop policy if exists "partages : lire" on public.partages;
create policy "partages : lire" on public.partages for select to authenticated
  using (user_id = (select auth.uid()) or (select prive.est_admin()));
-- Création, révocation et suppression : seulement par le serveur (clé secrète), après vérification.
revoke insert, update, delete on public.partages from authenticated, anon;
revoke all on public.partages from anon;
