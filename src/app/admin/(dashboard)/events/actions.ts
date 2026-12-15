'use server';

import { redirect } from 'next/navigation';
import { failed, invalid, readValues, type FormState } from '@/lib/admin/form-state';
import { publishChanges } from '@/lib/admin/publish';
import { requireContentEditor } from '@/lib/auth';
import type { TablesInsert } from '@/lib/supabase/database.types';
import { eventSchema } from '@/lib/validation';

const FIELDS = ['title', 'summary', 'startsOn', 'endsOn', 'time', 'venue', 'linkLabel', 'linkUrl', 'isPublished'] as const;
const LIST = '/admin/events';

export async function saveEvent(id: string | null, _previous: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireContentEditor();
  const values = readValues(formData, FIELDS);
  const parsed = eventSchema.safeParse({ ...values, isPublished: values.isPublished === 'on' });
  if (!parsed.success) return invalid(parsed.error, values);

  const data = parsed.data;
  const row: TablesInsert<'events'> = {
    title: data.title,
    summary: data.summary,
    starts_on: data.startsOn,
    // A one-day event is stored without an end.
    ends_on: data.endsOn === data.startsOn ? null : data.endsOn,
    time_label: data.time,
    venue: data.venue,
    link_label: data.linkLabel,
    link_url: data.linkUrl,
    is_published: data.isPublished,
  };
  const { error } = id
    ? await supabase.from('events').update(row).eq('id', id)
    : await supabase.from('events').insert(row);
  if (error) {
    console.error('Event save failed:', error.code, error.message);
    return failed('The event could not be saved. Try again.', values);
  }

  publishChanges(LIST);
  redirect(LIST);
}

export async function deleteEvent(id: string) {
  const { supabase } = await requireContentEditor();
  await supabase.from('events').delete().eq('id', id);
  publishChanges(LIST);
}
