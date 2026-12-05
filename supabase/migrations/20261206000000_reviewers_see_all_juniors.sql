-- Every reviewer sees every applicant in an earlier year than their own,
-- whatever team the applicant chose. Batchmates and seniors stay hidden.
-- A reviewer's teams now only describe them in the dashboard.
--
-- Additive only: replaces one function. No row, table or policy changes.

/**
 * Whether the signed-in reviewer may see an application: the applicant is in
 * an earlier year than the reviewer. An unknown applicant year is never shown.
 * applicant_roles is kept so the policies that call this stay unchanged.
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
  );
$$;
