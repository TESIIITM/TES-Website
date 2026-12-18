'use server';

import { failed, invalid, readValues, type FormState } from '@/lib/admin/form-state';
import { randomUUID } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { after } from 'next/server';
import { QUESTIONS_PER_DAY, QUESTION_TOKEN, SLIDES_BUCKET, SLIDES_MAX_BYTES, SLIDES_TYPES, isRegistrationOpen, memberField } from '@/lib/hackathon/options';
import { newQuestionToken, questionPath } from '@/lib/hackathon/questions';
import { loadHackathonSettings } from '@/lib/hackathon/server';
import { TEAM_TOKEN, sendTeamEmails, teamEditPath } from '@/lib/hackathon/teams';
import { siteOrigin } from '@/lib/site-origin';
import { parseRegistration, questionMessageSchema, questionSchema, registrationFields } from '@/lib/hackathon/validation';
import { createServiceClient } from '@/lib/supabase/server';

const CLOSED = 'Registration is not open right now. Follow TES on Instagram to hear when it opens.';
const UNIQUE_VIOLATION = '23505';

type Parsed = Extract<ReturnType<typeof parseRegistration>, { data: unknown }>['data'];
type Client = NonNullable<ReturnType<typeof createServiceClient>>;

/**
 * Says exactly who is already registered, rather than a generic duplicate error.
 * On an edit, the team's own members and name do not count as taken.
 */
async function takenErrors(client: Client, data: Parsed, ownTeam: string | null): Promise<Record<string, string[]> | 'failed'> {
  const rolls = data.members.map((member) => member.rollNumber);
  const emails = data.members.map((member) => member.email);
  let members = client.from('hackathon_members').select('roll_number, email, team_id').or(`roll_number.in.(${rolls.map((roll) => `"${roll}"`).join(',')}),email.in.(${emails.map((email) => `"${email}"`).join(',')})`);
  let team = client.from('hackathon_teams').select('id').ilike('name', data.teamName.replace(/[\\%_]/g, '\\$&')).limit(1);
  if (ownTeam) {
    members = members.neq('team_id', ownTeam);
    team = team.neq('id', ownTeam);
  }
  const [takenMembers, takenTeam] = await Promise.all([members, team]);
  if (takenMembers.error || takenTeam.error) {
    console.error('Hackathon duplicate check failed:', (takenMembers.error ?? takenTeam.error)?.message);
    return 'failed';
  }
  const fieldErrors: Record<string, string[]> = {};
  if (takenTeam.data.length > 0) fieldErrors.teamName = ['Another entry already has this name.'];
  data.members.forEach((member, index) => {
    if (takenMembers.data.some((row) => row.roll_number === member.rollNumber)) fieldErrors[memberField(index, 'rollNumber')] = ['This roll number is already registered.'];
    if (takenMembers.data.some((row) => row.email === member.email)) fieldErrors[memberField(index, 'email')] = ['This email is already registered.'];
  });
  return fieldErrors;
}

/** The members as the database functions take them, the leader first. */
function memberRows(data: Parsed) {
  return data.members.map((member, position) => ({
    position,
    name: member.name,
    roll_number: member.rollNumber,
    email: member.email,
    year_of_study: member.yearOfStudy,
    phone: position === 0 ? data.leaderPhone : null,
    github: member.github,
  }));
}

/** Settings and a client when registration is open, or the form state that says why not. */
async function openRegistration(): Promise<{ settings: NonNullable<Awaited<ReturnType<typeof loadHackathonSettings>>>; client: Client } | FormState> {
  let settings;
  try {
    settings = await loadHackathonSettings();
  } catch (error) {
    console.error('Hackathon form could not load its settings:', error);
    return failed('Something went wrong on our side. Try again in a few minutes.');
  }
  const client = createServiceClient();
  if (!settings || !client || !isRegistrationOpen(settings)) return failed(CLOSED);
  return { settings, client };
}

/** Whether an upload really reached storage, so a team never points at a missing file. */
async function slidesUploaded(client: Client, path: string): Promise<boolean> {
  const [folder, name] = [path.slice(0, path.lastIndexOf('/')), path.slice(path.lastIndexOf('/') + 1)];
  const { data, error } = await client.storage.from(SLIDES_BUCKET).list(folder, { search: name, limit: 1 });
  return !error && Boolean(data?.some((file) => file.name === name));
}

/**
 * Hands the browser a one-time link to upload the idea's slides straight to
 * private storage, so a large file never passes through the form. Checked here
 * and again by the bucket: PDF or PowerPoint, up to 10 MB, while registration is open.
 */
