import { z } from 'zod';
import type { FieldErrors } from '@/lib/admin/form-state';
import { YEARS } from '@/lib/recruitment/options';
import { COMMUNITY_ERROR, IDEA_MAX, IIITM_EMAIL_DOMAIN, PROBLEM_MAX, PROBLEM_TITLE_MAX, QUESTION_MAX, SLIDES_PATH, memberField, parseJudging } from './options';

const required = (max: number) => z.string().trim().min(1, 'Required.').max(max, `Keep this under ${max} characters.`);

const collegeEmail = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email('Enter an email address.').max(254))
  .refine((email) => email.endsWith(`@${IIITM_EMAIL_DOMAIN}`), `Use the @${IIITM_EMAIL_DOMAIN} address.`);

const member = z.object({
  name: required(120),
  rollNumber: z.string().trim().toUpperCase().regex(/^[A-Z0-9/_-]{3,30}$/, 'Use the roll number on the ID card, e.g. 2024IMT-045.'),
  email: collegeEmail,
  yearOfStudy: z.enum(YEARS.map((year) => year.value), { error: 'Choose a year.' }),
  // A GitHub username, or a link to the profile. Every member gives one.
  github: z
    .string()
    .trim()
    .transform((value) => value.replace(/^https?:\/\/(www\.)?github\.com\//i, '').replace(/^@/, '').replace(/\/+$/, ''))
    .pipe(z.string().min(1, 'Enter your GitHub username, e.g. octocat.'))
    .pipe(z.string().regex(/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/, 'Enter a GitHub username, e.g. octocat.')),
});

const team = z.object({
  teamName: z.string().trim().min(2, 'Use at least 2 characters.').max(60, 'Keep this under 60 characters.'),
  problemTitle: z.string().trim().min(3, 'Give the problem a short title of at least 3 characters.').max(PROBLEM_TITLE_MAX, `Keep the title under ${PROBLEM_TITLE_MAX} characters.`),
  problem: required(PROBLEM_MAX),
  // Each is optional on its own; parseRegistration asks for one of the two.
  idea: z.string().trim().max(IDEA_MAX, `Keep this under ${IDEA_MAX} characters.`).transform((value) => value || null),
  ideaSlidesPath: z.string().trim().transform((value) => value || null).pipe(z.string().regex(SLIDES_PATH, 'Upload the slides again.').nullable()),
  ideaSlidesName: z.string().trim().max(200).transform((value) => value || null),
  leaderPhone: z
    .string()
    .trim()
    .transform((value) => value.replace(/[\s()-]/g, ''))
    .pipe(z.string().regex(/^\+?[0-9]{10,13}$/, 'Enter a phone number with 10 digits, e.g. 98765 43210.')),
  consent: z.literal(true, { error: 'Please confirm to register.' }),
  showcase: z.literal(true, { error: 'Please agree to register.' }),
  // Asked only once an admin has set the community link; parseRegistration requires it then.
  community: z.boolean(),
  // An optional tick: the team would like a TES mentor.
  mentor: z.boolean(),
});

export type HackathonMember = z.output<typeof member>;
export type HackathonRegistration = z.output<typeof team> & { members: HackathonMember[] };

const MEMBER_FIELDS = ['name', 'rollNumber', 'email', 'yearOfStudy', 'github'] as const;

/** Every form field a registration can send, for `readValues`. */
export function registrationFields(maxTeamSize: number): string[] {
  const fields = ['teamName', 'problemTitle', 'problem', 'idea', 'ideaSlidesPath', 'ideaSlidesName', 'leaderPhone', 'consent', 'showcase', 'community', 'mentor', 'memberCount'];
  for (let index = 0; index < maxTeamSize; index++) fields.push(...MEMBER_FIELDS.map((field) => memberField(index, field)));
  return fields;
}

/** What to say when the number of people is outside the allowed range. */
function teamSizeError(min: number, max: number): string {
  if (min === max) return min === 1 ? 'Entries are solo: one person each.' : `Teams have ${min} members.`;
  return min === 1 ? `Take part on your own, or in a team of up to ${max}.` : `Teams have ${min} to ${max} members.`;
}

/**
 * Checks a registration as the form sends it: the team's details, then one
 * block of fields per member, the leader first. Errors are keyed by field name
 * so each shows under its own input.
 */
export function parseRegistration(
  values: Record<string, string>,
  { minTeamSize, maxTeamSize, savedSlides = false, communityRequired = false }: { minTeamSize: number; maxTeamSize: number; savedSlides?: boolean; communityRequired?: boolean },
): { data: HackathonRegistration } | { fieldErrors: FieldErrors } {
  const fieldErrors: FieldErrors = {};
  const add = (key: string, message: string) => (fieldErrors[key] ??= []).push(message);

  const count = Number(values.memberCount);
  if (!Number.isInteger(count) || count < minTeamSize || count > maxTeamSize) {
    add('memberCount', teamSizeError(minTeamSize, maxTeamSize));
  }
  const memberCount = Math.min(Math.max(Number.isInteger(count) ? count : minTeamSize, 1), maxTeamSize);

  const teamResult = team.safeParse({ idea: '', ideaSlidesPath: '', ideaSlidesName: '', ...values, consent: values.consent === 'on', showcase: values.showcase === 'on', community: values.community === 'on', mentor: values.mentor === 'on' });
  if (!teamResult.success) for (const issue of teamResult.error.issues) add(String(issue.path[0]), issue.message);
  if (communityRequired && values.community !== 'on') add('community', COMMUNITY_ERROR);
  // The idea in words, or as slides (new ones, or ones kept from an earlier save). The database asks the same.
  if (!values.idea?.trim() && !values.ideaSlidesPath?.trim() && !savedSlides) add('idea', 'Describe your idea in a few lines, or upload slides.');

  const members: HackathonMember[] = [];
  for (let index = 0; index < memberCount; index++) {
    const raw = Object.fromEntries(MEMBER_FIELDS.map((field) => [field, values[memberField(index, field)] ?? '']));
    const result = member.safeParse(raw);
    if (result.success) members.push(result.data);
    else for (const issue of result.error.issues) add(memberField(index, issue.path[0] as (typeof MEMBER_FIELDS)[number]), issue.message);
  }

  // The same person twice in one team.
  if (members.length === memberCount) {
    members.forEach((entry, index) => {
      const earlier = members.slice(0, index);
      if (earlier.some((other) => other.rollNumber === entry.rollNumber)) add(memberField(index, 'rollNumber'), 'This roll number is already in the team.');
      if (earlier.some((other) => other.email === entry.email)) add(memberField(index, 'email'), 'This email is already in the team.');
    });
  }

  if (Object.keys(fieldErrors).length > 0 || !teamResult.success) return { fieldErrors };
  return { data: { ...teamResult.data, members } };
}

const optionalDate = z
  .string()
  .trim()
  .transform((value) => value || null)
  .pipe(z.iso.date({ error: 'Pick a date.' }).nullable());

/** A datetime-local value, read as India time. */
const indiaDateTime = z
  .string()
  .trim()
  .transform((value) => value || null)
  .pipe(z.iso.datetime({ local: true, error: 'Pick a date and time.' }).nullable())
  .transform((value) => (value ? new Date(`${value.length === 16 ? `${value}:00` : value}+05:30`).toISOString() : null));

/** The dashboard's hackathon settings. */
export const hackathonSettingsSchema = z
  .object({
    isPublic: z.boolean(),
    isOpen: z.boolean(),
    title: required(80),
    tagline: required(160),
    about: required(2000),
    schedule: required(200),
    startsOn: optionalDate,
    endsOn: optionalDate,
    // A datetime-local value, read as India time.
    registrationOpensAt: indiaDateTime,
    registrationClosesAt: indiaDateTime,
    shortlistOn: optionalDate,
    submissionDueAt: indiaDateTime,
    finaleOn: optionalDate,
    finaleVenue: required(160),
    rules: required(5000),
    siteButtonVisible: z.boolean(),
    siteButtonLabel: required(40),
    siteButtonDetail: required(60),
    popupVisible: z.boolean(),
    popupTitle: required(80),
    popupBody: required(400),
    popupButtonLabel: required(40),
    communityUrl: z.string().trim().max(300, 'Keep this under 300 characters.').default('').transform((value) => value || null).pipe(z.string().regex(/^https:\/\/\S+$/, 'Use a full https:// link, e.g. the WhatsApp community invite.').nullable()),
    popupButtonHref: z.string().trim().max(300, 'Keep this under 300 characters.').regex(/^(\/\S*|https:\/\/\S+)$/, 'Use a page on the site, e.g. /hackathon, or a full https:// link.'),
    judging: required(2000).superRefine((value, context) => {
      const result = parseJudging(value);
      if ('error' in result) context.addIssue({ code: 'custom', message: result.error });
    }),
    minTeamSize: z.coerce.number({ error: 'Use a whole number.' }).int('Use a whole number.').min(1, 'At least 1.').max(6, 'At most 6.'),
    maxTeamSize: z.coerce.number({ error: 'Use a whole number.' }).int('Use a whole number.').min(1, 'At least 1.').max(6, 'At most 6.'),
    prizes: required(1000),
  })
  .refine((data) => data.minTeamSize <= data.maxTeamSize, { path: ['maxTeamSize'], message: 'Must be at least the smallest team size.' })
  .refine((data) => !data.startsOn || !data.endsOn || data.startsOn <= data.endsOn, { path: ['endsOn'], message: 'Ends before it starts.' })
  .refine((data) => !data.finaleOn || !data.endsOn || data.endsOn <= data.finaleOn, { path: ['finaleOn'], message: 'The finale comes after the build ends.' })
  .refine((data) => !data.registrationOpensAt || !data.registrationClosesAt || data.registrationOpensAt < data.registrationClosesAt, { path: ['registrationClosesAt'], message: 'Registration closes after it opens.' });

/** Notes and status for one team. */
export const hackathonReviewSchema = z.object({
  status: z.enum(['registered', 'shortlisted', 'rejected'], { error: 'Choose a status.' }),
  adminNotes: z.string().trim().max(5000, 'Keep this under 5000 characters.').transform((value) => value || null),
});

const message = z.string().trim().min(1, 'Write your message.').max(QUESTION_MAX, `Keep this under ${QUESTION_MAX} characters.`);

/** A question to the organisers from /hackathon. */
export const questionSchema = z.object({
  name: required(120),
  email: collegeEmail,
  subject: z.string().trim().min(3, 'Use at least 3 characters.').max(120, 'Keep this under 120 characters.'),
  body: message,
});

/** A follow-up from the asker, or a reply from an admin. */
export const questionMessageSchema = z.object({ body: message });
