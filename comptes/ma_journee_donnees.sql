-- MA JOURNÉE (appli d'habitudes) : données de chaque compte.
-- Base partagée avec l'appli cuisine (projet Supabase « appli-cuisine »). Rien ici ne touche à la table cuisine_data.
-- À lancer dans Supabase, SQL Editor. Peut être relancé sans risque.
-- Une ligne par personne. Chacun ne peut lire et modifier que la sienne.
create table if not exists public.ma_journee_donnees (
  user_id    uuid primary key references auth.users on delete cascade default auth.uid(),
  data       jsonb not null check (jsonb_typeof(data) = 'object' and pg_column_size(data) < 5000000),
  version    integer not null default 1,
  updated_at timestamptz not null default now()
);
alter table public.ma_journee_donnees enable row level security;
drop policy if exists "Own data" on public.ma_journee_donnees;
create policy "Own data" on public.ma_journee_donnees for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
revoke all on public.ma_journee_donnees from anon;
grant select, insert, update, delete on public.ma_journee_donnees to authenticated;
comment on table public.ma_journee_donnees is 'Appli Ma journée (github.com/andrea-ai992/ma-journee) : une ligne par compte. Sans lien avec cuisine_data.';
