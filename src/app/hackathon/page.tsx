import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { ShareLink } from '@/components/share-link';
import { HACKATHON_NAME, describeTeamSize, hackathonTimeline, isRegistrationOpen, opensLater, parseJudging, prizeLines, ruleLines, soloAllowed, type HackathonSettings } from '@/lib/hackathon/options';
import { loadHackathonSettings } from '@/lib/hackathon/server';
import { ART, PrizeArt, type ArtKey } from './art';
import { Countdown } from './countdown';
import { registerTeam } from './actions';
import { QuestionForm } from './question-form';
import { RegistrationForm } from './registration-form';
import { HackFrame } from './topbar';

const OG_IMAGE = '/assets/hackathon/og.jpg';
const description = 'campus/fix, a TES hackathon for IIITM students: find a real problem on our campus, build a solution on your own or with a team, and show what you made.';

export async function generateMetadata(): Promise<Metadata> {
  let name = HACKATHON_NAME;
  try {
    name = (await loadHackathonSettings())?.title ?? name;
  } catch {
    // The page itself reports the problem.
  }
  // The tab title gets the society's name from the root layout's template; link previews do not.
  const title = `${name} — The Enigma Society`;
  return {
    title: name,
    description,
    alternates: { canonical: '/hackathon' },
    // The campus/fix banner, so shared links show it on WhatsApp, LinkedIn and X.
    openGraph: { title, description, type: 'website', siteName: 'The Enigma Society', images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: 'campus/fix, a TES hackathon at ABV-IIITM Gwalior' }] },
    twitter: { card: 'summary_large_image', title, description, images: [OG_IMAGE] },
  };
}

const dayFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const openingFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata' });
/** One shade of the contribution graph per criterion, strongest first. */
const SHADES = ['var(--gh-heat-4)', 'var(--gh-heat-3)', 'var(--gh-heat-2)', 'var(--gh-blue-fg)', 'var(--gh-faint)', 'var(--gh-heat-1)'];

/** When this request is rendered, for the countdown's first frame. The page is rendered per request. */
function requestTime() {
  return Date.now();
}

function Actions() {
  return (
    <>
      <ShareLink path="/hackathon" label="Share" title={HACKATHON_NAME} />
      <Link className="join-back" href="/"><ArrowLeft size={16} /> Back to the site</Link>
    </>
  );
}

/** Who can take part, for the About section. */
function teamSizeLine(min: number, max: number) {
  const intro = 'Students of ABV-IIITM Gwalior, any year, UG or PG, take part';
  if (min === max) return min === 1 ? `${intro} on their own.` : `${intro} in teams of ${min}. Mixed-year and mixed-branch teams are welcome.`;
  if (min === 1) return `${intro} on their own or in teams of up to ${max}. Mixed-year and mixed-branch teams are welcome.`;
  return `${intro} in teams of ${min} to ${max}. Mixed-year and mixed-branch teams are welcome.`;
}

