-- Events: every past, current and upcoming society event, kept apart from
-- announcements. Listed in full on /events and as a short list under Gather.
-- Additive: a new table only, nothing existing changes.

create table public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 120),
  summary text not null check (char_length(summary) between 1 and 600),
  starts_on date not null,
  -- Set only for events over several days.
  ends_on date,
  -- Free text such as "5:30 pm" or "10 am to 4 pm".
  time_label text check (char_length(time_label) <= 40),
  venue text check (char_length(venue) <= 120),
  link_label text check (char_length(link_label) <= 60),
  link_url text check (link_url ~ '^https://'),
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint events_dates_in_order check (ends_on is null or ends_on >= starts_on),
  constraint events_link_complete check ((link_label is null) = (link_url is null))
);

create index events_listing_idx on public.events (starts_on desc);

create trigger events_set_updated_at before update on public.events
  for each row execute function public.set_updated_at();

alter table public.events enable row level security;

create policy "Published events are public" on public.events
  for select to anon
  using (is_published);
create policy "Signed-in users see published events, admins see all" on public.events
  for select to authenticated
  using (is_published or (select public.is_admin()));
create policy "Admins manage events" on public.events
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