export async function startSlidesUpload(file: { name: string; size: number }): Promise<{ path: string; token: string; contentType: string } | { error: string }> {
  const ready = await openRegistration();
  if ('status' in ready) return { error: 'Registration is not open right now.' };
  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  const contentType = SLIDES_TYPES[extension];
  if (!contentType) return { error: 'Upload a PDF or PowerPoint file (.pdf, .ppt or .pptx).' };
  if (!Number.isFinite(file.size) || file.size <= 0 || file.size > SLIDES_MAX_BYTES) return { error: 'Keep the slides under 10 MB. Exporting them as a PDF usually makes them smaller.' };
  const base = file.name.slice(0, -(extension.length + 1)).normalize('NFKD').replace(/[^A-Za-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 100) || 'slides';
  const path = `pending/${randomUUID()}/${base}.${extension}`;
  const { data, error } = await ready.client.storage.from(SLIDES_BUCKET).createSignedUploadUrl(path);
  if (error || !data) {
    console.error('Hackathon slides upload link failed:', error?.message);
    return { error: 'The upload could not start. Try again in a few minutes.' };
  }
  return { path: data.path, token: data.token, contentType };
}

export async function registerTeam(_previous: FormState, formData: FormData): Promise<FormState> {
  // A field people never see. Bots that fill it get a normal-looking answer and nothing is saved.
  if (formData.get('website')) return { status: 'saved' };
  const ready = await openRegistration();
  if ('status' in ready) return ready;
  const { settings, client } = ready;

  const values = readValues(formData, registrationFields(settings.max_team_size));
  const parsed = parseRegistration(values, { minTeamSize: settings.min_team_size, maxTeamSize: settings.max_team_size, communityRequired: Boolean(settings.community_url) });
  if ('fieldErrors' in parsed) return { status: 'error', message: 'Check the highlighted fields.', fieldErrors: parsed.fieldErrors, values };
  const { data } = parsed;

  const taken = await takenErrors(client, data, null);
  if (taken === 'failed') return failed('Your registration could not be saved. Try again in a few minutes.', values);
  if (Object.keys(taken).length > 0) return { status: 'error', message: 'Some of these details are already registered.', fieldErrors: taken, values };

  if (data.ideaSlidesPath && !(await slidesUploaded(client, data.ideaSlidesPath))) return failed('The slides did not finish uploading. Choose the file again.', values, 'ideaSlides');

  const token = newQuestionToken();
  const { data: teamId, error } = await client.rpc('register_hackathon_team', {
    team: { name: data.teamName, problem_title: data.problemTitle, problem: data.problem, idea: data.idea, idea_slides_path: data.ideaSlidesPath, idea_slides_name: data.ideaSlidesName, community_joined: data.community, wants_mentor: data.mentor, edit_token: token },
    members: memberRows(data),
  });
  if (error || !teamId) {
    // Someone registered the same details a moment ago.
    if (error?.code === UNIQUE_VIOLATION) return failed('Someone here, or this name, was registered just now. Check the details and try again.', values);
    console.error('Hackathon registration failed:', error?.code, error?.message);
    return failed('Your registration could not be saved. Try again in a few minutes.', values);
  }
  // Read now: the request is over by the time the emails go out.
  const origin = await siteOrigin();
  after(() => sendTeamEmails(teamId, origin, { updated: false }));
  revalidatePath('/admin/hackathon');
  // The edit link is shown once on screen too, in case the email does not arrive.
  return { status: 'saved', message: data.teamName, secret: teamEditPath(token) };
}

/** Saves changes to a team from its leader's edit link, while registration is open. */
export async function updateTeam(token: string, _previous: FormState, formData: FormData): Promise<FormState> {
  if (!TEAM_TOKEN.test(token)) return failed('This link is not valid.');
  const ready = await openRegistration();
  if ('status' in ready) return failed('Registration has closed, so the registration can no longer be changed here. Ask the organisers from the hackathon page.');
  const { settings, client } = ready;

  const values = readValues(formData, registrationFields(settings.max_team_size));
  const { data: team, error: loadError } = await client.from('hackathon_teams').select('id, idea_slides_path, hackathon_members(email)').eq('edit_token', token).maybeSingle();
  if (loadError || !team) return failed('This link does not match a registered team.', values);

  const parsed = parseRegistration(values, { minTeamSize: settings.min_team_size, maxTeamSize: settings.max_team_size, savedSlides: Boolean(team.idea_slides_path), communityRequired: Boolean(settings.community_url) });
  if ('fieldErrors' in parsed) return { status: 'error', message: 'Check the highlighted fields.', fieldErrors: parsed.fieldErrors, values };
  const { data } = parsed;
  if (data.ideaSlidesPath && !(await slidesUploaded(client, data.ideaSlidesPath))) return failed('The slides did not finish uploading. Choose the file again.', values, 'ideaSlides');

  const taken = await takenErrors(client, data, team.id);
  if (taken === 'failed') return failed('Your changes could not be saved. Try again in a few minutes.', values);
  if (Object.keys(taken).length > 0) return { status: 'error', message: 'Some of these details are already registered with another entry.', fieldErrors: taken, values };

  const { error } = await client.rpc('update_hackathon_team', {
    token,
    team: { name: data.teamName, problem_title: data.problemTitle, problem: data.problem, idea: data.idea, idea_slides_path: data.ideaSlidesPath, idea_slides_name: data.ideaSlidesName, community_joined: data.community, wants_mentor: data.mentor },
    members: memberRows(data),
  });
  if (error) {
    if (error.code === UNIQUE_VIOLATION) return failed('Someone here, or this name, was registered by another entry just now. Check the details and try again.', values);
    console.error('Hackathon team update failed:', error.code, error.message);
    return failed('Your changes could not be saved. Try again in a few minutes.', values);
  }
  // Only people new to the team are told they are on it.
  const before = new Set(team.hackathon_members.map((member) => member.email));
  const added = data.members.slice(1).map((member) => member.email).filter((email) => !before.has(email));
  const origin = await siteOrigin();
  after(() => sendTeamEmails(team.id, origin, { updated: true, notify: added }));
  revalidatePath(teamEditPath(token));
  revalidatePath('/admin/hackathon');
  return { status: 'saved', message: data.teamName, values };
}

const QUESTION_FIELDS = ['name', 'email', 'subject', 'body'] as const;

/** Whether an admin has the hackathon showing on the site. Unknown counts as showing, as before the switch existed. */
async function hackathonPublic(): Promise<boolean> {
  try {
    return (await loadHackathonSettings())?.is_public !== false;
  } catch {
    return true;
  }
}

/**
 * A question to the organisers. The asker gets a private link to the
 * conversation; nobody else can open it, and admins answer from the dashboard.
 */
export async function askQuestion(_previous: FormState, formData: FormData): Promise<FormState> {
  if (formData.get('website')) return { status: 'saved' };
  const values = readValues(formData, QUESTION_FIELDS);
  if (!(await hackathonPublic())) return failed('Questions cannot be sent right now.', values);
  const parsed = questionSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);
  const client = createServiceClient();
  if (!client) return failed('Questions cannot be sent right now. Try again in a few minutes.', values);

  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { count, error: countError } = await client.from('hackathon_questions')
    .select('id', { count: 'exact', head: true })
    .eq('email', parsed.data.email).gte('created_at', since);
  if (countError) {
    console.error('Hackathon question limit check failed:', countError.message);
    return failed('Your question could not be sent. Try again in a few minutes.', values);
  }
  if ((count ?? 0) >= QUESTIONS_PER_DAY) {
    return failed(`You have asked ${QUESTIONS_PER_DAY} questions today. Add to one of them from its private link, or try again tomorrow.`, values);
  }

  const token = newQuestionToken();
  const { error } = await client.rpc('ask_hackathon_question', {
    question: { access_token: token, name: parsed.data.name, email: parsed.data.email, subject: parsed.data.subject },
    body: parsed.data.body,
  });
  if (error) {
    console.error('Hackathon question failed:', error.code, error.message);
    return failed('Your question could not be sent. Try again in a few minutes.', values);
  }
  revalidatePath('/admin/hackathon/questions');
  // Shown once, so the asker can keep it. Each reply email carries it too.
  return { status: 'saved', message: parsed.data.email, secret: questionPath(token) };
}

/** The asker's follow-up on their own question, from its private link. */
export async function followUpQuestion(token: string, _previous: FormState, formData: FormData): Promise<FormState> {
  if (!QUESTION_TOKEN.test(token)) return failed('This link is not valid.');
  const values = readValues(formData, ['body']);
  if (!(await hackathonPublic())) return failed('Messages cannot be sent right now.', values);
  const parsed = questionMessageSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);
  const client = createServiceClient();
  if (!client) return failed('Messages cannot be sent right now. Try again in a few minutes.', values);

  const { data: added, error } = await client.rpc('follow_up_hackathon_question', { token, body: parsed.data.body });
  if (error) {
    console.error('Hackathon follow-up failed:', error.code, error.message);
    return failed('Your message could not be sent. Try again in a few minutes.', values);
  }
  if (!added) return failed('The organisers have closed this question. Ask a new one from the hackathon page.', values);
  revalidatePath(questionPath(token));
  revalidatePath('/admin/hackathon/questions');
  return { status: 'saved', message: 'Sent. The organisers will reply here and by email.' };
}
