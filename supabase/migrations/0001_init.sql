-- Casse-Site : 2006 -> 2027 — Schéma initial, RLS et vue classement

create table if not exists public.annees (
  annee int primary key,
  jeu text not null,
  theme text not null,
  imaginaire boolean default false,
  a_verifier boolean default false
);

create table if not exists public.innovations (
  id text primary key,
  annee int references public.annees(annee) on delete cascade,
  nom text not null,
  type text check (type in ('positive', 'negative')) not null,
  icone text,
  image text,
  info text not null,
  question_texte text not null,
  question_choix jsonb not null,
  question_reponse int not null
);

create table if not exists public.joueurs (
  id uuid primary key references auth.users(id) on delete cascade,
  pseudo text not null check (char_length(pseudo) between 2 and 20),
  created_at timestamptz default now()
);

create table if not exists public.progression (
  joueur_id uuid primary key references public.joueurs(id) on delete cascade,
  annee_actuelle int not null default 2006,
  annee_max int not null default 2006,
  innovations_debloquees text[] default '{}',
  score int not null default 0,
  updated_at timestamptz default now()
);

create table if not exists public.parties (
  id bigint generated always as identity primary key,
  joueur_id uuid references public.joueurs(id) on delete cascade,
  pseudo text not null default 'Joueur',
  annee_atteinte int not null,
  score int not null,
  victoire boolean default false,
  duree_secondes int,
  created_at timestamptz default now()
);

alter table public.parties add column if not exists pseudo text not null default 'Joueur';

create table if not exists public.reponses (
  id bigint generated always as identity primary key,
  joueur_id uuid references public.joueurs(id) on delete cascade,
  innovation_id text references public.innovations(id),
  correcte boolean not null,
  created_at timestamptz default now()
);

-- RLS sur toutes les tables
alter table public.annees enable row level security;
alter table public.innovations enable row level security;
alter table public.joueurs enable row level security;
alter table public.progression enable row level security;
alter table public.parties enable row level security;
alter table public.reponses enable row level security;

-- Droits SQL explicites pour les rôles Supabase
grant usage on schema public to anon, authenticated, service_role;

grant select on table public.annees to anon, authenticated;
grant select on table public.innovations to anon, authenticated;
grant select, insert, update on table public.joueurs to authenticated;
grant select, insert, update on table public.progression to authenticated;
grant select on table public.parties to anon, authenticated;
grant insert on table public.parties to authenticated;
grant select, insert on table public.reponses to authenticated;

grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;

-- Politiques RLS
drop policy if exists "annees_public_read" on public.annees;
create policy "annees_public_read"
  on public.annees for select
  to anon, authenticated
  using (true);

drop policy if exists "innovations_public_read" on public.innovations;
create policy "innovations_public_read"
  on public.innovations for select
  to anon, authenticated
  using (true);

drop policy if exists "joueurs_owner_select" on public.joueurs;
create policy "joueurs_owner_select"
  on public.joueurs for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "joueurs_owner_insert" on public.joueurs;
create policy "joueurs_owner_insert"
  on public.joueurs for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "joueurs_owner_update" on public.joueurs;
create policy "joueurs_owner_update"
  on public.joueurs for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "progression_owner_select" on public.progression;
create policy "progression_owner_select"
  on public.progression for select
  to authenticated
  using (auth.uid() = joueur_id);

drop policy if exists "progression_owner_insert" on public.progression;
create policy "progression_owner_insert"
  on public.progression for insert
  to authenticated
  with check (auth.uid() = joueur_id);

drop policy if exists "progression_owner_update" on public.progression;
create policy "progression_owner_update"
  on public.progression for update
  to authenticated
  using (auth.uid() = joueur_id)
  with check (auth.uid() = joueur_id);

drop policy if exists "parties_public_read" on public.parties;
create policy "parties_public_read"
  on public.parties for select
  to anon, authenticated
  using (true);

drop policy if exists "parties_owner_insert" on public.parties;
create policy "parties_owner_insert"
  on public.parties for insert
  to authenticated
  with check (auth.uid() = joueur_id);

drop policy if exists "reponses_owner_select" on public.reponses;
create policy "reponses_owner_select"
  on public.reponses for select
  to authenticated
  using (auth.uid() = joueur_id);

drop policy if exists "reponses_owner_insert" on public.reponses;
create policy "reponses_owner_insert"
  on public.reponses for insert
  to authenticated
  with check (auth.uid() = joueur_id);

-- Vue classement (Top 20) avec security_invoker = true
drop view if exists public.classement;
create view public.classement with (security_invoker = true) as
select
  coalesce(max(p.pseudo), 'Joueur') as pseudo,
  max(p.score) as meilleur_score,
  max(p.annee_atteinte) as annee_max,
  bool_or(p.victoire) as victoire
from public.parties p
group by p.joueur_id
order by meilleur_score desc, annee_max desc
limit 20;

grant select on public.classement to anon, authenticated;

notify pgrst, 'reload schema';
