-- The signed-in person's dashboard role in one call, so every dashboard page asks the database once
-- instead of twice (is_admin, then the reviewer row). Additive: one function, nothing else changes.
-- Release order: run this first. The code works without it (it falls back to the two separate
-- calls), but until it is live every page tries it first and is a call slower, not faster.

-- {"role": "admin"}, {"role": "reviewer", "name": ..., "teams": [...], "year_of_study": ...},
-- or null for an account with no dashboard role.
create function public.staff_role()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when (select public.is_admin()) then jsonb_build_object('role', 'admin')
    else (
      select jsonb_build_object('role', 'reviewer', 'name', r.name, 'teams', to_jsonb(r.teams), 'year_of_study', r.year_of_study)
      from public.reviewers r
      where r.user_id = (select auth.uid())
    )
  end;
$$;

revoke execute on function public.staff_role() from public, anon;
grant execute on function public.staff_role() to authenticated;
