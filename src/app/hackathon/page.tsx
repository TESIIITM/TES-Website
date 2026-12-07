import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { connection } from 'next/server';
import { ArrowLeft, CalendarDays, CircleDot, Clock, Globe, Trophy, Users } from 'lucide-react';
import { ShareLink } from '@/components/share-link';
import { describeTeamSize, isRegistrationOpen, prizeLines, type HackathonSettings } from '@/lib/hackathon/options';
import { loadHackathonSettings } from '@/lib/hackathon/server';
import { RegistrationForm } from './registration-form';

const description = 'A TES hackathon for IIITM students: find a real problem on our campus, build a solution with your team, and show what you made.';

export async function generateMetadata(): Promise<Metadata> {
  let name = 'TES Hackathon';
  try {
    name = (await loadHackathonSettings())?.title ?? name;
  } catch {
    // The page itself reports the problem.
  }
  const title = `${name} — The Enigma Society`;
  return {
    title,
    description,
    alternates: { canonical: '/hackathon' },
    openGraph: { title, description, type: 'website', siteName: 'The Enigma Society' },
    twitter: { card: 'summary', title, description },
  };
}

const IST = 'Asia/Kolkata';
const dateFormat = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const closingFormat = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: IST });

/** "26 Dec 2026 – 2 Jan 2027", one date, or null before dates are set. */
function dateRange(settings: HackathonSettings): string | null {
  const start = settings.starts_on && dateFormat.format(new Date(settings.starts_on));
  const end = settings.ends_on && dateFormat.format(new Date(settings.ends_on));
  if (start && end) return start === end ? start : `${start} – ${end}`;
  return start || end || null;
}

export default async function HackathonPage() {
  // Read on every request, so opening or closing registration takes effect at once.
  await connection();
  let settings: HackathonSettings | null = null;
  try {
    settings = await loadHackathonSettings();
  } catch (error) {
    console.error('Hackathon page could not load its settings:', error);
  }
  const open = isRegistrationOpen(settings);
  const dates = settings && dateRange(settings);
  const closesAt = open && settings?.registration_closes_at ? closingFormat.format(new Date(settings.registration_closes_at)) : null;

  return (
    <div className="hack-page">
      <header className="hack-topbar">
        <Link className="brand" href="/" aria-label="The Enigma Society, home">
          <Image className="brand-compass" src="/assets/compass.svg" width={38} height={38} alt="" />
          <Image className="brand-wordmark" src="/assets/enigma-wordmark.png" width={104} height={44} alt="" />
        </Link>
        <div className="hack-topbar-actions">
          <ShareLink path="/hackathon" label="Share" title="TES Hackathon" className="hack-topbar-link" />
          <Link className="hack-topbar-link" href="/"><ArrowLeft size={16} aria-hidden="true" /><span>Back to the site</span></Link>
        </div>
      </header>

      <main className="hack-main" id="hackathon">
        {!settings ? (
          <section className="hack-hero">
            <h1>TES Hackathon</h1>
            <p className="hack-tagline">Details are on their way. Follow TES on Instagram to hear first.</p>
          </section>
        ) : (
          <>
            <section className="hack-hero">
              <span className={`status-chip ${open ? 'is-open' : ''}`}>
                <CircleDot size={14} aria-hidden="true" /> {open ? 'Registration open' : 'Registration opens soon'}
              </span>
              <h1>{settings.title}</h1>
              <p className="hack-tagline">{settings.tagline}</p>
              <ul className="hack-facts" aria-label="At a glance">
                <li><Globe size={16} aria-hidden="true" />{settings.schedule}</li>
                {dates && <li><CalendarDays size={16} aria-hidden="true" />{dates}</li>}
                <li><Users size={16} aria-hidden="true" />{describeTeamSize(settings.min_team_size, settings.max_team_size)}</li>
                {closesAt && <li><Clock size={16} aria-hidden="true" />Register by {closesAt}</li>}
              </ul>
              {open && <a className="hack-cta" href="#register">Register your team</a>}
            </section>

            <div className="hack-layout">
              <div className="hack-details">
                <section aria-labelledby="hack-about">
                  <h2 id="hack-about">Why we are running it</h2>
                  {settings.about.split(/\n{2,}/).map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
                </section>
                <section aria-labelledby="hack-prizes">
                  <h2 id="hack-prizes">What you can win</h2>
                  <ul className="hack-prizes">
                    {prizeLines(settings.prizes).map((prize) => <li key={prize}><Trophy size={16} aria-hidden="true" />{prize}</li>)}
                  </ul>
                </section>
                <section aria-labelledby="hack-who">
                  <h2 id="hack-who">Who can take part</h2>
                  <p>
                    Students of ABV-IIITM Gwalior, in teams of {settings.min_team_size === settings.max_team_size ? settings.min_team_size : `${settings.min_team_size} to ${settings.max_team_size}`}.
                    Every member registers with their college email, and each student can be on one team.
                  </p>
                </section>
              </div>

              <section className="hack-register" id="register" aria-labelledby="hack-register-title">
                <h2 id="hack-register-title">{open ? 'Register your team' : 'Registration opens soon'}</h2>
                {open ? (
                  <RegistrationForm minTeamSize={settings.min_team_size} maxTeamSize={settings.max_team_size} />
                ) : (
                  <p className="hack-closed">
                    We will open registration here once the dates are set. Start talking to your teammates and looking for a problem on campus worth solving.{' '}
                    <a href="https://www.instagram.com/tes_iiitm/" target="_blank" rel="noopener noreferrer">Follow TES on Instagram</a> to hear first.
                  </p>
                )}
              </section>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
