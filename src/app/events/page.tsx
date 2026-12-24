import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { connection } from 'next/server';
import { EventList } from '@/components/site/event-list';
import { ExternalLink } from '@/components/site/external-link';
import { getSiteContent } from '@/lib/content/queries';
import { indiaToday, splitEvents } from '@/lib/format';

const description = 'Every event of The Enigma Society at ABV-IIITM Gwalior: what is coming up, and everything we have run so far.';

export const metadata: Metadata = {
  title: 'Events',
  description,
  alternates: { canonical: '/events' },
  openGraph: { title: 'Events — The Enigma Society', description, type: 'website', siteName: 'The Enigma Society' },
};

export default async function EventsPage() {
  // Rendered per request, so an event moves to Past the day after it ends.
  await connection();
  const content = await getSiteContent();
  const { upcoming, past } = splitEvents(content.events, indiaToday());

  return (
    <div className="events-page">
      <header className="events-top">
        <Link className="brand" href="/" aria-label="The Enigma Society, home">
          <Image className="brand-compass" src="/assets/compass.svg" width={43} height={43} alt="" loading="eager" />
          <Image className="brand-wordmark" src="/assets/enigma-wordmark.png" width={116} height={49} alt="" loading="eager" />
        </Link>
        <Link className="events-back" href="/#gather">Back to the site</Link>
      </header>
      <main className="events-main">
        <h1>Events</h1>
        <p className="events-lede">Talks, workshops and contests run by the society.</p>

        <section className="events-group" aria-labelledby="events-upcoming">
          <h2 id="events-upcoming">Coming up</h2>
          {upcoming.length > 0 ? <EventList events={upcoming} /> : (
            <p className="events-empty">
              Nothing is scheduled right now. The next event is announced on Instagram first.{' '}
              <ExternalLink href={content.links.instagram}>Follow TES on Instagram</ExternalLink>
            </p>
          )}
        </section>

        {past.length > 0 && (
          <section className="events-group" aria-labelledby="events-past">
            <h2 id="events-past">Past events</h2>
            <EventList events={past} />
          </section>
        )}
      </main>
    </div>
  );
}
