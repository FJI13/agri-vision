-- AGRI VISION · migration 7 : interrupteurs de fonctionnalités (§14 « désactivation temporaire en cas d'incident »)
-- Lus et modifiés uniquement par le serveur (clé secrète) ; aucune politique RLS : invisibles pour le navigateur.

create table if not exists public.reglages (
  cle        text primary key check (cle in ('analyses', 'inscriptions', 'partages')),
  actif      boolean not null default true,
  message    text check (message is null or char_length(message) <= 200),
  modifie_le timestamptz not null default now()
);
alter table public.reglages enable row level security;
revoke all on public.reglages from anon, authenticated;

insert into public.reglages (cle) values ('analyses'), ('inscriptions'), ('partages') on conflict (cle) do nothing;

-- Conseils par culture modifiables par l'admin (§14 « gestion des contenus de recommandations ») :
-- colonne existante cultures.informations ; on borne sa taille.
alter table public.cultures drop constraint if exists cultures_informations_taille;
alter table public.cultures add constraint cultures_informations_taille check (char_length(informations) <= 1200);
