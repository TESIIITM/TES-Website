-- Hackathon: a button on the home page that leads to /hackathon, shown or hidden
-- from the dashboard. Additive only: three columns with defaults, and a read policy.

alter table public.hackathon_settings
  add column site_button_visible boolean not null default false,
  add column site_button_label text not null default 'TES Hackathon'
    check (char_length(site_button_label) between 1 and 40),
  add column site_button_detail text not null default 'Register your team'
    check (char_length(site_button_detail) between 1 and 60);

-- The home page reads its content with the public key. Everything in this row is
-- already shown on /hackathon, so anyone may read it; only admins change it.
create policy "Anyone reads hackathon settings" on public.hackathon_settings
  for select to anon, authenticated
  using (true);
