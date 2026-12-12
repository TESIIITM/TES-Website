-- Applications each staff member has opened, so the dashboard can count the ones they
-- have not. Additive: one new table and one function; no existing rows change.

create table public.application_views (
  application_id uuid not null references public.applications (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  viewed_at timestamptz not null default now(),
  primary key (application_id, user_id)
);

alter table public.application_views enable row level security;

-- Each person sees and records only their own views, and only of applications they
-- can read (the applications policy decides that: admins all, reviewers their juniors).
create policy "Staff read their own application views" on public.application_views
  for select to authenticated
  using (user_id = (select auth.uid()));
create policy "Staff record their own application views" on public.application_views
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.applications a where a.id = application_id)
  );

-- How many applications the caller can read and has not opened. Security invoker, so
-- the applications policy limits the count to what the caller may see.
create function public.unopened_application_count()
returns integer
language sql
stable
security invoker
set search_path = ''
as $$
  select count(*)::integer
  from public.applications a
  where not exists (
    select 1 from public.application_views v
    where v.application_id = a.id and v.user_id = (select auth.uid())
  );
$$;

revoke execute on function public.unopened_application_count() from public, anon;
grant execute on function public.unopened_application_count() to authenticated;
