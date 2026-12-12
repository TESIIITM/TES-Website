-- Hackathon: the rule book on /hackathon, and private questions to the organisers.
--
-- Additive only: new columns with defaults on the single settings row, and two
-- new tables. The one update below replaces the schedule line only while it
-- still holds the untouched default.

-- The rule book ------------------------------------------------------------------

alter table public.hackathon_settings
  -- The online round's milestones. starts_on and ends_on stay the build period.
  add column shortlist_on date,
  add column submission_due_at timestamptz,
  add column finale_on date,
  add column finale_venue text not null default 'On campus at ABV-IIITM Gwalior'
    check (char_length(finale_venue) between 1 and 160),
  -- One rule per line.
  add column rules text not null default E'Every member must be an enrolled IIITM student and register with their @iiitm.ac.in email and GitHub username.\nA student can be on one team only.\nThe team leader can change the team, the problem and the members until registration closes, from the private link in the confirmation email. After that a member may only drop out, by asking the organisers, and a team needs at least 2 members to stay in.\nAll code, design and content must be built during the build period. A project built earlier, or already submitted elsewhere, is disqualified.\nAny language, framework, public API or open-source library is allowed, credited in your README.\nAI tools are allowed. Say in your README what you used them for; every member must be able to explain any part of the code at the finale.\nKeep the code in one public GitHub repository and commit as you go.\nBy registering, every team agrees that TES may showcase its project, including in the TES GitHub organisation, and that it may be used and built on further.\nSubmit the repository, a README, and a demo video of 3 minutes at most before the deadline. Late submissions are not judged.\nCopying, registering with someone else''s details, harassment, or interfering with another team''s work means disqualification.\nThe IIITM code of conduct applies throughout, online and on campus.'
    check (char_length(rules) between 1 and 5000),
  -- One criterion per line: "Name | weight | what the judges look for". Weights add up to 100.
  add column judging text not null default E'Technical execution | 30 | Does it work? The quality and depth of the engineering.\nCampus relevance | 25 | How real the problem is, and how many people on campus it affects.\nInnovation | 20 | A fresh approach rather than a copy of an existing app.\nFeasibility and impact | 15 | Whether the college could actually adopt and run it.\nPresentation | 10 | A clear demo, good answers, and every member''s grasp of the work.'
    check (char_length(judging) between 1 and 2000),
  add constraint hackathon_finale_after_build check (finale_on is null or ends_on is null or ends_on <= finale_on);

alter table public.hackathon_settings
  alter column schedule set default 'Online build in the winter vacation, finale on campus in January.';
update public.hackathon_settings
  set schedule = 'Online build in the winter vacation, finale on campus in January.'
  where schedule = 'Online, during the winter vacation.';

-- Questions ------------------------------------------------------------------------
--
-- Anyone with a college email can ask the organisers a question. Visitors never
-- read these tables: the server shows a question only to someone holding its
-- private link (access_token), and admins answer it from the dashboard.

create table public.hackathon_questions (
  id uuid primary key default gen_random_uuid(),
  -- The secret in the asker's private link. Admins can see it, since they can
  -- read every question anyway; it is never shown to anyone else.
  access_token text not null check (access_token ~ '^[A-Za-z0-9_-]{43}$'),
  name text not null check (char_length(name) between 1 and 120),
  -- Stored lower-case. IIITM students only.
  email text not null check (email ~ '^[^@\sA-Z]+@iiitm\.ac\.in$' and char_length(email) <= 254),
  subject text not null check (char_length(subject) between 3 and 120),
  -- waiting: the organisers owe a reply; answered: the asker has one; closed: done.
  status text not null default 'waiting' check (status in ('waiting', 'answered', 'closed')),
  last_message_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index hackathon_questions_token_key on public.hackathon_questions (access_token);
create index hackathon_questions_inbox_idx on public.hackathon_questions (status, last_message_at desc);
create index hackathon_questions_email_idx on public.hackathon_questions (email, created_at desc);

create table public.hackathon_question_messages (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.hackathon_questions (id) on delete cascade,
  author text not null check (author in ('participant', 'admin')),
  body text not null check (char_length(body) between 1 and 4000),
  -- Which admin replied. Shown only in the dashboard; the asker sees "TES organisers".
  admin_email text check (author = 'admin' or admin_email is null),
  -- The "you have a reply" email for an admin's message.
  email_status text check (email_status in ('sent', 'disabled', 'failed')),
  email_error text check (char_length(email_error) <= 500),
  created_at timestamptz not null default now()
);

create index hackathon_question_messages_thread_idx on public.hackathon_question_messages (question_id, created_at);

create trigger hackathon_questions_set_updated_at before update on public.hackathon_questions
  for each row execute function public.set_updated_at();

-- Saves a new question with its first message in one transaction.
create function public.ask_hackathon_question(question jsonb, body text)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  new_id uuid;
begin
  insert into public.hackathon_questions (access_token, name, email, subject)
  values (question ->> 'access_token', question ->> 'name', question ->> 'email', question ->> 'subject')
  returning id into new_id;
  insert into public.hackathon_question_messages (question_id, author, body)
  values (new_id, 'participant', ask_hackathon_question.body);
  return new_id;
end;
$$;

-- Adds the asker's follow-up to an open question. False when the link matches
-- no question, or the organisers closed it.
create function public.follow_up_hackathon_question(token text, body text)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  found_id uuid;
begin
  update public.hackathon_questions
  set status = 'waiting', last_message_at = now()
  where access_token = token and status <> 'closed'
  returning id into found_id;
  if found_id is null then
    return false;
  end if;
  insert into public.hackathon_question_messages (question_id, author, body)
  values (found_id, 'participant', follow_up_hackathon_question.body);
  return true;
end;
$$;

revoke execute on function public.ask_hackathon_question(jsonb, text) from public, anon, authenticated;
revoke execute on function public.follow_up_hackathon_question(text, text) from public, anon, authenticated;
grant execute on function public.ask_hackathon_question(jsonb, text) to service_role;
grant execute on function public.follow_up_hackathon_question(text, text) to service_role;

alter table public.hackathon_questions enable row level security;
alter table public.hackathon_question_messages enable row level security;

-- No policies for visitors: questions arrive and are read only through the server.
create policy "Admins read hackathon questions" on public.hackathon_questions
  for select to authenticated
  using ((select public.is_admin()));
create policy "Admins update hackathon questions" on public.hackathon_questions
  for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Admins delete hackathon questions" on public.hackathon_questions
  for delete to authenticated
  using ((select public.is_admin()));

create policy "Admins read hackathon question messages" on public.hackathon_question_messages
  for select to authenticated
  using ((select public.is_admin()));
create policy "Admins reply to hackathon questions" on public.hackathon_question_messages
  for insert to authenticated
  with check ((select public.is_admin()) and author = 'admin');
create policy "Admins record reply emails" on public.hackathon_question_messages
  for update to authenticated
  using ((select public.is_admin()) and author = 'admin') with check ((select public.is_admin()) and author = 'admin');
