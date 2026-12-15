-- Technical-team reviewers edit the site's content alongside admins, and every content change is
-- logged with who made it. Content means events, announcements, stories, tech news, Instagram
-- posts and videos. Members, domains, GitHub, links, team access and all settings stay admin-only.
-- Additive: one function, one table, new policies and triggers. No existing rows or columns change.

-- Who may edit content ----------------------------------------------------------------

create function public.is_content_editor()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select public.is_admin()) or exists (
    select 1 from public.reviewers r
    where r.user_id = (select auth.uid()) and 'technical' = any (r.teams)
  );
$$;

revoke execute on function public.is_content_editor() from public, anon;
grant execute on function public.is_content_editor() to authenticated;

-- Content tables: editors manage them like admins (the admin policies stay as they are).

create policy "Content editors manage events" on public.events
  for all to authenticated
  using ((select public.is_content_editor())) with check ((select public.is_content_editor()));
create policy "Content editors manage announcements" on public.announcements
  for all to authenticated
  using ((select public.is_content_editor())) with check ((select public.is_content_editor()));
create policy "Content editors manage stories" on public.stories
  for all to authenticated
  using ((select public.is_content_editor())) with check ((select public.is_content_editor()));
create policy "Content editors manage tech news" on public.tech_news
  for all to authenticated
  using ((select public.is_content_editor())) with check ((select public.is_content_editor()));
create policy "Content editors manage Instagram posts" on public.instagram_posts
  for all to authenticated
  using ((select public.is_content_editor())) with check ((select public.is_content_editor()));
create policy "Content editors manage videos" on public.youtube_videos
  for all to authenticated
  using ((select public.is_content_editor())) with check ((select public.is_content_editor()));

-- Their images. No update policy: the dashboard always uploads a new file and deletes the old one,
-- so an image can't be swapped in place without its row changing (and the change being logged).

create policy "Content editors read content images" on storage.objects
  for select to authenticated
  using (bucket_id in ('news-images', 'instagram-images', 'video-thumbnails') and (select public.is_content_editor()));
create policy "Content editors upload content images" on storage.objects
  for insert to authenticated
  with check (bucket_id in ('news-images', 'instagram-images', 'video-thumbnails') and (select public.is_content_editor()));
