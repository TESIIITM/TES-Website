'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { failed, invalid, readValues, type FormState } from '@/lib/admin/form-state';
import { requireAdmin } from '@/lib/auth';
import { hackathonReviewSchema, hackathonSettingsSchema } from '@/lib/hackathon/validation';

const LIST = '/admin/hackathon';
const SETTINGS_FIELDS = ['isOpen', 'title', 'tagline', 'about', 'schedule', 'startsOn', 'endsOn', 'registrationClosesAt', 'minTeamSize', 'maxTeamSize', 'prizes'] as const;

export async function saveHackathonSettings(_previous: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireAdmin();
  const values = readValues(formData, SETTINGS_FIELDS);
  const parsed = hackathonSettingsSchema.safeParse({ ...values, isOpen: values.isOpen === 'on' });
  if (!parsed.success) return invalid(parsed.error, values);

  const data = parsed.data;
  const { data: updated, error } = await supabase.from('hackathon_settings').update({
    is_open: data.isOpen,
    title: data.title,
    tagline: data.tagline,
    about: data.about,
    schedule: data.schedule,
    starts_on: data.startsOn,
    ends_on: data.endsOn,
    registration_closes_at: data.registrationClosesAt,
    min_team_size: data.minTeamSize,
    max_team_size: data.maxTeamSize,
    prizes: data.prizes,
  }).eq('id', true).select('id');
  if (error || !updated?.length) {
    if (error) console.error('Hackathon settings save failed:', error.code, error.message);
    return failed('The settings could not be saved. Try again.', values);
  }

  revalidatePath(LIST);
  revalidatePath('/hackathon');
  return { status: 'saved', message: data.isOpen ? 'Saved. The page at /hackathon shows the new details.' : 'Saved. Registration stays closed until you turn it on.', values };
}

export async function saveTeamReview(id: string, _previous: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireAdmin();
  const values = readValues(formData, ['status', 'adminNotes']);
  const parsed = hackathonReviewSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);

  const { data: updated, error } = await supabase.from('hackathon_teams')
    .update({ status: parsed.data.status, admin_notes: parsed.data.adminNotes })
    .eq('id', id).select('id');
  if (error || !updated?.length) {
    if (error) console.error('Hackathon review save failed:', error.code, error.message);
    return failed('The review could not be saved. Try again.', values);
  }
  revalidatePath(LIST);
  revalidatePath(`${LIST}/${id}`);
  return { status: 'saved', message: 'Saved.', values };
}

/** Removes one team and, through the foreign key, its members. */
export async function deleteTeam(id: string) {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.from('hackathon_teams').delete().eq('id', id);
  if (error) {
    console.error('Hackathon team delete failed:', error.code, error.message);
    return;
  }
  revalidatePath(LIST);
  redirect(LIST);
}
