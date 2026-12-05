-- Team reviewers: members of the operations and technical teams who review
-- applications from students junior to them, for their own team only.
--
-- A reviewer is a signed-in user with a row here and no row in admin_users.
-- They can read and review (status, notes, scores) the applications that
-- can_review_application() allows, read those applicants' resumes and the
-- rubric, and nothing else. Admins keep full access through is_admin().
--
-- Additive only: no existing table, row or policy is changed or removed.

create type public.reviewer_team as enum ('operations', 'technical');

create table public.reviewers (
  user_id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  email text not null check (char_length(email) <= 254),
  team public.reviewer_team not null,
  -- The reviewer's own year. They see applicants from earlier years only.
  -- First years have nobody junior to them, so they cannot be reviewers.
  year_of_study text not null check (year_of_study in ('2', '3', '4', '5', 'pg')),
  created_at timestamptz not null default now()
);

alter table public.reviewers enable row level security;

/** Seniority of a year of study. Postgraduates are senior to every undergraduate year. */
create function public.year_rank(year text)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case year when 'pg' then 6 else nullif(year, '')::integer end;
$$;

create function public.is_reviewer()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.reviewers where user_id = (select auth.uid())
  );
$$;

/**
 * Whether the signed-in reviewer may see an application: the applicant is in
 * an earlier year than the reviewer and applied for the reviewer's team.
 */
create function public.can_review_application(applicant_year text, applicant_roles text[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.reviewers r
    where r.user_id = (select auth.uid())
      and public.year_rank(applicant_year) < public.year_rank(r.year_of_study)
      and r.team::text = any (applicant_roles)
  );
$$;

revoke execute on function public.is_reviewer() from public, anon;
revoke execute on function public.can_review_application(text, text[]) from public, anon;
grant execute on function public.is_reviewer() to authenticated;
grant execute on function public.can_review_application(text, text[]) to authenticated;

-- Reviewers ------------------------------------------------------------------

create policy "Admins manage reviewers" on public.reviewers
  to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Reviewers read their own row" on public.reviewers
  for select to authenticated
  using (user_id = (select auth.uid()));

-- Applications -----------------------------------------------------------------

create policy "Reviewers read junior applications for their team" on public.applications
  for select to authenticated
  using ((select public.can_review_application(year_of_study, roles)));
create policy "Reviewers review junior applications for their team" on public.applications
  for update to authenticated
  using ((select public.can_review_application(year_of_study, roles)))
  with check ((select public.can_review_application(year_of_study, roles)));

/**
 * Reviewers may only change the review itself. Anything else in the row
 * (answers, contact details, AI and email state) stays as it was.
 * Admins and the server (no signed-in user) are not limited.
 */
create function public.limit_reviewer_changes()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select auth.uid()) is null or (select public.is_admin()) then
    return new;
  end if;
  if (to_jsonb(new) - array['status', 'admin_notes', 'admin_scores', 'updated_at'])
     is distinct from (to_jsonb(old) - array['status', 'admin_notes', 'admin_scores', 'updated_at']) then
    raise exception 'Reviewers can only change the status, notes and scores of an application.'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger applications_limit_reviewer_changes
  before update on public.applications
  for each row execute function public.limit_reviewer_changes();

-- The rubric, to score against ------------------------------------------------------

create policy "Reviewers read the rubric" on public.recruitment_criteria
  for select to authenticated
  using ((select public.is_reviewer()));

-- Resumes of the applications a reviewer can see -----------------------------------------

create function public.can_review_resume(path text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.applications a
    where a.resume_path = path
      and public.can_review_application(a.year_of_study, a.roles)
  );
$$;

revoke execute on function public.can_review_resume(text) from public, anon;
grant execute on function public.can_review_resume(text) to authenticated;

create policy "Reviewers read resumes they review" on storage.objects
  for select to authenticated
  using (bucket_id = 'resumes' and (select public.can_review_resume(name)));
