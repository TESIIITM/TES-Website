import type { Metadata } from 'next';
import Link from 'next/link';
import { EmptyState, PageHeader } from '@/components/admin/page-header';
import { requireAdmin } from '@/lib/auth';

export const metadata: Metadata = { title: 'Activity' };

/** Lines per page. One more is read to know whether there is an older page. */
const PAGE_SIZE = 50;

const when = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata' });

const ACTIONS: Record<string, string> = { added: 'Added', edited: 'Edited', deleted: 'Deleted', hidden: 'Hid', shown: 'Showed again' };

/**
 * Who added, edited or deleted site content, newest first. Written by the database on every change
 * made by a signed-in account (the dashboard or the API), and nobody can edit or remove a line.
 * Changes made in the SQL Editor or with the secret key are not staff edits and are not recorded.
 */
export default async function ActivityPage({ searchParams }: PageProps<'/admin/activity'>) {
  const { supabase } = await requireAdmin();
  const { before } = await searchParams;
  const cursor = typeof before === 'string' && /^\d{1,18}$/.test(before) ? before : null;

  let query = supabase.from('content_log').select('id, created_at, actor_name, actor_email, actor_role, action, section, item_title').order('id', { ascending: false }).limit(PAGE_SIZE + 1);
  if (cursor) query = query.lt('id', cursor);
  const { data, error } = await query;
  if (error) throw error;
  const rows = data.slice(0, PAGE_SIZE);
  const older = data.length > PAGE_SIZE ? rows[rows.length - 1].id : null;

  return (
    <>
      <PageHeader
        title="Activity"
        description="Who added, edited or deleted events, announcements, stories, tech news, Instagram posts and videos. Admins and technical team reviewers can make these changes; every change they make is recorded here."
        back={cursor ? { href: '/admin/activity', label: 'Latest' } : undefined}
      />
      {rows.length === 0 ? (
        <EmptyState>{cursor ? 'Nothing older.' : 'No changes recorded yet. They appear here as soon as someone saves or deletes something.'}</EmptyState>
      ) : (
        <table className="admin-table">
          <thead><tr><th scope="col">When</th><th scope="col">Who</th><th scope="col">Change</th><th scope="col">Section</th></tr></thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td className="admin-nowrap">{when.format(new Date(row.created_at))}</td>
                <td className="admin-activity-wrap">{row.actor_name ?? row.actor_email ?? 'Removed account'}<small>{row.actor_role === 'admin' ? 'Admin' : 'Reviewer'}{row.actor_name && row.actor_email ? ` · ${row.actor_email}` : ''}</small></td>
                <td className="admin-activity-wrap">{ACTIONS[row.action] ?? row.action} {row.item_title ? <q>{row.item_title}</q> : 'an item'}</td>
                <td>{row.section}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {older && <p className="admin-pager"><Link className="admin-link" href={`/admin/activity?before=${older}`}>Older changes</Link></p>}
    </>
  );
}
