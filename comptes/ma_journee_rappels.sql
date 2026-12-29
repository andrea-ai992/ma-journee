-- MA JOURNÉE (appli d'habitudes) : rappels envoyés en notification sur le téléphone.
-- Base partagée avec l'appli cuisine (projet Supabase « appli-cuisine »). Rien ici ne touche à la table cuisine_data.
-- À lancer dans Supabase, SQL Editor. Peut être relancé sans risque.
-- Personne ne peut lire ces tables depuis l'appli : seule la fonction ma-journee-rappels y accède.
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

-- Un appareil qui accepte les notifications.
create table if not exists public.ma_journee_appareils (
  adresse text primary key,
  user_id uuid not null references auth.users on delete cascade,
  p256dh  text not null,
  auth    text not null,
  nom     text not null default '',
  maj     timestamptz not null default now()
);
create index if not exists ma_journee_appareils_user on public.ma_journee_appareils (user_id);
-- Un rappel à envoyer. L'appli refait toute la liste à chaque changement.
create table if not exists public.ma_journee_rappels (
  user_id uuid not null references auth.users on delete cascade,
  cle     text not null,
  quand   timestamptz not null,
  titre   text not null,
  texte   text not null default '',
  envoye  timestamptz,
  primary key (user_id, cle)
);
create index if not exists ma_journee_rappels_quand on public.ma_journee_rappels (quand) where envoye is null;
-- Une seule ligne : la clé qui signe les notifications, créée par la fonction, et le mot de passe du minuteur.
create table if not exists public.ma_journee_rappels_cle (
  id   smallint primary key default 1 check (id = 1),
  pub  text,
  priv jsonb,
  tic  text not null default gen_random_uuid()::text
);
insert into public.ma_journee_rappels_cle (id) values (1) on conflict do nothing;

alter table public.ma_journee_appareils enable row level security;
alter table public.ma_journee_rappels enable row level security;
alter table public.ma_journee_rappels_cle enable row level security;
revoke all on public.ma_journee_appareils, public.ma_journee_rappels, public.ma_journee_rappels_cle from public, anon, authenticated;
grant select, insert, update, delete on public.ma_journee_appareils, public.ma_journee_rappels, public.ma_journee_rappels_cle to service_role;

-- Remplace la liste d'une personne. Un rappel déjà envoyé n'est jamais renvoyé.
create or replace function public.ma_journee_rappels_pose(p_user uuid, p_liste jsonb) returns integer language plpgsql volatile set search_path = '' as $$
declare n integer;
begin
  perform pg_advisory_xact_lock(hashtextextended('ma_journee_rappels' || p_user::text, 0));
  delete from public.ma_journee_rappels r where r.user_id = p_user and (r.envoye is null and r.quand > now() or r.quand < now() - interval '2 days');
  insert into public.ma_journee_rappels (user_id, cle, quand, titre, texte)
    select p_user, x.cle, x.quand, x.titre, coalesce(x.texte, '') from jsonb_to_recordset(p_liste) as x(cle text, quand timestamptz, titre text, texte text)
    where x.quand > now() on conflict (user_id, cle) do nothing;
  get diagnostics n = row_count;
  return n;
end $$;

-- Réserve les rappels arrivés à l'heure, avec les appareils à prévenir. Au-delà de 15 minutes de retard, un rappel ne sert plus.
create or replace function public.ma_journee_rappels_dus() returns jsonb language sql volatile set search_path = '' as $$
  with d as (
    update public.ma_journee_rappels r set envoye = now()
    where (r.user_id, r.cle) in (select s.user_id, s.cle from public.ma_journee_rappels s where s.envoye is null and s.quand <= now() + interval '5 seconds' and s.quand > now() - interval '15 minutes' order by s.quand limit 200 for update skip locked)
    returning r.user_id, r.cle, r.quand, r.titre, r.texte)
  select coalesce(jsonb_agg(jsonb_build_object('user_id', d.user_id, 'cle', d.cle, 'titre', d.titre, 'texte', d.texte,
    'appareils', (select coalesce(jsonb_agg(jsonb_build_object('adresse', a.adresse, 'p256dh', a.p256dh, 'auth', a.auth)), '[]'::jsonb) from public.ma_journee_appareils a where a.user_id = d.user_id)) order by d.quand), '[]'::jsonb) from d;
$$;

-- Le minuteur : ne réveille la fonction que s'il y a un rappel à envoyer.
create or replace function public.ma_journee_rappels_tic() returns void language plpgsql volatile set search_path = '' as $$
begin
  if exists (select 1 from public.ma_journee_rappels r where r.envoye is null and r.quand <= now() + interval '5 seconds' and r.quand > now() - interval '15 minutes') then
    perform net.http_post(
      url := 'https://ocbhzpcnegfhrhdwkget.supabase.co/functions/v1/ma-journee-rappels',
      headers := '{"Content-Type":"application/json"}'::jsonb,
      body := jsonb_build_object('a', 'tic', 'tic', (select c.tic from public.ma_journee_rappels_cle c where c.id = 1)),
      timeout_milliseconds := 30000);
  end if;
end $$;
revoke all on function public.ma_journee_rappels_pose(uuid, jsonb), public.ma_journee_rappels_dus(), public.ma_journee_rappels_tic() from public, anon, authenticated;
grant execute on function public.ma_journee_rappels_pose(uuid, jsonb), public.ma_journee_rappels_dus() to service_role;
select cron.schedule('ma-journee-rappels', '* * * * *', 'select public.ma_journee_rappels_tic()');

comment on table public.ma_journee_appareils is 'Appli Ma journée (github.com/andrea-ai992/ma-journee) : appareils à prévenir. Accès réservé à la fonction ma-journee-rappels. Sans lien avec cuisine_data.';
comment on table public.ma_journee_rappels is 'Appli Ma journée : notifications à venir. Accès réservé à la fonction ma-journee-rappels. Sans lien avec cuisine_data.';
comment on table public.ma_journee_rappels_cle is 'Appli Ma journée : clé qui signe les notifications. Accès réservé à la fonction ma-journee-rappels. Sans lien avec cuisine_data.';
