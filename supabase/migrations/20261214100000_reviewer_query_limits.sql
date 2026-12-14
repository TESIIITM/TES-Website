-- Hackathon queries: reviewers may only do through the database what the dashboard lets them do.
-- Before this, a signed-in reviewer calling the API directly could read every question's private
-- link token, change any field of a question, edit any staff reply, or reply under another name.
-- Additive: privileges, triggers and one narrower policy. No rows or columns change.

-- Release order: deploy the code first, then run this. The code before it read the token as the
-- signed-in user, which this stops; the code after it reads the token with the server's key.

-- 1. The private link token is never readable by signed-in users (admins included). The server
--    reads it with its own key where it needs it (the link in a reply email, the student's page).
--    Signed-in users get these columns only: a column added to the table later needs its own grant.
revoke select on public.hackathon_questions from anon, authenticated;
grant select (id, name, email, subject, status, last_message_at, created_at, updated_at)
  on public.hackathon_questions to authenticated;

-- 2. Reviewers change a question's status, and mark the time of a reply as now; nothing else.
create function public.limit_reviewer_question_changes()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select auth.uid()) is null or (select public.is_admin()) then
    return new;
  end if;
  if (to_jsonb(new) - array['status', 'last_message_at', 'updated_at'])
     is distinct from (to_jsonb(old) - array['status', 'last_message_at', 'updated_at']) then
    raise exception 'Reviewers can only change the status of a question.'
      using errcode = '42501';
  end if;
  -- The time of the last reply is either left alone or now, never chosen.
  if new.last_message_at is distinct from old.last_message_at then
    new.last_message_at := now();
  end if;
  return new;
end;
$$;

create trigger hackathon_questions_limit_reviewer_changes
  before update on public.hackathon_questions
  for each row execute function public.limit_reviewer_question_changes();

-- 3. A reviewer's reply is always signed with their own name and email, whatever is sent,
--    is dated now, and starts without an email result.
create function public.sign_reviewer_reply()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  reviewer_name text;
begin
  if (select auth.uid()) is null or (select public.is_admin()) then
    return new;
  end if;
  select r.name into reviewer_name from public.reviewers r where r.user_id = (select auth.uid());
  new.admin_email := (select auth.jwt() ->> 'email');
  new.replier_name := reviewer_name;
  new.created_at := now();
  new.email_status := null;
  new.email_error := null;
  return new;
end;
$$;

revoke execute on function public.sign_reviewer_reply() from public, anon, authenticated;

create trigger hackathon_question_messages_sign_reviewer_reply
  before insert on public.hackathon_question_messages
  for each row execute function public.sign_reviewer_reply();

-- 4. Reviewers update only their own replies, and only the email result on them.
drop policy "Reviewers record reply emails" on public.hackathon_question_messages;
create policy "Reviewers record their own reply emails" on public.hackathon_question_messages
  for update to authenticated
  using ((select public.is_reviewer()) and author = 'admin' and admin_email = (select auth.jwt() ->> 'email'))
  with check ((select public.is_reviewer()) and author = 'admin' and admin_email = (select auth.jwt() ->> 'email'));

create function public.limit_reviewer_reply_changes()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select auth.uid()) is null or (select public.is_admin()) then
    return new;
  end if;
  if (to_jsonb(new) - array['email_status', 'email_error'])
     is distinct from (to_jsonb(old) - array['email_status', 'email_error']) then
    raise exception 'Reviewers can only record whether a reply was emailed.'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger hackathon_question_messages_limit_reviewer_changes
  before update on public.hackathon_question_messages
  for each row execute function public.limit_reviewer_reply_changes();
