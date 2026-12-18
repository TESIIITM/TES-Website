import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { DeleteButton } from '@/components/admin/delete-button';
import { PageHeader } from '@/components/admin/page-header';
import { requireStaff } from '@/lib/auth';
import type { Tables } from '@/lib/supabase/database.types';
import { createServiceClient } from '@/lib/supabase/server';
import { SLIDES_BUCKET, hackathonStatusLabel } from '@/lib/hackathon/options';
import { yearLabel } from '@/lib/recruitment/options';
import { deleteTeam, saveTeamReview } from '../actions';
import { TeamReviewForm } from '../review-form';

export const metadata: Metadata = { title: 'Hackathon team' };

const EMAIL_NOTE: Record<string, string> = {
  sent: 'confirmation emailed',
  disabled: 'no confirmation email: email is not set up',
  failed: 'confirmation email failed',
  pending: 'confirmation email not sent yet',
};

type TeamRow = Omit<Tables<'hackathon_teams'>, 'edit_token' | 'admin_notes' | 'updated_at'> & {
  admin_notes?: string | null;
  hackathon_members: Omit<Tables<'hackathon_members'>, 'team_id' | 'created_at'>[];
};

const dateTime = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' });

export default async function HackathonTeamPage({ params }: PageProps<'/admin/hackathon/[id]'>) {
  const { id } = await params;
  // Reviewers read teams with the server's key, so their session is confirmed as still open first.
  const { supabase, isAdmin } = await requireStaff();
  if (!isAdmin) await requireStaff({ live: true });
  // Reviewers read through the server and never get the team's edit link or the admins' notes.
  const reader = isAdmin ? supabase : createServiceClient();
  if (!reader) notFound();
  const [{ data: found }, { data: settings, error: settingsError }] = await Promise.all([
    reader
      .from('hackathon_teams')
      .select(`id, name, problem_title, problem, idea, idea_slides_path, idea_slides_name, showcase_agreed_at, community_joined_at, wants_mentor, status, email_status, email_error, created_at${isAdmin ? ', admin_notes' : ''}, hackathon_members(id, name, roll_number, email, year_of_study, phone, github, position)`)
      .eq('id', id)
      .order('position', { referencedTable: 'hackathon_members' })
      .maybeSingle(),
    // Registering asks about the TES community only once a link is set.
    reader.from('hackathon_settings').select('community_url').maybeSingle(),
  ]);
  if (!found) notFound();
  const team = found as unknown as TeamRow;
  // A short-lived link to the private slides, for staff only.
  const slides = team.idea_slides_path ? await reader.storage.from(SLIDES_BUCKET).createSignedUrl(team.idea_slides_path, 600, { download: team.idea_slides_name ?? true }) : null;
  const slidesUrl = slides?.data?.signedUrl ?? null;
  const leader = team.hackathon_members.find((member) => member.position === 0);
  const solo = team.hackathon_members.length === 1;

  return (
    <>
      <PageHeader
        meta={`${hackathonStatusLabel(team.status)} · ${solo ? 'Solo' : `${team.hackathon_members.length} members`}`}
        title={team.name}
        description={<>Registered {dateTime.format(new Date(team.created_at))}{leader && <> · {solo ? 'contact' : 'leader'} <a className="admin-link" href={`mailto:${leader.email}`}>{leader.email}</a>{leader.phone && <> · <a className="admin-link" href={`tel:${leader.phone}`}>{leader.phone}</a></>}</>}{' · '}<span title={team.email_error ?? undefined}>{EMAIL_NOTE[team.email_status ?? 'pending']}</span></>}
        back={{ href: '/admin/hackathon', label: 'Hackathon' }}
      />

      <div className="admin-application">
        <div>
          <section className="admin-panel admin-hack-section" aria-labelledby="members-title">
            <h2 id="members-title">{solo ? 'Participant' : 'Members'}</h2>
            <table className="admin-table admin-hack-members">
              <thead>
                <tr><th scope="col">Name</th><th scope="col">Year</th><th scope="col">Contact</th></tr>
              </thead>
              <tbody>
                {team.hackathon_members.map((member) => (
                  <tr key={member.id}>
                    <td>{member.name}{member.position === 0 && !solo && <span className="admin-hack-leader">Leader</span>}<small>{member.roll_number}</small></td>
                    <td className="admin-nowrap">{yearLabel(member.year_of_study)}</td>
                    <td>
                      <a className="admin-link" href={`mailto:${member.email}`}>{member.email}</a>
                      <small>{member.github ? <a className="admin-link" href={`https://github.com/${member.github}`} target="_blank" rel="noopener noreferrer">github.com/{member.github}</a> : 'No GitHub'}</small>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="admin-panel" aria-labelledby="pitch-title">
            <h2 id="pitch-title">Their pitch</h2>
            <div className="admin-answer">
              <h3><span>01</span>The campus problem</h3>
              <p>{team.problem}</p>
            </div>
            <div className="admin-answer">
              <h3><span>02</span>Their idea</h3>
              {team.idea ? <p>{team.idea}</p> : <p className="admin-muted">In their slides.</p>}
              {slidesUrl && <p><a className="admin-link" href={slidesUrl} target="_blank" rel="noopener noreferrer">Open the slides: {team.idea_slides_name ?? 'slides'} ↗</a></p>}
            </div>
            <div className="admin-answer">
              <h3><span>03</span>Showcase agreement</h3>
              <p>{team.showcase_agreed_at ? `Agreed ${dateTime.format(new Date(team.showcase_agreed_at))} that TES may showcase the project, including in the TES GitHub organisation, and use and build on it further.` : 'Registered before the agreement was asked for.'}</p>
            </div>
            <div className="admin-answer">
              <h3><span>04</span>TES community</h3>
              <p>{team.community_joined_at
                ? `Confirmed ${dateTime.format(new Date(team.community_joined_at))} that ${solo ? 'they have' : 'everyone in the team has'} joined the TES community.`
                : settingsError
                  ? 'Not confirmed.'
                  : settings?.community_url
                    ? 'Not confirmed. The team registered before this was asked.'
                    : <>Not asked. Registering asks for this once the TES community link is set in {isAdmin ? <Link className="admin-link" href="/admin/hackathon/settings">hackathon settings</Link> : 'hackathon settings'}.</>}</p>
            </div>
            <div className="admin-answer">
              <h3><span>05</span>Mentor</h3>
              <p>{team.wants_mentor == null ? 'Not asked. Registered before the form asked about a mentor.' : team.wants_mentor ? (solo ? 'Asked for a mentor.' : 'The team asked for a mentor.') : 'Did not ask for a mentor.'}</p>
            </div>
          </section>
        </div>

        {isAdmin && (
          <aside className="admin-application-side">
            <section className="admin-panel" aria-labelledby="review-title">
              <h2 id="review-title">Review</h2>
              <TeamReviewForm action={saveTeamReview.bind(null, team.id)} status={team.status} notes={team.admin_notes ?? null} />
            </section>
            <section className="admin-panel" aria-labelledby="danger-title">
              <h2 id="danger-title">{solo ? 'Remove the entry' : 'Remove the team'}</h2>
              <p className="admin-muted">For duplicates or spam. {solo ? 'Removes the entry for good.' : 'Removes the team and its members for good.'}</p>
              <DeleteButton action={deleteTeam.bind(null, team.id)} itemName={team.name} label={solo ? 'Delete entry' : 'Delete team'} />
            </section>
          </aside>
        )}
      </div>
    </>
  );
}
