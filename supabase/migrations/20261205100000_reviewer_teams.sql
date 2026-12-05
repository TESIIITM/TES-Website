-- Reviewers on more than one team: a member who joined both technical and
-- design reviews junior applicants for either. Design and promotions become
-- teams a reviewer can belong to, next to operations and technical.
--
-- Reviewers in 3rd year or later see every junior applicant, whatever team
-- they chose. 2nd years still see only 1st years who chose one of their teams.
--
-- Additive only: no row, table or policy is removed. The new teams column is
-- filled from each reviewer's current team, and the old team column stays
-- (the dashboard keeps it set to the first of their teams).

alter type public.reviewer_team add value if not exists 'design';
alter type public.reviewer_team add value if not exists 'promotions';

alter table public.reviewers add column teams public.reviewer_team[];
update public.reviewers set teams = array[team] where teams is null;
alter table public.reviewers
  alter column teams set not null,
  add constraint reviewers_teams_not_empty check (cardinality(teams) >= 1);

/**
 * Whether the signed-in reviewer may see an application: the applicant is in
 * an earlier year than the reviewer, and either the reviewer is in 3rd year or
 * later or the applicant chose one of the reviewer's teams.
 */
create or replace function public.can_review_application(applicant_year text, applicant_roles text[])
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
      and (public.year_rank(r.year_of_study) >= 3 or r.teams::text[] && applicant_roles)
  );
$$;
