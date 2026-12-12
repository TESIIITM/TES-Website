-- Hackathon: a registration opening time, the idea as a description or slides (or
-- both), and each team's agreement that TES may showcase and build on its project.
--
-- Additive: new columns, a looser rule for the idea (it may now be left out when
-- slides are uploaded), a private bucket for the slides, and the two registration
-- functions replaced to store the new fields. No rows are removed or rewritten.

alter table public.hackathon_settings
  -- Registration opens by itself at this moment, once an admin has turned it on.
  add column registration_opens_at timestamptz,
  add constraint hackathon_registration_window check (registration_opens_at is null or registration_closes_at is null or registration_opens_at < registration_closes_at);

alter table public.hackathon_teams
  alter column idea drop not null,
  -- Object path in the private hackathon-slides bucket, and the file's name as uploaded.
  add column idea_slides_path text check (idea_slides_path ~ '^pending/[0-9a-f-]{36}/[A-Za-z0-9._-]{1,120}$'),
  add column idea_slides_name text check (char_length(idea_slides_name) between 1 and 200),
  -- When the team agreed that TES may showcase its project and build on it.
  add column showcase_agreed_at timestamptz,
  add constraint hackathon_idea_or_slides check (idea is not null or idea_slides_path is not null);

-- Slides storage ------------------------------------------------------------------
--
-- Private: the browser uploads through a one-time signed link the server hands out,
-- and admins open files through short-lived signed links.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('hackathon-slides', 'hackathon-slides', false, 10485760, array[
  'application/pdf',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation'
])
on conflict (id) do nothing;

create policy "Admins read hackathon slides" on storage.objects
  for select to authenticated
  using (bucket_id = 'hackathon-slides' and (select public.is_admin()));
create policy "Admins delete hackathon slides" on storage.objects
  for delete to authenticated
  using (bucket_id = 'hackathon-slides' and (select public.is_admin()));

-- Registration functions -----------------------------------------------------------

create or replace function public.register_hackathon_team(team jsonb, members jsonb)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  team_id uuid;
begin
  insert into public.hackathon_teams (name, problem, idea, idea_slides_path, idea_slides_name, showcase_agreed_at, edit_token)
  values (team->>'name', team->>'problem', nullif(team->>'idea', ''), nullif(team->>'idea_slides_path', ''), nullif(team->>'idea_slides_name', ''), now(), team->>'edit_token')
  returning id into team_id;

  insert into public.hackathon_members (team_id, position, name, roll_number, email, year_of_study, phone, github)
  select team_id, (member->>'position')::integer, member->>'name', member->>'roll_number', member->>'email',
         member->>'year_of_study', nullif(member->>'phone', ''), nullif(member->>'github', '')
  from jsonb_array_elements(members) as member;

  return team_id;
end;
$$;

-- New slides replace the old ones; without new slides the team keeps what it had.
-- Each save repeats the showcase agreement, so its time moves with it.
create or replace function public.update_hackathon_team(token text, team jsonb, members jsonb)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  found_id uuid;
begin
  update public.hackathon_teams
  set name = team->>'name',
      problem = team->>'problem',
      idea = nullif(team->>'idea', ''),
      idea_slides_path = coalesce(nullif(team->>'idea_slides_path', ''), idea_slides_path),
      idea_slides_name = coalesce(nullif(team->>'idea_slides_name', ''), idea_slides_name),
      showcase_agreed_at = now()
  where edit_token = token
  returning id into found_id;
  if found_id is null then
    return null;
  end if;

  delete from public.hackathon_members where team_id = found_id;
  insert into public.hackathon_members (team_id, position, name, roll_number, email, year_of_study, phone, github)
  select found_id, (member->>'position')::integer, member->>'name', member->>'roll_number', member->>'email',
         member->>'year_of_study', nullif(member->>'phone', ''), nullif(member->>'github', '')
  from jsonb_array_elements(members) as member;

  return found_id;
end;
$$;

revoke execute on function public.register_hackathon_team(jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.register_hackathon_team(jsonb, jsonb) to service_role;
revoke execute on function public.update_hackathon_team(text, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.update_hackathon_team(text, jsonb, jsonb) to service_role;
