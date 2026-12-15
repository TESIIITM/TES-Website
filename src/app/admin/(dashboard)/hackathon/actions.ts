'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { failed, invalid, readValues, type FormState } from '@/lib/admin/form-state';
import { publishChanges } from '@/lib/admin/publish';
import { requireAdmin, requireStaff } from '@/lib/auth';
import { questionReplyEmail } from '@/lib/hackathon/email';
import { HACKATHON_NAME, type QuestionStatus } from '@/lib/hackathon/options';
import { questionPath } from '@/lib/hackathon/questions';
import { siteOrigin } from '@/lib/site-origin';
import { hackathonReviewSchema, hackathonSettingsSchema, questionMessageSchema } from '@/lib/hackathon/validation';
import { sendMail } from '@/lib/recruitment/email';
import { createServiceClient } from '@/lib/supabase/server';

const LIST = '/admin/hackathon';
const SETTINGS_FIELDS = ['isPublic', 'isOpen', 'title', 'tagline', 'about', 'schedule', 'startsOn', 'endsOn', 'registrationOpensAt', 'registrationClosesAt', 'shortlistOn', 'submissionDueAt', 'finaleOn', 'finaleVenue', 'minTeamSize', 'maxTeamSize', 'prizes', 'rules', 'judging', 'siteButtonVisible', 'siteButtonLabel', 'siteButtonDetail', 'popupVisible', 'popupTitle', 'popupBody', 'popupButtonLabel', 'popupButtonHref', 'communityUrl'] as const;

