-- Hackathon: teams edit their own registration until it closes, through a private
-- link emailed to the team leader, and the confirmation email is recorded.
--
-- Additive: new columns (existing teams get a fresh link), a replaced registration
-- function that also stores the link, and a new function for edits. No rows are removed.

alter table public.hackathon_teams
  -- The secret in the leader's edit link. Admins can see it, as they can see the team.
  add column edit_token text check (edit_token ~ '^[A-Za-z0-9_-]{43}$'),
  -- The confirmation email to the team leader.
  add column email_status text check (email_status in ('sent', 'disabled', 'failed')),
  add column email_error text check (char_length(email_error) <= 500);

update public.hackathon_teams
  set edit_token = rtrim(translate(encode(extensions.gen_random_bytes(32), 'base64'), '+/', '-_'), '=')
  where edit_token is null;
alter table public.hackathon_teams alter column edit_token set not null;
create unique index hackathon_teams_edit_token_key on public.hackathon_teams (edit_token);

-- Saves a team and all its members in one transaction, now with its edit link.
create or replace function public.register_hackathon_team(team jsonb, members jsonb)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  team_id uuid;
begin
  insert into public.hackathon_teams (name, problem, idea, edit_token)
  values (team->>'name', team->>'problem', team->>'idea', team->>'edit_token')
  returning id into team_id;

  insert into public.hackathon_members (team_id, position, name, roll_number, email, year_of_study, phone, github)
  select team_id, (member->>'position')::integer, member->>'name', member->>'roll_number', member->>'email',
         member->>'year_of_study', nullif(member->>'phone', ''), nullif(member->>'github', '')
  from jsonb_array_elements(members) as member;

  return team_id;
end;
$$;

-- Replaces a team's details and members in one transaction, for the holder of its
-- edit link. Returns the team's id, or null when the link matches no team. The server
-- checks first that registration is still open.
create function public.update_hackathon_team(token text, team jsonb, members jsonb)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  found_id uuid;
begin
  update public.hackathon_teams
  set name = team->>'name', problem = team->>'problem', idea = team->>'idea'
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
