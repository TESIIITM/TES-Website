import 'server-only';
import { unstable_cache } from 'next/cache';
import { createPublicClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/env';
import { fallbackContent } from './fallback';
import { withGitHubData } from './github-data';
import { withMediumStories } from './medium-data';
import { toAnnouncement, toContributorsSection, toEvent, toDomain, toInstagramPost, toMember, toRepository, toSiteLinks, toStory, toTechNewsIssue, toYouTubeVideo } from './mappers';
import type { SiteContent, SitePopup } from './types';

/** Instagram posts shown under Gather. */
const INSTAGRAM_POST_LIMIT = 4;
/** Videos shown under Learn. */
const VIDEO_LIMIT = 3;

/** Invalidated by every admin mutation. */
export const SITE_CONTENT_TAG = 'site-content';

/** The site's content plus the Medium posts an admin hid, which only the merge with the feed needs. */
type StoredContent = { content: SiteContent; hiddenMediumPosts: string[] };

/** A short fingerprint of the popup's wording, so an edit shows it again to people who closed it. */
type PopupRow = {
  popup_title: string; popup_body: string; popup_button_label: string; popup_button_href: string;
  starts_on: string | null; ends_on: string | null; min_team_size: number; max_team_size: number; finale_on: string | null;
};
const popupDay = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

function toPopup(row: PopupRow): SitePopup {
  const facts: SitePopup['facts'] = [];
  if (row.starts_on && row.ends_on) facts.push({ icon: 'calendar', text: `Build ${popupDay.format(new Date(row.starts_on))} – ${popupDay.format(new Date(row.ends_on))}` });
  facts.push({ icon: 'people', text: row.min_team_size === row.max_team_size ? `Teams of ${row.min_team_size}` : `Teams of ${row.min_team_size} to ${row.max_team_size}` });
  if (row.finale_on) facts.push({ icon: 'cap', text: `Finale ${popupDay.format(new Date(row.finale_on))}, judged by professors` });
  const words = [row.popup_title, row.popup_body, row.popup_button_label, row.popup_button_href].join('\n');
  let hash = 0;
  for (let index = 0; index < words.length; index++) hash = (Math.imul(31, hash) + words.charCodeAt(index)) | 0;
  return { title: row.popup_title, body: row.popup_body, buttonLabel: row.popup_button_label, href: row.popup_button_href, facts, version: (hash >>> 0).toString(36) };
}

async function fetchSiteContent(): Promise<StoredContent> {
  const supabase = createPublicClient();
  const [settings, members, stories, domains, announcements, events, techNews, instagramPosts, videos, repositories, githubSettings, hackathon] = await Promise.all([
    supabase.from('site_settings').select('*').maybeSingle(),
    supabase.from('members').select('*').eq('is_published', true).order('sort_order').order('name'),
    supabase.from('stories').select('*').eq('is_published', true).order('published_on', { ascending: false }).order('created_at', { ascending: false }),
    supabase.from('domains').select('*').order('sort_order'),
    supabase.from('announcements').select('*').eq('is_published', true).order('published_on', { ascending: false }).order('created_at', { ascending: false }),
    supabase.from('events').select('*').eq('is_published', true).order('starts_on', { ascending: false }).order('created_at', { ascending: false }),
    // Enough rows for the latest week; older weeks are not shown.
    supabase.from('tech_news').select('*').eq('is_published', true).order('week_of', { ascending: false }).order('sort_order').order('created_at').limit(30),
    supabase.from('instagram_posts').select('*').eq('is_published', true).order('posted_on', { ascending: false }).order('created_at', { ascending: false }).limit(INSTAGRAM_POST_LIMIT),
    supabase.from('youtube_videos').select('*').eq('is_published', true).order('published_on', { ascending: false }).order('created_at', { ascending: false }).limit(VIDEO_LIMIT),
    // The featured repository first.
    supabase.from('github_repos').select('*').eq('is_published', true).order('is_featured', { ascending: false }).order('sort_order').order('full_name'),
    supabase.from('github_settings').select('*').maybeSingle(),
    supabase.from('hackathon_settings').select('is_public, site_button_visible, site_button_label, site_button_detail, popup_visible, popup_title, popup_body, popup_button_label, popup_button_href, starts_on, ends_on, min_team_size, max_team_size, finale_on').maybeSingle(),
  ]);

  const failed = [settings, members, stories, domains, announcements, techNews, instagramPosts, videos, repositories, githubSettings, hackathon].find((result) => result.error);
  if (failed?.error) throw new Error(`Could not load site content: ${failed.error.message}`);
  // Events are optional: if their table is missing (say, before its migration is applied) the rest of the site still loads.
  if (events.error) console.error('Events could not be loaded:', events.error.code, events.error.message);

  const content: SiteContent = {
    links: settings.data ? toSiteLinks(settings.data) : fallbackContent.links,
    members: (members.data ?? []).map(toMember),
    stories: (stories.data ?? []).map(toStory),
    domains: (domains.data ?? []).map(toDomain),
    announcements: (announcements.data ?? []).map(toAnnouncement),
    events: events.error ? [] : (events.data ?? []).map(toEvent),
    techNews: toTechNewsIssue(techNews.data ?? []),
    instagramPosts: (instagramPosts.data ?? []).map(toInstagramPost),
    videos: (videos.data ?? []).map(toYouTubeVideo),
    repositories: (repositories.data ?? []).map(toRepository),
    contributors: githubSettings.data ? toContributorsSection(githubSettings.data) : null,
    hackathonButton: hackathon.data?.is_public && hackathon.data.site_button_visible
      ? { label: hackathon.data.site_button_label, detail: hackathon.data.site_button_detail, href: '/hackathon' }
      : null,
    popup: hackathon.data?.is_public && hackathon.data.popup_visible ? toPopup(hackathon.data) : null,
  };
  return { content, hiddenMediumPosts: settings.data?.hidden_medium_posts ?? [] };
}

// The key changed with the cached shape, so an entry written by an older deploy is never read.
const getCachedSiteContent = unstable_cache(fetchSiteContent, ['site-content', 'with-events'], {
  tags: [SITE_CONTENT_TAG],
  revalidate: 3600,
});

/** Content from Supabase with Medium posts and live GitHub numbers, or the bundled content, which never calls either. */
export async function getSiteContent(): Promise<SiteContent> {
  if (!isSupabaseConfigured()) return fallbackContent;
  const { content, hiddenMediumPosts } = await getCachedSiteContent();
  return withGitHubData(await withMediumStories(content, hiddenMediumPosts));
}
