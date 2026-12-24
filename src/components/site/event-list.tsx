import type { SiteEvent } from '@/lib/content/types';
import { formatStoryDates } from '@/lib/format';
import { ExternalLink } from './external-link';

/**
 * Events as ruled rows, like the reading list under Learn: the date on the
 * left, then the title, a line about it, when and where, and its link.
 */
export function EventList({ events, headingLevel = 3 }: { events: SiteEvent[]; headingLevel?: 3 | 5 }) {
  const Heading = headingLevel === 3 ? 'h3' : 'h5';
  return (
    <ol className="ruled-rows">
      {events.map((event) => {
        const place = [event.time, event.venue].filter(Boolean).join(', ');
        return (
          <li className="ruled-row" key={event.id}>
            <span className="ruled-row-date">{formatStoryDates(event.startsOn, event.endsOn)}</span>
            <div>
              <Heading>{event.title}</Heading>
              <p>{event.summary}</p>
              {(place || event.link) && (
                <p className="ruled-row-meta">
                  {place}
                  {place && event.link && ' · '}
                  {event.link && <ExternalLink href={event.link.url}>{event.link.label}</ExternalLink>}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
