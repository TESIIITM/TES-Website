import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { DeleteButton } from '@/components/admin/delete-button';
import { PageHeader } from '@/components/admin/page-header';
import { requireAdmin } from '@/lib/auth';
import { hackathonStatusLabel } from '@/lib/hackathon/options';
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

const dateTime = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' });

export default async function HackathonTeamPage({ params }: PageProps<'/admin/hackathon/[id]'>) {
  const { id } = await params;
  const { supabase } = await requireAdmin();
  const { data: team } = await supabase
    .from('hackathon_teams')
    .select('*, hackathon_members(*)')
    .eq('id', id)
    .order('position', { referencedTable: 'hackathon_members' })
    .maybeSingle();
  if (!team) notFound();
  const leader = team.hackathon_members.find((member) => member.position === 0);

  return (
    <>
      <PageHeader
        meta={`${hackathonStatusLabel(team.status)} · ${team.hackathon_members.length} members`}
        title={team.name}
        description={<>Registered {dateTime.format(new Date(team.created_at))}{leader && <> · leader <a className="admin-link" href={`mailto:${leader.email}`}>{leader.email}</a>{leader.phone && <> · <a className="admin-link" href={`tel:${leader.phone}`}>{leader.phone}</a></>}</>}{' · '}<span title={team.email_error ?? undefined}>{EMAIL_NOTE[team.email_status ?? 'pending']}</span></>}
        back={{ href: '/admin/hackathon', label: 'Hackathon' }}
      />

      <div className="admin-application">
        <div>
          <section className="admin-panel admin-hack-section" aria-labelledby="members-title">
            <h2 id="members-title">Members</h2>
            <table className="admin-table admin-hack-members">
              <thead>
                <tr><th scope="col">Name</th><th scope="col">Roll number</th><th scope="col">Year</th><th scope="col">Email</th><th scope="col">GitHub</th></tr>
              </thead>
              <tbody>
                {team.hackathon_members.map((member) => (
                  <tr key={member.id}>
                    <td>{member.name}{member.position === 0 && <span className="admin-hack-leader">Leader</span>}</td>
                    <td className="admin-nowrap">{member.roll_number}</td>
                    <td className="admin-nowrap">{yearLabel(member.year_of_study)}</td>
                    <td><a className="admin-link" href={`mailto:${member.email}`}>{member.email}</a></td>
                    <td>{member.github ? <a className="admin-link" href={`https://github.com/${member.github}`} target="_blank" rel="noopener noreferrer">{member.github}</a> : <span className="admin-muted">—</span>}</td>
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
              <p>{team.idea}</p>
            </div>
          </section>
        </div>

        <aside className="admin-application-side">
          <section className="admin-panel" aria-labelledby="review-title">
            <h2 id="review-title">Review</h2>
            <TeamReviewForm action={saveTeamReview.bind(null, team.id)} status={team.status} notes={team.admin_notes} />
          </section>
          <section className="admin-panel" aria-labelledby="danger-title">
            <h2 id="danger-title">Remove the team</h2>
            <p className="admin-muted">For duplicates or spam. Removes the team and its members for good.</p>
            <DeleteButton action={deleteTeam.bind(null, team.id)} itemName={team.name} label="Delete team" />
          </section>
        </aside>
      </div>
    </>
  );
}
