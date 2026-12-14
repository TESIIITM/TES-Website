import type { SiteEvent } from '@/lib/content/types';
import { formatEventDates } from '@/lib/format';

/**
 * Events as ruled rows, like the reading list under Learn: the date on the
 * left, then the title, a line about it, when and where, and its link.
 */
export function EventList({ events, headingLevel = 3 }: { events: SiteEvent[]; headingLevel?: 3 | 5 }) {
  const Heading = headingLevel === 3 ? 'h3' : 'h5';
  return (
    <ol className="event-rows">
      {events.map((event) => {
        const place = [event.time, event.venue].filter(Boolean).join(', ');
        return (
          <li className="event-row" key={event.id}>
            <span className="event-row-date">{formatEventDates(event.startsOn, event.endsOn)}</span>
            <div>
              <Heading>{event.title}</Heading>
              <p>{event.summary}</p>
              {(place || event.link) && (
                <p className="event-row-meta">
                  {place}
                  {place && event.link && ' · '}
                  {event.link && <a href={event.link.url} target="_blank" rel="noopener noreferrer">{event.link.label}</a>}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
