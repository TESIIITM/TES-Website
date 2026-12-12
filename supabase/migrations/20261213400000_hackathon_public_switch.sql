-- Hackathon: one switch that hides everything about it from the public site (its page,
-- private team and question pages, and the home page button and popup) while the
-- dashboard keeps working. Additive: one column, on by default.

alter table public.hackathon_settings
  add column is_public boolean not null default true;
