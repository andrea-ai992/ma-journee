-- MA JOURNÉE (appli d'habitudes) : lien de chaque compte avec WHOOP.
-- Base partagée avec l'appli cuisine (projet Supabase « appli-cuisine »). Rien ici ne touche à la table cuisine_data.
-- À lancer dans Supabase, SQL Editor. Peut être relancé sans risque.
-- Contient seulement les jetons d'accès à WHOOP, jamais les données de santé.
-- Personne ne peut lire cette table depuis l'appli, même pas sa propre ligne : seule la fonction ma-journee-whoop y accède.
create table if not exists public.ma_journee_whoop (
  user_id   uuid primary key references auth.users on delete cascade,
  acces     text,
  renouv    text,
  expire    timestamptz,
  tour      integer not null default 0,
  verrou    timestamptz,
  perdu     boolean not null default false,
  etat      text unique,
  etat_fin  timestamptz,
  qui       text,
  maj       timestamptz not null default now()
);
-- Un même Whoop ne peut être relié qu'à un seul compte Ma journée.
alter table public.ma_journee_whoop add column if not exists whoop_id text unique;
alter table public.ma_journee_whoop enable row level security;
revoke all on public.ma_journee_whoop from public, anon, authenticated;
grant select, insert, update, delete on public.ma_journee_whoop to service_role;
comment on table public.ma_journee_whoop is 'Appli Ma journée (github.com/andrea-ai992/ma-journee) : jetons WHOOP, accès réservé à la fonction ma-journee-whoop. Sans lien avec cuisine_data.';
