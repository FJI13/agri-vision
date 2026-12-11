-- AGRI VISION · migration 4 : repérer les photos orphelines (envoyées sans analyse, ou restées après suppression d'un compte)
-- Utilisée par /api/reveil (tâche quotidienne) qui les supprime ensuite par l'API Storage.

create or replace function public.photos_orphelines(p_age_heures int default 24, p_max int default 500)
returns setof text
language sql
stable
security definer
set search_path = ''
as $$
  select o.name
  from storage.objects o
  where o.bucket_id = 'photos'
    and o.created_at < now() - make_interval(hours => p_age_heures)
    and not exists (select 1 from public.analyses a where a.photo_chemin = o.name)
  order by o.created_at
  limit p_max;
$$;

revoke all on function public.photos_orphelines(int, int) from public, anon, authenticated;
grant execute on function public.photos_orphelines(int, int) to service_role;
