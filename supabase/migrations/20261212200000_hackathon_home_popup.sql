-- Hackathon: a popup on the home page, turned on and written from the dashboard.
-- Additive only: five columns with defaults on the single settings row.

alter table public.hackathon_settings
  add column popup_visible boolean not null default false,
  add column popup_title text not null default 'The TES Hackathon is open'
    check (char_length(popup_title) between 1 and 80),
  add column popup_body text not null default 'Find a real problem on our campus, build a fix with your team over the winter vacation, and show it to a panel of professors in January.'
    check (char_length(popup_body) between 1 and 400),
  add column popup_button_label text not null default 'Register your team'
    check (char_length(popup_button_label) between 1 and 40),
  -- A page on the site ("/hackathon") or a full https link.
  add column popup_button_href text not null default '/hackathon'
    check (popup_button_href ~ '^(/[^[:space:]]*|https://[^[:space:]]+)$' and char_length(popup_button_href) <= 300);
