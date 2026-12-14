import Link from 'next/link';
import { ArrowUpRight, CalendarDays, CircleDot, Megaphone } from 'lucide-react';
import { announcementTitle, formatStoryDate, splitEvents } from '@/lib/format';
import type { Announcement, InstagramPost, SiteEvent } from '@/lib/content/types';
import { EventList } from './event-list';
import { InstagramPosts } from './instagram-posts';

/** Announcements after the featured one, listed under it. */
const MAX_EARLIER = 3;
/** Events listed under Gather; /events lists every one. */
const MAX_EVENTS = 3;

type Props = { announcements: Announcement[]; events: SiteEvent[]; today: string; instagramPosts: InstagramPost[]; instagramUrl: string };

export function GatherPanel({ announcements, events, today, instagramPosts, instagramUrl }: Props) {
  const [featured, ...earlier] = announcements;
  const { upcoming, past } = splitEvents(events, today);
  return (
    <div className="gather-panel">
      {featured ? <FeaturedAnnouncement announcement={featured} /> : <NoAnnouncements instagramUrl={instagramUrl} />}
      {earlier.length > 0 && (
        <div className="activity-strip">
          <h4 className="strip-label"><Megaphone size={15} aria-hidden="true" /> Earlier announcements</h4>
          <ol className="ruled-rows">
            {earlier.slice(0, MAX_EARLIER).map((item) => (
              <li className="ruled-row" key={item.id}>
                <span className="ruled-row-date">{formatStoryDate(item.publishedOn)}</span>
                <div>
                  <h5>{announcementTitle(item)}</h5>
                  <p>{item.summary}</p>
                  {item.primaryAction && <p className="ruled-row-meta"><a href={item.primaryAction.url} target="_blank" rel="noopener noreferrer">{item.primaryAction.label}</a></p>}
                </div>
              </li>
            ))}
          </ol>
        </div>
      )}
      {events.length > 0 && (
        <div className="activity-strip">
          <h4 className="strip-label"><CalendarDays size={15} aria-hidden="true" /> {upcoming.length > 0 ? 'Coming up' : 'Recent events'}</h4>
          <EventList events={(upcoming.length > 0 ? upcoming : past).slice(0, MAX_EVENTS)} headingLevel={5} />
          <div className="gather-events-foot"><Link href="/events">See all events</Link></div>
        </div>
      )}
      {instagramPosts.length > 0 && <InstagramPosts posts={instagramPosts} instagramUrl={instagramUrl} />}
    </div>
  );
}

function FeaturedAnnouncement({ announcement }: { announcement: Announcement }) {
  const { label, title, titleEmphasis, summary, details, primaryAction, secondaryAction } = announcement;
  return (
    <div className="event-details">
      <div className="event-status"><span className="status-chip is-open"><CircleDot size={14} aria-hidden="true" /> Open</span><span>{label}</span></div>
      <h3>{title}{titleEmphasis && <><br /><em>{titleEmphasis}</em></>}</h3>
      <p>{summary}</p>
      {details && <details><summary>How it works <span>＋</span></summary><p>{details}</p></details>}
      {(primaryAction || secondaryAction) && (
        <div className="event-actions">
          {primaryAction && <a className="pill-button pill-primary" href={primaryAction.url} target="_blank" rel="noopener noreferrer">{primaryAction.label} <ArrowUpRight size={18} /></a>}
          {secondaryAction && <a className="pill-button" href={secondaryAction.url} target="_blank" rel="noopener noreferrer">{secondaryAction.label} <ArrowUpRight size={16} /></a>}
        </div>
      )}
    </div>
  );
}

function NoAnnouncements({ instagramUrl }: { instagramUrl: string }) {
  return (
    <div className="event-details">
      <div className="event-status"><span className="status-chip">Nothing open</span><span>Announcements</span></div>
      <h3>Stay<br /><em>tuned.</em></h3>
      <p>There is nothing open right now. Follow the society for the next event, workshop, or call for writers.</p>
      <div className="event-actions">
        <a className="pill-button" href={instagramUrl} target="_blank" rel="noopener noreferrer">Follow on Instagram <ArrowUpRight size={16} /></a>
      </div>
    </div>
  );
}
