import type { Metadata } from 'next';
import Link from 'next/link';
import { DeleteButton } from '@/components/admin/delete-button';
import { EmptyState, PageHeader } from '@/components/admin/page-header';
import { requireContentEditor } from '@/lib/auth';
import { formatEventDates, indiaToday } from '@/lib/format';
import { deleteEvent } from './actions';

export const metadata: Metadata = { title: 'Events' };

export default async function EventsPage() {
  const { supabase } = await requireContentEditor();
  const { data: events, error } = await supabase.from('events').select('*').order('starts_on', { ascending: false }).order('created_at', { ascending: false });
  if (error) throw error;
  const today = indiaToday();

  return (
    <>
      <PageHeader
        title="Events"
        description="Every event, past and coming up, is listed on the Events page of the site. The next ones also show under Gather."
        action={{ href: '/admin/events/new', label: 'Add event' }}
      />
      {events.length === 0 ? (
        <EmptyState>No events yet. <Link href="/admin/events/new">Add the first event</Link>.</EmptyState>
      ) : (
        <table className="admin-table">
          <thead><tr><th scope="col">Event</th><th scope="col">Date</th><th scope="col">Status</th><th scope="col"><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>
            {events.map((item) => {
              const over = (item.ends_on ?? item.starts_on) < today;
              return (
                <tr key={item.id}>
                  <td><Link href={`/admin/events/${item.id}`}>{item.title}</Link>{item.venue && <small>{item.venue}</small>}</td>
                  <td className="admin-nowrap">{formatEventDates(item.starts_on, item.ends_on)}</td>
                  <td>
                    <span className="admin-status" data-published={item.is_published}>
                      {!item.is_published ? 'Draft' : over ? 'Past' : 'Coming up'}
                    </span>
                  </td>
                  <td className="admin-row-actions">
                    <Link className="admin-link" href={`/admin/events/${item.id}`}>Edit</Link>
                    <DeleteButton action={deleteEvent.bind(null, item.id)} itemName={item.title} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </>
  );
}
