'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { failed, invalid, readList, readValues, type FormState } from '@/lib/admin/form-state';
import { requireAdmin } from '@/lib/auth';
import { temporaryPassword } from '@/lib/reviewers';
import { createServiceClient } from '@/lib/supabase/server';
import { newReviewerSchema, reviewerSchema } from '@/lib/validation';

const LIST = '/admin/team';
const NO_KEY = 'Accounts cannot be created yet. Set SUPABASE_SECRET_KEY on the server as described in the README.';

/**
 * Creates a confirmed account with a temporary password and makes it a
 * reviewer. The password is returned once for the admin to pass on; only its
 * hash is stored. The reviewer changes it under Password after signing in.
 */
export async function addReviewer(_previous: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireAdmin({ live: true });
  const values = { ...readValues(formData, ['name', 'email', 'yearOfStudy']), teams: readList(formData, 'teams') };
  const parsed = newReviewerSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);
  const service = createServiceClient();
  if (!service) return failed(NO_KEY, values);

  const { name, email, teams, yearOfStudy } = parsed.data;
  const password = temporaryPassword();
  const { data, error } = await service.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { name } });
  if (error || !data.user) {
    if (error?.code === 'email_exists') return failed('This email already has an account. Remove it first, or use another email.', values, 'email');
    console.error('Reviewer account creation failed:', error?.code, error?.message);
    return failed('The account could not be created. Try again.', values);
  }

  const { error: insertError } = await supabase.from('reviewers').insert({ user_id: data.user.id, name, email, teams, team: teams[0], year_of_study: yearOfStudy });
  if (insertError) {
    console.error('Reviewer save failed:', insertError.code, insertError.message);
    // Do not leave an account behind that has no role.
    await service.auth.admin.deleteUser(data.user.id);
    return failed('The reviewer could not be saved. Try again.', values);
  }

  revalidatePath(LIST);
  return { status: 'saved', message: `${name} can now sign in as ${email}.`, secret: password };
}

export async function saveReviewer(userId: string, _previous: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireAdmin({ live: true });
  const values = { ...readValues(formData, ['name', 'yearOfStudy']), teams: readList(formData, 'teams') };
  const parsed = reviewerSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);

  const { name, teams, yearOfStudy } = parsed.data;
  // `team` predates `teams` and keeps the first of them.
  const { data, error } = await supabase.from('reviewers').update({ name, teams, team: teams[0], year_of_study: yearOfStudy }).eq('user_id', userId).select('user_id');
  if (error || !data?.length) {
    if (error) console.error('Reviewer update failed:', error.code, error.message);
    return failed('The reviewer could not be saved. Try again.', values);
  }
  revalidatePath(LIST);
  return { status: 'saved', message: 'Saved. They see the new set of applications the next time a page loads.', values };
}

/** Sets a new temporary password, e.g. when a reviewer forgot theirs. */
export async function resetReviewerPassword(userId: string): Promise<FormState> {
  const { supabase } = await requireAdmin({ live: true });
  const { data: reviewer } = await supabase.from('reviewers').select('email').eq('user_id', userId).maybeSingle();
  if (!reviewer) return failed('This reviewer no longer exists.');
  const service = createServiceClient();
  if (!service) return failed(NO_KEY);

  const password = temporaryPassword();
  const { error } = await service.auth.admin.updateUserById(userId, { password });
  if (error) {
    console.error('Reviewer password reset failed:', error.code, error.message);
    return failed('The password could not be reset. Try again.');
  }
  return { status: 'saved', message: `New temporary password for ${reviewer.email}. Their old one no longer works.`, secret: password };
}

/** Deletes the reviewer's account, which also signs them out of the dashboard. Admin accounts are never touched here. */
export async function removeReviewer(userId: string) {
  const { supabase } = await requireAdmin({ live: true });
  const [{ data: reviewer }, { data: admin }] = await Promise.all([
    supabase.from('reviewers').select('user_id').eq('user_id', userId).maybeSingle(),
    supabase.from('admin_users').select('user_id').eq('user_id', userId).maybeSingle(),
  ]);
  if (!reviewer) redirect(LIST);
  if (admin) {
    // Someone who is also an admin keeps their account; only the reviewer row goes.
    await supabase.from('reviewers').delete().eq('user_id', userId);
  } else {
    const service = createServiceClient();
    const { error } = service ? await service.auth.admin.deleteUser(userId) : { error: new Error('no secret key') };
    if (error) {
      console.error('Reviewer removal failed:', error.message);
      // Without the account deletion, at least take away access.
      await supabase.from('reviewers').delete().eq('user_id', userId);
    }
  }
  revalidatePath(LIST);
  redirect(LIST);
}
