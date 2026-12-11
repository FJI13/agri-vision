-- AGRI VISION · migration 8 : notification « analyse terminée » (§8.8 du cahier)
alter table public.notifications drop constraint if exists notifications_type_check;
alter table public.notifications add constraint notifications_type_check
  check (type in ('analyse_terminee', 'a_verifier', 'avis_conseiller', 'rappel_suivi', 'compte'));
