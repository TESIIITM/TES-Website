-- Hackathon: the public registration page at /hackathon and its dashboard.
--
-- Additive only: three new tables and one function. Registrations hold
-- students' personal data, so anonymous visitors get no policy on them. Teams
-- register through a Server Action that uses the project's secret key and the
-- register_hackathon_team function below; admins read them through their own
-- session. Reviewers do not see registrations.

-- Settings (a single row) ------------------------------------------------------

create table public.hackathon_settings (
  id boolean primary key default true check (id),
  is_open boolean not null default false,
  title text not null default 'TES Hackathon' check (char_length(title) between 1 and 80),
  tagline text not null default 'Solve a real problem on our campus.' check (char_length(tagline) between 1 and 160),
  about text not null default 'The hackathon asks students to put their technical knowledge and problem-solving skills to work on real challenges, especially the ones we meet on our own college campus. Teams find a problem that exists today, build a solution, and show what they made.'
    check (char_length(about) between 1 and 2000),
  -- Free text such as "Online, during the winter vacation", until dates are fixed.
  schedule text not null default 'Online, during the winter vacation.' check (char_length(schedule) between 1 and 200),
  starts_on date,
  ends_on date,
  -- Registration also closes on its own after this moment.
  registration_closes_at timestamptz,
  min_team_size integer not null default 2 check (min_team_size between 1 and 6),
  max_team_size integer not null default 4 check (max_team_size between 1 and 6),
  -- One prize or perk per line.
  prizes text not null default E'Prizes for the top teams\nCertificates for every participant\nAnd more to be announced'
    check (char_length(prizes) between 1 and 1000),
  updated_at timestamptz not null default now(),
  constraint hackathon_team_size_order check (min_team_size <= max_team_size),
  constraint hackathon_dates_order check (starts_on is null or ends_on is null or starts_on <= ends_on)
);

insert into public.hackathon_settings default values;

-- Teams and members ---------------------------------------------------------------

create table public.hackathon_teams (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 60),
  -- The campus problem the team wants to solve, and how.
  problem text not null check (char_length(problem) between 1 and 2000),
  idea text not null check (char_length(idea) between 1 and 2000),
  status text not null default 'registered' check (status in ('registered', 'shortlisted', 'rejected')),
  admin_notes text check (char_length(admin_notes) <= 5000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Team names are unique, ignoring case and surrounding spaces.
create unique index hackathon_teams_name_key on public.hackathon_teams (lower(btrim(name)));
create index hackathon_teams_listing_idx on public.hackathon_teams (created_at desc);

create table public.hackathon_members (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.hackathon_teams (id) on delete cascade,
  -- 0 is the team leader, who registered the team.
  position integer not null check (position between 0 and 5),
  name text not null check (char_length(name) between 1 and 120),
  -- Stored upper-case so the duplicate check ignores case.
  roll_number text not null check (roll_number ~ '^[A-Z0-9/_-]{3,30}$'),
  -- Stored lower-case. IIITM students only.
  email text not null check (email ~ '^[^@\sA-Z]+@iiitm\.ac\.in$' and char_length(email) <= 254),
  year_of_study text not null check (year_of_study in ('1', '2', '3', '4', '5', 'pg')),
  -- The leader's number, for the organisers to reach the team.
  phone text check (phone ~ '^\+?[0-9]{10,13}$'),
  github text check (github ~ '^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$'),
  created_at timestamptz not null default now(),
  constraint hackathon_members_position_key unique (team_id, position),
  constraint hackathon_leader_phone check (position <> 0 or phone is not null)
);

-- A student can be on one team only.
create unique index hackathon_members_roll_number_key on public.hackathon_members (roll_number);
create unique index hackathon_members_email_key on public.hackathon_members (email);
create index hackathon_members_team_idx on public.hackathon_members (team_id, position);

-- Triggers -----------------------------------------------------------------------

create trigger hackathon_settings_set_updated_at before update on public.hackathon_settings
  for each row execute function public.set_updated_at();
create trigger hackathon_teams_set_updated_at before update on public.hackathon_teams
  for each row execute function public.set_updated_at();

-- Registering a team --------------------------------------------------------------
--
-- Saves a team and all its members in one transaction, so a duplicate member
-- leaves nothing behind. The server validates the payload first; the table
-- checks above still apply. Only the server (service role) may call it.

create function public.register_hackathon_team(team jsonb, members jsonb)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  team_id uuid;
begin
  insert into public.hackathon_teams (name, problem, idea)
  values (team->>'name', team->>'problem', team->>'idea')
  returning id into team_id;

  insert into public.hackathon_members (team_id, position, name, roll_number, email, year_of_study, phone, github)
  select team_id, (member->>'position')::integer, member->>'name', member->>'roll_number', member->>'email',
         member->>'year_of_study', nullif(member->>'phone', ''), nullif(member->>'github', '')
  from jsonb_array_elements(members) as member;

  return team_id;
end;
$$;

revoke execute on function public.register_hackathon_team(jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.register_hackathon_team(jsonb, jsonb) to service_role;

-- Row level security ---------------------------------------------------------------

alter table public.hackathon_settings enable row level security;
alter table public.hackathon_teams enable row level security;
alter table public.hackathon_members enable row level security;

create policy "Admins read hackathon settings" on public.hackathon_settings
  for select to authenticated
  using ((select public.is_admin()));
create policy "Admins update hackathon settings" on public.hackathon_settings
  for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- No insert policy: teams arrive only through the server.
create policy "Admins read hackathon teams" on public.hackathon_teams
  for select to authenticated
  using ((select public.is_admin()));
create policy "Admins review hackathon teams" on public.hackathon_teams
  for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Admins delete hackathon teams" on public.hackathon_teams
  for delete to authenticated
  using ((select public.is_admin()));

create policy "Admins read hackathon members" on public.hackathon_members
  for select to authenticated
  using ((select public.is_admin()));
