-- MA JOURNÉE (appli d'habitudes) : file d'attente entre l'appli et les agents du robot TRACKR.
-- Base partagée avec l'appli cuisine (projet Supabase « appli-cuisine »). Rien ici ne touche à la table cuisine_data.
-- À lancer dans Supabase, SQL Editor. Peut être relancé sans risque.
-- Une demande reste ici quelques secondes, le temps que le robot réponde, puis elle est effacée. Au pire, elle l'est après 2 minutes.
-- Personne ne peut lire ces tables depuis l'appli : seule la fonction ma-journee-agents y accède.
create table if not exists public.ma_journee_file (
  id      uuid primary key default gen_random_uuid(),
  cree    timestamptz not null default now(),
  demande jsonb,
  pris    timestamptz,
  reponse jsonb
);
-- Une seule ligne : la dernière fois que le robot est venu demander du travail.
create table if not exists public.ma_journee_robot (
  id smallint primary key default 1 check (id = 1),
  vu timestamptz not null
);
alter table public.ma_journee_file enable row level security;
alter table public.ma_journee_robot enable row level security;
revoke all on public.ma_journee_file, public.ma_journee_robot from public, anon, authenticated;
grant select, insert, update, delete on public.ma_journee_file, public.ma_journee_robot to service_role;

-- Le robot : attend une demande, 5 secondes au plus, et la réserve.
create or replace function public.ma_journee_prends() returns jsonb language plpgsql volatile set search_path = '' as $$
declare fin timestamptz := clock_timestamp() + interval '5 seconds'; r jsonb;
begin
  delete from public.ma_journee_file where cree < now() - interval '2 minutes';
  loop
    update public.ma_journee_file f set pris = clock_timestamp()
      where f.id = (select g.id from public.ma_journee_file g where g.pris is null and g.cree > clock_timestamp() - interval '50 seconds' order by g.cree limit 1 for update skip locked)
      returning f.demande || jsonb_build_object('id', f.id) into r;
    if r is not null or clock_timestamp() > fin then return r; end if;
    perform pg_sleep(0.3);
  end loop;
end $$;

-- L'appli : attend la réponse à sa demande, 5 secondes au plus, et efface la ligne en la lisant.
create or replace function public.ma_journee_attends(p_id uuid) returns jsonb language plpgsql volatile set search_path = '' as $$
declare fin timestamptz := clock_timestamp() + interval '5 seconds'; r jsonb;
begin
  loop
    delete from public.ma_journee_file f where f.id = p_id and f.reponse is not null returning f.reponse into r;
    if r is not null or clock_timestamp() > fin then return r; end if;
    perform pg_sleep(0.25);
  end loop;
end $$;
revoke all on function public.ma_journee_prends(), public.ma_journee_attends(uuid) from public, anon, authenticated;
grant execute on function public.ma_journee_prends(), public.ma_journee_attends(uuid) to service_role;
comment on table public.ma_journee_file is 'Appli Ma journée (github.com/andrea-ai992/ma-journee) : demandes aux agents, effacées dès la réponse. Accès réservé à la fonction ma-journee-agents. Sans lien avec cuisine_data.';
comment on table public.ma_journee_robot is 'Appli Ma journée : dernier passage du robot TRACKR. Accès réservé à la fonction ma-journee-agents. Sans lien avec cuisine_data.';
