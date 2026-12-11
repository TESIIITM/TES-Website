import type { Metadata } from 'next';
import Link from 'next/link';
import { connection } from 'next/server';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { ShareLink } from '@/components/share-link';
import { hackathonTimeline, isRegistrationOpen, parseJudging, prizeLines, ruleLines, type HackathonSettings } from '@/lib/hackathon/options';
import { loadHackathonSettings } from '@/lib/hackathon/server';
import { ART, type ArtKey } from './art';
import { Countdown } from './countdown';
import { registerTeam } from './actions';
import { QuestionForm } from './question-form';
import { RegistrationForm } from './registration-form';
import { HackFrame } from './topbar';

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

const dayFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
/** One shade of the contribution graph per criterion, strongest first. */
const SHADES = ['var(--gh-heat-4)', 'var(--gh-heat-3)', 'var(--gh-heat-2)', 'var(--gh-blue-fg)', 'var(--gh-faint)', 'var(--gh-heat-1)'];

/** When this request is rendered, for the countdown's first frame. The page is rendered per request. */
function requestTime() {
  return Date.now();
}

function Actions() {
  return (
    <>
      <ShareLink path="/hackathon" label="Share" title="TES Hackathon" />
      <Link className="join-back" href="/"><ArrowLeft size={16} /> Back to the site</Link>
    </>
  );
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

  if (!settings) {
    return (
      <HackFrame actions={<Actions />}>
        <main className="join-main">
          <section className="join-closed">
            <h1>TES Hackathon</h1>
            <p>Details are on their way. Follow TES on Instagram to hear first.</p>
          </section>
        </main>
      </HackFrame>
    );
  }

  const open = isRegistrationOpen(settings);
  const timeline = hackathonTimeline(settings);
  const judging = parseJudging(settings.judging);
  const criteria = 'criteria' in judging ? judging.criteria : [];
  const finale = settings.finale_on ? dayFormat.format(new Date(settings.finale_on)) : null;
  const teamSize = settings.min_team_size === settings.max_team_size ? `${settings.min_team_size}` : `${settings.min_team_size} to ${settings.max_team_size}`;
  const facts = [
    { label: 'Who', value: `Teams of ${teamSize}` },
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
            <p className="hk-lead">{settings.tagline} Build it with your team over the winter vacation, and show it to a panel of professors in January.</p>
            <div className="hk-hero-actions">
              {open && <a className="hk-button hk-button-go" href="#register">Register your team <ArrowRight size={17} aria-hidden="true" /></a>}
              <a className="hk-button hk-button-quiet" href="#rules">Read the rules</a>
            </div>
          </div>
          <div className="hk-hero-side">
            {open && settings.registration_closes_at && <Countdown until={settings.registration_closes_at} label="Registration closes in" serverNow={requestTime()} />}
            {!open && <p className="hk-status">Registration opens soon</p>}
            <dl className="hk-facts">
              {facts.map((fact) => <div key={fact.label}><dt>{fact.label}</dt><dd>{fact.value}</dd></div>)}
            </dl>
          </div>
        </section>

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
            <h2 id="register-title">{open ? 'Register your team' : 'Registration opens soon'}</h2>
            <p>{open ? 'Three short steps. The team leader registers everyone, and your team pass fills in as you go.' : 'We will open registration here once the dates are set. Start talking to your teammates and look for a problem on campus worth solving.'}</p>
          </header>
          {open && <RegistrationForm title={settings.title} minTeamSize={settings.min_team_size} maxTeamSize={settings.max_team_size} finale={finale} action={registerTeam} />}
        </section>

        <div className="hk-chapters">
          <Chapter id="about" art="about" title="About" lead="Why we are running it, and what you can win.">
            <div className="hk-prose">
              {settings.about.split(/\n{2,}/).map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
              <p>Students of ABV-IIITM Gwalior, any year, UG or PG, take part in teams of <span className="hack-nowrap">{teamSize}</span>. Mixed-year and mixed-branch teams are welcome.</p>
            </div>
            <ul className="hk-prizes">
              {prizeLines(settings.prizes).map((prize, index) => (
                <li key={prize}><span className="hk-prize-no" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>{prize}</li>
              ))}
            </ul>
          </Chapter>

          <Chapter id="rules" art="rules" title="Rules" lead="Short, and the same for every team.">
            <ol className="hk-rules">
              {ruleLines(settings.rules).map((rule) => <li key={rule}>{rule}</li>)}
            </ol>
          </Chapter>

          {criteria.length > 0 && (
            <Chapter id="judging" art="judging" title="Judging" lead="TES shortlists teams from their problem and idea. In the finale, each team has 7 minutes to demo, then 5 minutes of questions from the professors.">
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
