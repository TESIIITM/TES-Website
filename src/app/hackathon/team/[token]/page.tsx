import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { ArrowLeft, Lock } from 'lucide-react';
import { hackathonStatusLabel, isRegistrationOpen, problemHeadline } from '@/lib/hackathon/options';
import { loadHackathonSettings } from '@/lib/hackathon/server';
import { TEAM_TOKEN, loadTeamByToken, teamFormValues } from '@/lib/hackathon/teams';
import { yearLabel } from '@/lib/recruitment/options';
import { updateTeam } from '../../actions';
import { RegistrationForm } from '../../registration-form';
import { TeamPass } from '../../team-pass';
import { HackFrame } from '../../topbar';

// A private page: kept out of search engines, and its address is not passed on to other sites.
export const metadata: Metadata = {
  title: 'Your registration — campus/fix',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

const closingFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata' });
const dayFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

export default async function TeamPage({ params }: PageProps<'/hackathon/team/[token]'>) {
  const { token } = await params;
  // A link that cannot be one of ours is turned away before anything else runs.
  if (!TEAM_TOKEN.test(token)) notFound();
  await connection();
  const [team, settings] = await Promise.all([loadTeamByToken(token), loadHackathonSettings()]);
  if (!team || !settings || !settings.is_public) notFound();

  const open = isRegistrationOpen(settings);
  const closesAt = settings.registration_closes_at ? closingFormat.format(new Date(settings.registration_closes_at)) : null;
  const finale = settings.finale_on ? dayFormat.format(new Date(settings.finale_on)) : null;
  const solo = team.hackathon_members.length === 1;
  const members = team.hackathon_members.map((member) => ({ name: member.name, year: member.year_of_study, roll: member.roll_number }));

  return (
    <HackFrame actions={<Link className="join-back" href="/hackathon"><ArrowLeft size={16} /> The hackathon</Link>}>
      <main className="hk-main">
        <p className="hack-private"><Lock size={15} aria-hidden="true" />Private: anyone with this link can change your registration. Keep it to yourself.</p>
        <section className="hk-register hk-team-page" aria-labelledby="team-title">
          <header className="hk-register-head">
            <h1 id="team-title">{team.name}</h1>
            <p>
              {open
                ? `${solo ? (settings.max_team_size > 1 ? 'Change your entry or the problem, or bring in teammates,' : 'Change your entry or the problem') : 'Change your team, the problem or the members'} until registration closes${closesAt ? ` on ${closesAt}` : ''}. Saving checks everything again and emails ${solo ? 'you' : 'the team leader'}.`
                : `Registration has closed, so ${solo ? 'your entry' : 'the team'} can no longer be changed here. ${hackathonStatusLabel(team.status)}. For a change now, ask the organisers from the hackathon page.`}
            </p>
          </header>
          {open ? (
            <RegistrationForm
              title={settings.title}
              minTeamSize={settings.min_team_size}
              maxTeamSize={settings.max_team_size}
              finale={finale}
              communityUrl={settings.community_url}
              action={updateTeam.bind(null, token)}
              edit={{ values: teamFormValues(team), closesAt }}
            />
          ) : (
            <div className="hk-register-grid">
              <dl className="hk-review hk-card">
                <div><dt>Problem</dt><dd>{team.problem_title && <><b>{team.problem_title}</b><br /></>}{team.problem}</dd></div>
                <div><dt>Idea</dt><dd>{team.idea || (team.idea_slides_name ? `In the slides: ${team.idea_slides_name}` : '—')}</dd></div>
                <div>
                  <dt>{solo ? 'You' : 'Members'}</dt>
                  <dd>
                    <ul>
                      {team.hackathon_members.map((member) => (
                        <li key={member.email}><b>{member.name}</b> {[yearLabel(member.year_of_study), member.roll_number, member.email].join(' · ')}</li>
                      ))}
                    </ul>
                  </dd>
                </div>
                {team.wants_mentor != null && <div><dt>Mentor</dt><dd>{team.wants_mentor ? 'Yes, please' : 'No'}</dd></div>}
              </dl>
              <div className="hk-pass-wrap"><TeamPass title={settings.title} teamName={team.name} problemTitle={problemHeadline(team)} members={members} finale={finale} registered /></div>
            </div>
          )}
        </section>
      </main>
    </HackFrame>
  );
}
