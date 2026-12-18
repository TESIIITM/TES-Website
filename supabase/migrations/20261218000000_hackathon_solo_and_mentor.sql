-- Hackathon: solo entries, and whether a team would like a mentor.
--
-- Solo entries need no schema change: a team of one is a team with one member,
-- which the tables already allow. Whether solo entries are open is the smallest
-- team size in the dashboard's hackathon settings; this migration does not change it.
-- Only the column default moves to 1, which affects nothing but a brand-new settings row.
--
-- The mentor question is one new, empty column. Teams that registered before it
-- keep null, which the dashboard shows as "not asked", so no existing row is read
-- as having said no. Once such a team saves an edit, the form has shown it the
-- question, so its answer is stored then.
--
-- Additive only: one nullable column, one column default, and the two registration
-- functions replaced to store the new answer. No row is updated, removed or
-- rewritten. The functions only read a new optional key, and an edit without it
-- keeps the team's earlier answer, so code from before this migration keeps working.

alter table public.hackathon_teams
  -- True when the team asked for a mentor, false when it said no; null for teams from before the question.
  add column wants_mentor boolean;

alter table public.hackathon_settings
  alter column min_team_size set default 1;

create or replace function public.register_hackathon_team(team jsonb, members jsonb)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  team_id uuid;
begin
  insert into public.hackathon_teams (name, problem_title, problem, idea, idea_slides_path, idea_slides_name, showcase_agreed_at, community_joined_at, wants_mentor, edit_token)
  values (team->>'name', team->>'problem_title', team->>'problem', nullif(team->>'idea', ''), nullif(team->>'idea_slides_path', ''), nullif(team->>'idea_slides_name', ''), now(),
          case when (team->>'community_joined')::boolean then now() end, (team->>'wants_mentor')::boolean, team->>'edit_token')
  returning id into team_id;

  insert into public.hackathon_members (team_id, position, name, roll_number, email, year_of_study, phone, github)
  select team_id, (member->>'position')::integer, member->>'name', member->>'roll_number', member->>'email',
         member->>'year_of_study', nullif(member->>'phone', ''), nullif(member->>'github', '')
  from jsonb_array_elements(members) as member;

  return team_id;
end;
$$;

-- An edit that sends the mentor answer stores it; one without it keeps what the team had.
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
      problem_title = team->>'problem_title',
      problem = team->>'problem',
      idea = nullif(team->>'idea', ''),
      idea_slides_path = coalesce(nullif(team->>'idea_slides_path', ''), idea_slides_path),
      idea_slides_name = coalesce(nullif(team->>'idea_slides_name', ''), idea_slides_name),
      showcase_agreed_at = now(),
      community_joined_at = case when (team->>'community_joined')::boolean then now() else community_joined_at end,
      wants_mentor = coalesce((team->>'wants_mentor')::boolean, wants_mentor)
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