export async function saveHackathonSettings(_previous: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireAdmin();
  const values = readValues(formData, SETTINGS_FIELDS);
  const parsed = hackathonSettingsSchema.safeParse({ ...values, isPublic: values.isPublic === 'on', isOpen: values.isOpen === 'on', siteButtonVisible: values.siteButtonVisible === 'on', popupVisible: values.popupVisible === 'on' });
  if (!parsed.success) return invalid(parsed.error, values);

  const data = parsed.data;
  const { data: updated, error } = await supabase.from('hackathon_settings').update({
    is_public: data.isPublic,
    is_open: data.isOpen,
    title: data.title,
    tagline: data.tagline,
    about: data.about,
    schedule: data.schedule,
    starts_on: data.startsOn,
    ends_on: data.endsOn,
    registration_opens_at: data.registrationOpensAt,
    registration_closes_at: data.registrationClosesAt,
    shortlist_on: data.shortlistOn,
    submission_due_at: data.submissionDueAt,
    finale_on: data.finaleOn,
    finale_venue: data.finaleVenue,
    rules: data.rules,
    judging: data.judging,
    site_button_visible: data.siteButtonVisible,
    site_button_label: data.siteButtonLabel,
    site_button_detail: data.siteButtonDetail,
    popup_visible: data.popupVisible,
    popup_title: data.popupTitle,
    popup_body: data.popupBody,
    popup_button_label: data.popupButtonLabel,
    popup_button_href: data.popupButtonHref,
    community_url: data.communityUrl,
    min_team_size: data.minTeamSize,
    max_team_size: data.maxTeamSize,
    prizes: data.prizes,
  }).eq('id', true).select('id');
  if (error || !updated?.length) {
    if (error) console.error('Hackathon settings save failed:', error.code, error.message);
    return failed('The settings could not be saved. Try again.', values);
  }

  // The home page button and popup live in the cached site content.
  publishChanges(LIST);
  revalidatePath('/hackathon');
  return { status: 'saved', message: !data.isPublic ? 'Saved. The hackathon is hidden from the site.' : data.isOpen ? 'Saved. The page at /hackathon shows the new details.' : 'Saved. Registration stays closed until you turn it on.', values };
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

const QUESTIONS = '/admin/hackathon/questions';

/** The name staff see on a reply: a reviewer's name, or an admin's account name or email. */
function replierName(user: { email?: string; user_metadata?: Record<string, unknown> }, reviewer: { name: string } | null): string | null {
  const metaName = typeof user.user_metadata?.full_name === 'string' ? user.user_metadata.full_name : typeof user.user_metadata?.name === 'string' ? user.user_metadata.name : null;
  return (reviewer?.name ?? metaName ?? user.email ?? '').slice(0, 120) || null;
}

/**
 * A staff reply (admin or reviewer) to a question. The asker gets it by email, with their
 * private link for answering back, and can read it on that page too.
 */
export async function replyToQuestion(id: string, _previous: FormState, formData: FormData): Promise<FormState> {
  const { supabase, user, reviewer } = await requireStaff({ live: true });
  const values = readValues(formData, ['body', 'close']);
  const parsed = questionMessageSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);

  // Read as the signed-in staff member, so row level security decides who may answer.
  const { data: question } = await supabase.from('hackathon_questions').select('id, name, email, subject').eq('id', id).maybeSingle();
  if (!question) return failed('This question no longer exists.', values);
  // The private link's token is not readable by signed-in users; the server reads it for the email.
  const { data: secret, error: secretError } = (await createServiceClient()?.from('hackathon_questions').select('access_token').eq('id', id).maybeSingle()) ?? { data: null, error: null };
  if (secretError) console.error('Hackathon question link lookup failed:', secretError.code, secretError.message);
  if (!secret) return failed('The reply could not be sent right now. Try again in a few minutes.', values);

  const { data: message, error } = await supabase.from('hackathon_question_messages')
    // Staff see who replied; the student only ever sees Team TES.
    .insert({ question_id: id, author: 'admin', body: parsed.data.body, admin_email: user.email ?? null, replier_name: replierName(user, reviewer) })
    .select('id').single();
  if (error) {
    console.error('Hackathon reply failed:', error.code, error.message);
    return failed('The reply could not be saved. Try again.', values);
  }
  const { error: statusError } = await supabase.from('hackathon_questions')
    .update({ status: values.close === 'on' ? 'closed' : 'answered', last_message_at: new Date().toISOString() })
    .eq('id', id);
  if (statusError) console.error('Hackathon question status failed:', statusError.code, statusError.message);

  const link = `${await siteOrigin()}${questionPath(secret.access_token)}`;
  const { data: settings } = await supabase.from('hackathon_settings').select('title').maybeSingle();
  const email = await sendMail(question.email, questionReplyEmail({ name: question.name, subject: question.subject, reply: parsed.data.body, link, event: settings?.title ?? HACKATHON_NAME }));
  const { error: emailError } = await supabase.from('hackathon_question_messages')
    .update({ email_status: email.status, email_error: email.status === 'failed' ? email.error : null })
    .eq('id', message.id);
  if (emailError) console.error('Hackathon reply email status failed:', emailError.code, emailError.message);

  revalidatePath(QUESTIONS);
  revalidatePath(`${QUESTIONS}/${id}`);
  revalidatePath(questionPath(secret.access_token));
  const sent = email.status === 'sent' ? `Sent, and emailed to ${question.email}.` : email.status === 'disabled' ? 'Sent. Email is not set up, so they were not told; they can see it at their link.' : 'Sent, but the email to them failed. They can still see it at their link.';
  return { status: 'saved', message: sent };
}

/** Closes a question, or opens it again. */
export async function setQuestionStatus(id: string, status: QuestionStatus) {
  const { supabase } = await requireStaff();
  const { error } = await supabase.from('hackathon_questions').update({ status }).eq('id', id);
  if (error) console.error('Hackathon question status failed:', error.code, error.message);
  revalidatePath(QUESTIONS);
  revalidatePath(`${QUESTIONS}/${id}`);
}

/** Removes a question and its messages, for spam. */
export async function deleteQuestion(id: string) {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.from('hackathon_questions').delete().eq('id', id);
  if (error) {
    console.error('Hackathon question delete failed:', error.code, error.message);
    return;
  }
  revalidatePath(QUESTIONS);
  redirect(QUESTIONS);
}