-- Deleting is limited to images no item uses any more: the dashboard removes an old image only
-- after its item has moved off it or been deleted (both logged), so an editor can't break a live
-- item's picture through the storage API without leaving a trace.
create function public.content_image_in_use(bucket text, object_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  with suffix as (select '/storage/v1/object/public/' || bucket || '/' || object_name as s)
  select case bucket
    when 'news-images' then exists (select 1 from public.tech_news t, suffix where right(t.image_url, length(suffix.s)) = suffix.s)
    when 'instagram-images' then exists (select 1 from public.instagram_posts i, suffix where right(i.image_url, length(suffix.s)) = suffix.s)
    when 'video-thumbnails' then exists (select 1 from public.youtube_videos v, suffix where right(v.thumbnail_url, length(suffix.s)) = suffix.s)
    else true
  end;
$$;

revoke execute on function public.content_image_in_use(text, text) from public, anon;
grant execute on function public.content_image_in_use(text, text) to authenticated;

create policy "Content editors delete unused content images" on storage.objects
  for delete to authenticated
  using (
    bucket_id in ('news-images', 'instagram-images', 'video-thumbnails')
    and (select public.is_content_editor())
    and not public.content_image_in_use(bucket_id, name)
  );

-- The log ----------------------------------------------------------------------------------

create table public.content_log (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  -- Kept when the account is removed, so the name and email below still say who it was.
  actor_id uuid references auth.users (id) on delete set null,
  actor_name text,
  actor_email text,
  actor_role text not null check (actor_role in ('admin', 'reviewer')),
  action text not null check (action in ('added', 'edited', 'deleted', 'hidden', 'shown')),
  section text not null,
  item_id uuid,
  item_title text,
  -- A deleted item's full row, so it can be put back by hand.
  deleted_row jsonb
);

-- Read newest first, a page at a time, by id (the primary key's index).

alter table public.content_log enable row level security;
revoke insert, update, delete, truncate on public.content_log from anon, authenticated;

-- Admins read it. Nobody writes it except the trigger below, and nobody edits or deletes it.
create policy "Admins read the content log" on public.content_log
  for select to authenticated
  using ((select public.is_admin()));

-- The name to show for the signed-in staff member: a reviewer's name, else the account's name.
create function public.staff_display_name()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select left(coalesce(
    (select r.name from public.reviewers r where r.user_id = (select auth.uid())),
    (select auth.jwt() -> 'user_metadata' ->> 'full_name'),
    (select auth.jwt() -> 'user_metadata' ->> 'name')
  ), 120);
$$;

revoke execute on function public.staff_display_name() from public, anon, authenticated;

create function public.log_content_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := (select auth.uid());
  row_data jsonb := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
begin
  -- Changes the server makes on its own (no signed-in user) are not staff edits.
  if actor is null then
    return null;
  end if;
  -- An update that changes nothing but the timestamp is not worth a line.
  if tg_op = 'UPDATE' and (to_jsonb(new) - 'updated_at') = (to_jsonb(old) - 'updated_at') then
    return null;
  end if;
  insert into public.content_log (actor_id, actor_name, actor_email, actor_role, action, section, item_id, item_title, deleted_row)
  values (
    actor,
    public.staff_display_name(),
    (select auth.jwt() ->> 'email'),
    case when (select public.is_admin()) then 'admin' else 'reviewer' end,
    case tg_op when 'INSERT' then 'added' when 'UPDATE' then 'edited' else 'deleted' end,
    tg_argv[0],
    (row_data ->> 'id')::uuid,
    left(coalesce(
      nullif(concat_ws(' ', row_data ->> 'title', row_data ->> 'title_emphasis'), ''),
      nullif(row_data ->> 'caption', ''),
      row_data ->> 'url'
    ), 200),
    case when tg_op = 'DELETE' then row_data end
  );
  return null;
end;
$$;

revoke execute on function public.log_content_change() from public, anon, authenticated;

create trigger events_log after insert or update or delete on public.events
  for each row execute function public.log_content_change('Events');
create trigger announcements_log after insert or update or delete on public.announcements
  for each row execute function public.log_content_change('Announcements');
create trigger stories_log after insert or update or delete on public.stories
  for each row execute function public.log_content_change('Stories');
create trigger tech_news_log after insert or update or delete on public.tech_news
  for each row execute function public.log_content_change('Tech news');
create trigger instagram_posts_log after insert or update or delete on public.instagram_posts
  for each row execute function public.log_content_change('Instagram');
create trigger youtube_videos_log after insert or update or delete on public.youtube_videos
  for each row execute function public.log_content_change('Videos');

-- Hiding a Medium post from the reading list. The list lives on site_settings next to the site's
-- links, which stay admin-only, so editors change it only through this function.
create function public.set_medium_post_hidden(post_id text, hidden boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_list text[];
begin
  if not (select public.is_content_editor()) then
    raise exception 'Only content editors can hide Medium posts.' using errcode = '42501';
  end if;
  if hidden is null or post_id is null or post_id !~ '^[0-9a-f]{8,16}$' then
    raise exception 'Not a Medium post id.' using errcode = '22023';
  end if;
  select hidden_medium_posts into current_list from public.site_settings where id for update;
  -- Nothing to do (and nothing to log) when the post is already as asked.
  if current_list is null or (post_id = any (current_list)) = hidden then
    return;
  end if;
  update public.site_settings
  set hidden_medium_posts = case when hidden then current_list || post_id else array_remove(current_list, post_id) end
  where id;
  insert into public.content_log (actor_id, actor_name, actor_email, actor_role, action, section, item_title)
  values (
    (select auth.uid()),
    public.staff_display_name(),
    (select auth.jwt() ->> 'email'),
    case when (select public.is_admin()) then 'admin' else 'reviewer' end,
    case when hidden then 'hidden' else 'shown' end,
    'Stories',
    'Medium post ' || post_id
  );
end;
$$;

revoke execute on function public.set_medium_post_hidden(text, boolean) from public, anon;
grant execute on function public.set_medium_post_hidden(text, boolean) to authenticated;
