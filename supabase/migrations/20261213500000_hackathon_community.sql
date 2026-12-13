-- Hackathon: the TES community link, and each team's word that it has joined.
--
-- Once an admin sets the link in the dashboard, registering asks the team to tick
-- "we have joined the TES community", with the link beside it, since further updates
-- are shared there. The time of the tick is kept on the team.
--
-- Additive: two empty columns, and the two registration functions replaced to store
-- the tick. No rows are removed or rewritten. The functions only read a new optional
-- key, so code from before this migration keeps working against it.

alter table public.hackathon_settings
  add column community_url text check (community_url ~ '^https://\S+$' and char_length(community_url) <= 300);

alter table public.hackathon_teams
  -- When the team said it has joined the TES community. Empty for teams from before the question.
  add column community_joined_at timestamptz;

create or replace function public.register_hackathon_team(team jsonb, members jsonb)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  team_id uuid;
begin
  insert into public.hackathon_teams (name, problem_title, problem, idea, idea_slides_path, idea_slides_name, showcase_agreed_at, community_joined_at, edit_token)
  values (team->>'name', team->>'problem_title', team->>'problem', nullif(team->>'idea', ''), nullif(team->>'idea_slides_path', ''), nullif(team->>'idea_slides_name', ''), now(),
          case when (team->>'community_joined')::boolean then now() end, team->>'edit_token')
  returning id into team_id;

  insert into public.hackathon_members (team_id, position, name, roll_number, email, year_of_study, phone, github)
  select team_id, (member->>'position')::integer, member->>'name', member->>'roll_number', member->>'email',
         member->>'year_of_study', nullif(member->>'phone', ''), nullif(member->>'github', '')
  from jsonb_array_elements(members) as member;

  return team_id;
end;
$$;

-- A tick on an edit moves the time with it; without one the team keeps what it had.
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
      community_joined_at = case when (team->>'community_joined')::boolean then now() else community_joined_at end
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