/** A reading section: its title and drawing on the left, the content on the right. */
function Chapter({ id, art, title, lead, children }: { id: string; art: ArtKey; title: string; lead?: string; children: ReactNode }) {
  return (
    <section className="hk-chapter" id={id} aria-labelledby={`${id}-title`}>
      <header className="hk-chapter-head">
        <span className="hk-chapter-art">{ART[art]}</span>
        <h2 id={`${id}-title`}>{title}</h2>
        {lead && <p>{lead}</p>}
      </header>
      <div className="hk-chapter-body">{children}</div>
    </section>
  );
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

  // Hidden from the site by an admin: as if the page did not exist.
  if (settings && !settings.is_public) notFound();
  if (!settings) {
    return (
      <HackFrame actions={<Actions />}>
        <main className="join-main">
          <section className="join-closed">
            <h1>{HACKATHON_NAME}</h1>
            <p>Details are on their way. Follow TES on Instagram to hear first.</p>
          </section>
        </main>
      </HackFrame>
    );
  }

  const open = isRegistrationOpen(settings);
  // Turned on, but waiting for its opening time: the page counts down to it.
  const waiting = opensLater(settings) && settings.registration_opens_at ? settings.registration_opens_at : null;
  const opensOn = waiting ? openingFormat.format(new Date(waiting)) : null;
  const timeline = hackathonTimeline(settings);
  const judging = parseJudging(settings.judging);
  const criteria = 'criteria' in judging ? judging.criteria : [];
  const finale = settings.finale_on ? dayFormat.format(new Date(settings.finale_on)) : null;
  const solo = soloAllowed(settings.min_team_size);
  // Solo is the only way in: no talk of teams at all.
  const onlySolo = solo && settings.max_team_size <= 1;
  const howToEnter = onlySolo ? 'on your own' : solo ? 'on your own or with a team' : 'with your team';
  const facts = [
    { label: 'Who', value: describeTeamSize(settings.min_team_size, settings.max_team_size) },
    { label: 'Where', value: settings.schedule.replace(/\.$/, '') },
    { label: 'Judged by', value: 'A panel of professors' },
  ];
  // How far along the journey line is filled: up to the milestone to watch.
  const reached = Math.max(0, timeline.findIndex((step) => step.state === 'now'));
  const filled = timeline.length > 1 ? (timeline.every((step) => step.state === 'done') ? 100 : (reached / (timeline.length - 1)) * 100) : 0;

  return (
    <HackFrame actions={<Actions />}>
      <main className="hk-main" id="hackathon">
        <section className="hk-hero" aria-labelledby="hk-title">
          <div className="hk-hero-copy">
            <h1 id="hk-title">{settings.title}</h1>
            <p className="hk-lead">{settings.tagline} Build it {howToEnter} over the winter vacation, and show it to a panel of professors in January.</p>
            <div className="hk-hero-actions">
              {open && <a className="hk-button hk-button-go" href="#register">{solo ? 'Register now' : 'Register your team'} <ArrowRight size={17} aria-hidden="true" /></a>}
              <a className="hk-button hk-button-quiet" href="#rules">Read the rules</a>
            </div>
          </div>
          <div className="hk-hero-side">
            {open && settings.registration_closes_at && <Countdown until={settings.registration_closes_at} label="Registration closes in" serverNow={requestTime()} />}
            {waiting && <Countdown until={waiting} label="Registration opens in" serverNow={requestTime()} />}
            {!open && !waiting && <p className="hk-status">Registration opens soon</p>}
            <dl className="hk-facts">
              {facts.map((fact) => <div key={fact.label}><dt>{fact.label}</dt><dd>{fact.value}</dd></div>)}
            </dl>
          </div>
        </section>

        <figure className="hk-banner">
          <Image src="/assets/hackathon/campus-map.webp" width={1800} height={661} sizes="(max-width: 1280px) 90vw, 1152px" priority
            alt="A line drawing of a college campus, with a dotted path of stops running between its buildings" />
        </figure>

        {timeline.length > 0 && (
          <section className="hk-journey" aria-label="Timeline">
            <div className="hk-journey-line" aria-hidden="true"><span style={{ width: `${filled}%` }} /></div>
            <ol>
              {timeline.map((step) => (
                <li key={step.key} data-state={step.state}>
                  <span className="hk-journey-dot" aria-hidden="true" />
                  <p className="hk-journey-when">{step.when}</p>
                  <p className="hk-journey-title">{step.title}{step.state === 'now' && <span>{step.live ? ' · now' : ' · next'}</span>}</p>
                  <p className="hk-journey-detail">{step.detail}</p>
                </li>
              ))}
            </ol>
          </section>
        )}

        <section className="hk-register" id="register" aria-labelledby="register-title">
          <header className="hk-register-head">
            <h2 id="register-title">{open ? (solo ? 'Register' : 'Register your team') : opensOn ? `Registration opens ${opensOn}` : 'Registration opens soon'}</h2>
            <p>{open
              ? onlySolo ? 'Three short steps, and your pass fills in as you go.' : solo ? 'Three short steps, on your own or as a team. In a team, the leader registers everyone. Your pass fills in as you go.' : 'Three short steps. The team leader registers everyone, and your team pass fills in as you go.'
              : `${opensOn ? 'The form appears here when registration opens. Until then,' : 'We will open registration here once the dates are set. Until then,'} ${onlySolo ? 'pick a problem on campus worth solving.' : solo ? 'pick a problem on campus worth solving, and teammates if you want them.' : 'find your teammates and a problem on campus worth solving.'}`}</p>
          </header>
          {open && <RegistrationForm title={settings.title} minTeamSize={settings.min_team_size} maxTeamSize={settings.max_team_size} finale={finale} communityUrl={settings.community_url} action={registerTeam} />}
        </section>

        <div className="hk-chapters">
          <Chapter id="about" art="about" title="About" lead="Why we are running it, and what you can win.">
            <div className="hk-prose">
              {settings.about.split(/\n{2,}/).map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
              <p>{teamSizeLine(settings.min_team_size, settings.max_team_size)}</p>
            </div>
            <ul className="hk-prizes">
              {prizeLines(settings.prizes).map((prize, index) => (
                <li key={prize}>
                  <span className="hk-prize-top"><PrizeArt text={prize} /><span className="hk-prize-no" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span></span>
                  {prize}
                </li>
              ))}
            </ul>
          </Chapter>

          <Chapter id="rules" art="rules" title="Rules" lead={onlySolo ? 'Short, and the same for everyone.' : solo ? 'Short, and the same for everyone, solo or in a team.' : 'Short, and the same for every team.'}>
            <ol className="hk-rules">
              {ruleLines(settings.rules).map((rule) => <li key={rule}>{rule}</li>)}
            </ol>
          </Chapter>

          {criteria.length > 0 && (
            <Chapter id="judging" art="judging" title="Judging" lead={solo ? `TES draws up the shortlist from each problem and idea. In the finale, each ${onlySolo ? 'entrant' : 'entry, solo or team,'} has 7 minutes to demo, then 5 minutes of questions from the professors.` : 'TES shortlists teams from their problem and idea. In the finale, each team has 7 minutes to demo, then 5 minutes of questions from the professors.'}>
              <div className="hk-scorebar" role="img" aria-label={criteria.map((criterion) => `${criterion.name} ${criterion.weight}%`).join(', ')}>
                {criteria.map((criterion, index) => <span key={criterion.name} style={{ flexGrow: criterion.weight, background: SHADES.at(index % SHADES.length) }} />)}
              </div>
              <ul className="hk-criteria">
                {criteria.map((criterion, index) => (
                  <li key={criterion.name}>
                    <span className="hk-criterion-weight"><i style={{ background: SHADES.at(index % SHADES.length) }} aria-hidden="true" />{criterion.weight}%</span>
                    <b>{criterion.name}</b>
                    <p>{criterion.detail}</p>
                  </li>
                ))}
              </ul>
            </Chapter>
          )}

          <Chapter id="questions" art="questions" title="Questions" lead="Ask the organisers anything. Only you and the TES admins can read it, and the reply comes to your college email.">
            <div className="hk-ask">
              <QuestionForm />
            </div>
          </Chapter>
        </div>
      </main>
    </HackFrame>
  );
}
