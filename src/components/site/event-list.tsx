import { ArrowUpRight } from 'lucide-react';
import type { SiteEvent } from '@/lib/content/types';
import { formatEventDates } from '@/lib/format';

/** Events on the timeline used under Gather: when and where, the title, a line about it and its link. */
export function EventList({ events, headingLevel = 3 }: { events: SiteEvent[]; headingLevel?: 3 | 5 }) {
  const Heading = headingLevel === 3 ? 'h3' : 'h5';
  return (
    <ol className="activity-timeline event-timeline">
      {events.map((event) => (
        <li key={event.id}>
          <span className="activity-date">{[formatEventDates(event.startsOn, event.endsOn), event.time, event.venue].filter(Boolean).join(' · ')}</span>
          <Heading>{event.title}</Heading>
          <p>{event.summary}</p>
          {event.link && <a className="event-link" href={event.link.url} target="_blank" rel="noopener noreferrer">{event.link.label} <ArrowUpRight size={15} aria-hidden="true" /></a>}
        </li>
      ))}
    </ol>
  );
}
