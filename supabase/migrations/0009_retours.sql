-- AGRI VISION · migration 9 : retours des testeurs (tests terrain avec de vrais agriculteurs)
-- Écrits par le serveur (action « Donner mon avis »), lus par l'administrateur.

create table if not exists public.retours (
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid references public.profils (user_id) on delete set null,
  note      int not null check (note between 1 and 5),
  facile    text not null check (facile in ('oui', 'moyen', 'non')),
  utile     text check (utile is null or utile in ('oui', 'moyen', 'non')),
  texte     text check (texte is null or char_length(texte) <= 1500),
  cree_le   timestamptz not null default now()
);
create index if not exists retours_date on public.retours (cree_le desc);
alter table public.retours enable row level security;
revoke all on public.retours from anon, authenticated; -- serveur uniquement (clé secrète)
