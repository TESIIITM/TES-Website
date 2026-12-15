import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/admin/page-header';
import { requireContentEditor } from '@/lib/auth';
import { saveEvent } from '../actions';
import { EventForm } from '../event-form';

export const metadata: Metadata = { title: 'Edit event' };

export default async function EditEventPage({ params }: PageProps<'/admin/events/[id]'>) {
  const { id } = await params;
  const { supabase } = await requireContentEditor();
  const { data: event } = await supabase.from('events').select('*').eq('id', id).maybeSingle();
  if (!event) notFound();

  return (
    <>
      <PageHeader title={event.title} back={{ href: '/admin/events', label: 'Events' }} />
      <EventForm event={event} action={saveEvent.bind(null, event.id)} />
    </>
  );
}
