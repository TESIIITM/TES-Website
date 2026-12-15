import type { Metadata } from 'next';
import { PageHeader } from '@/components/admin/page-header';
import { requireContentEditor } from '@/lib/auth';
import { saveEvent } from '../actions';
import { EventForm } from '../event-form';

export const metadata: Metadata = { title: 'Add event' };

export default async function NewEventPage() {
  await requireContentEditor();
  return (
    <>
      <PageHeader title="Add event" back={{ href: '/admin/events', label: 'Events' }} />
      <EventForm action={saveEvent.bind(null, null)} />
    </>
  );
}
