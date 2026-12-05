import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { DeleteButton } from '@/components/admin/delete-button';
import { PageHeader } from '@/components/admin/page-header';
import { requireAdmin } from '@/lib/auth';
import { yearLabel } from '@/lib/recruitment/options';
import { describeTeams, describeVisibleYears, seesAllTeams } from '@/lib/reviewers';
import { removeReviewer, resetReviewerPassword, saveReviewer } from '../actions';
import { EditReviewerForm, ResetPasswordForm } from '../reviewer-form';

export const metadata: Metadata = { title: 'Reviewer' };

export default async function ReviewerPage({ params }: PageProps<'/admin/team/[id]'>) {
  const { id } = await params;
  const { supabase } = await requireAdmin();
  const { data: reviewer } = await supabase.from('reviewers').select('*').eq('user_id', id).maybeSingle();
  if (!reviewer) notFound();

  return (
    <>
      <PageHeader
        title={reviewer.name}
        meta={`${describeTeams(reviewer.teams)} reviewer · ${yearLabel(reviewer.year_of_study)}`}
        description={<>Signs in as <strong>{reviewer.email}</strong>. Sees applicants {seesAllTeams(reviewer.year_of_study) ? 'for every team' : `for the ${describeTeams(reviewer.teams).toLowerCase()}`} from {describeVisibleYears(reviewer.year_of_study)}.</>}
        back={{ href: '/admin/team', label: 'Team access' }}
      />
      <EditReviewerForm reviewer={reviewer} action={saveReviewer.bind(null, reviewer.user_id)} />

      <section className="admin-panel" aria-labelledby="password-title">
        <h2 id="password-title">Password</h2>
        <ResetPasswordForm action={resetReviewerPassword.bind(null, reviewer.user_id)} email={reviewer.email} />
      </section>

      <div className="admin-danger-zone">
        <DeleteButton action={removeReviewer.bind(null, reviewer.user_id)} itemName={`${reviewer.name}’s access`} label="Remove reviewer" />
        <p className="admin-muted">Deletes their login. They can no longer see any applications. Their past reviews stay.</p>
      </div>
    </>
  );
}
