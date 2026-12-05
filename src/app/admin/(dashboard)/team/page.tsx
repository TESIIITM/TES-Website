import type { Metadata } from 'next';
import Link from 'next/link';
import { EmptyState, PageHeader } from '@/components/admin/page-header';
import { requireAdmin } from '@/lib/auth';
import { formatDate } from '@/lib/format';
import { yearLabel } from '@/lib/recruitment/options';
import { describeTeams, describeVisibleYears, seesAllTeams } from '@/lib/reviewers';
import { getSupabaseSecretKey } from '@/lib/supabase/env';
import { addReviewer } from './actions';
import { AddReviewerForm } from './reviewer-form';

export const metadata: Metadata = { title: 'Team access' };

export default async function TeamPage() {
  const { supabase } = await requireAdmin();
  const { data: reviewers, error } = await supabase.from('reviewers').select('*').order('year_of_study', { ascending: false }).order('name');
  if (error) throw error;

  return (
    <>
      <PageHeader
        title="Team access"
        description="Logins for team members who help review applications. Each reviewer sees only applicants junior to them, and nothing else in the dashboard. 2nd years see applicants for their own teams; 3rd years and up see every team."
      />

      {!getSupabaseSecretKey() && (
        <div className="admin-notice">
          <p><strong>Reviewers cannot be added yet.</strong> Set <code>SUPABASE_SECRET_KEY</code> on the server as described in the README.</p>
        </div>
      )}

      <section className="admin-panel" aria-labelledby="reviewers-title">
        <h2 id="reviewers-title">Reviewers</h2>
        {reviewers.length === 0 ? (
          <EmptyState>No reviewers yet. Add the first one below.</EmptyState>
        ) : (
          <table className="admin-table">
            <thead><tr><th scope="col">Reviewer</th><th scope="col">Teams</th><th scope="col">Sees applicants from</th><th scope="col">Added</th><th scope="col"><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>
              {reviewers.map((reviewer) => (
                <tr key={reviewer.user_id}>
                  <td><Link href={`/admin/team/${reviewer.user_id}`}>{reviewer.name}</Link><small>{reviewer.email}</small></td>
                  <td>{describeTeams(reviewer.teams)}<small>{yearLabel(reviewer.year_of_study)}</small></td>
                  <td>{describeVisibleYears(reviewer.year_of_study)}<small>{seesAllTeams(reviewer.year_of_study) ? 'Every team' : 'Their teams only'}</small></td>
                  <td className="admin-nowrap">{formatDate(reviewer.created_at)}</td>
                  <td className="admin-row-actions"><Link className="admin-link" href={`/admin/team/${reviewer.user_id}`}>Manage</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="admin-panel" aria-labelledby="add-title">
        <h2 id="add-title">Add a reviewer</h2>
        <AddReviewerForm action={addReviewer} />
      </section>
    </>
  );
}
