import type { Tables } from '@/lib/supabase/database.types';

export type HackathonSettings = Tables<'hackathon_settings'>;

/** Shown when the community box is left unticked, by the server and by the form's own check. */
export const COMMUNITY_ERROR = 'Join the TES community, then tick this to register.';

/** The hackathon's name when the settings cannot be read. Admins can rename it in the dashboard. */
export const HACKATHON_NAME = 'campus/fix';
export type HackathonStatus = 'registered' | 'shortlisted' | 'rejected';

export const HACKATHON_STATUSES: readonly { value: HackathonStatus; label: string }[] = [
  { value: 'registered', label: 'Registered' },
  { value: 'shortlisted', label: 'Shortlisted' },
  { value: 'rejected', label: 'Not selected' },
];

export function hackathonStatusLabel(value: string): string {
  return HACKATHON_STATUSES.find((status) => status.value === value)?.label ?? value;
}

/** Only IIITM students can register; every member uses their college address. */
export const IIITM_EMAIL_DOMAIN = 'iiitm.ac.in';

export const PROBLEM_MAX = 2000;
/** The problem statement's title, shown on cards in place of the full description. */
export const PROBLEM_TITLE_MAX = 80;

/** A card's line for a team's problem: its title, or the start of the description for teams that registered before titles. */
export function problemHeadline(team: { problem_title: string | null; problem: string }, max = 90): string {
  if (team.problem_title) return team.problem_title;
  return team.problem.length > max ? `${team.problem.slice(0, max - 1).trimEnd()}…` : team.problem;
}
export const IDEA_MAX = 2000;

/** Form field names for member `index` (0 is the leader). */
export function memberField(index: number, field: 'name' | 'rollNumber' | 'email' | 'yearOfStudy' | 'github'): string {
  return `member${index}_${field}`;
}

/**
 * Whether teams can register right now: the admin has turned registration on,
 * its opening time, if any, has come, and its closing time, if any, has not passed.
 */
export function isRegistrationOpen(settings: Pick<HackathonSettings, 'is_open' | 'registration_closes_at'> & { registration_opens_at?: string | null; is_public?: boolean } | null, now = new Date()): boolean {
  if (!settings?.is_open || settings.is_public === false) return false;
  if (settings.registration_opens_at && new Date(settings.registration_opens_at) > now) return false;
  return !settings.registration_closes_at || new Date(settings.registration_closes_at) > now;
}

/** Whether registration is turned on but waits for its opening time. */
export function opensLater(settings: Pick<HackathonSettings, 'is_open' | 'registration_opens_at'> | null, now = new Date()): boolean {
  return Boolean(settings?.is_open && settings.registration_opens_at && new Date(settings.registration_opens_at) > now);
}

/** The prizes field holds one prize or perk per line. */
export function prizeLines(prizes: string): string[] {
  return prizes.split('\n').map((line) => line.trim()).filter(Boolean);
}

/** The rules field holds one rule per line. */
export const ruleLines = prizeLines;

export type JudgingCriterion = { name: string; weight: number; detail: string };

/**
 * The judging field: one criterion per line, "Name | weight | what the judges
 * look for". Returns the criteria, or the first problem as a sentence.
 */
export function parseJudging(text: string): { criteria: JudgingCriterion[] } | { error: string } {
  const criteria: JudgingCriterion[] = [];
  for (const [index, line] of prizeLines(text).entries()) {
    const parts = line.split('|').map((part) => part.trim());
    const weight = Number(parts[1]);
    if (parts.length !== 3 || !parts[0] || !parts[2]) return { error: `Line ${index + 1}: write it as Name | weight | what the judges look for.` };
    if (!Number.isInteger(weight) || weight < 1 || weight > 100) return { error: `Line ${index + 1}: the weight is a whole number from 1 to 100.` };
    criteria.push({ name: parts[0], weight, detail: parts[2] });
  }
  if (criteria.length === 0) return { error: 'Add at least one criterion.' };
  const total = criteria.reduce((sum, criterion) => sum + criterion.weight, 0);
  if (total !== 100) return { error: `The weights add up to ${total}; they should add up to 100.` };
  return { criteria };
}

export type Milestone = {
  key: 'opens' | 'registration' | 'shortlist' | 'build' | 'submission' | 'finale';
  title: string;
  when: string;
  detail: string;
  /** Over; the one to watch (happening now, or the next one ahead); or later. */
  state: 'done' | 'now' | 'next';
  /** For the one to watch: whether it has already begun. */
  live: boolean;
};

const IST = 'Asia/Kolkata';
const dayFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const dayTimeFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true, timeZone: IST });
/** A stored date (YYYY-MM-DD) as the moment it ends in India, for "is it over". */
const endOfDay = (date: string) => new Date(`${date}T23:59:59+05:30`);
const startOfDay = (date: string) => new Date(`${date}T00:00:00+05:30`);

/**
 * The hackathon's milestones in order, for the timeline on /hackathon. A
 * milestone without a date yet is left out; each says whether it is over,
 * happening now, or still ahead.
 */
export function hackathonTimeline(
  settings: Pick<HackathonSettings, 'registration_opens_at' | 'registration_closes_at' | 'shortlist_on' | 'starts_on' | 'ends_on' | 'submission_due_at' | 'finale_on' | 'finale_venue'>,
  now = new Date(),
): Milestone[] {
  const steps: (Omit<Milestone, 'state' | 'live'> & { from?: Date; until: Date })[] = [];
  if (settings.registration_opens_at) {
    steps.push({ key: 'opens', title: 'Registration opens', when: dayTimeFormat.format(new Date(settings.registration_opens_at)), detail: 'Register on this page.', until: new Date(settings.registration_opens_at) });
  }
  if (settings.registration_closes_at) {
    steps.push({ key: 'registration', title: 'Registration closes', when: dayTimeFormat.format(new Date(settings.registration_closes_at)), detail: 'Changes to a registration are allowed until then.', until: new Date(settings.registration_closes_at) });
  }
  if (settings.shortlist_on) {
    steps.push({ key: 'shortlist', title: 'Shortlist announced', when: dayFormat.format(new Date(settings.shortlist_on)), detail: 'Everyone shortlisted hears by email and phone.', from: startOfDay(settings.shortlist_on), until: endOfDay(settings.shortlist_on) });
  }
  if (settings.starts_on && settings.ends_on) {
    steps.push({ key: 'build', title: 'Build, online', when: `${dayFormat.format(new Date(settings.starts_on))} to ${dayFormat.format(new Date(settings.ends_on))}`, detail: 'Everyone shortlisted builds from wherever they are.', from: startOfDay(settings.starts_on), until: endOfDay(settings.ends_on) });
  }
  if (settings.submission_due_at) {
    steps.push({ key: 'submission', title: 'Submissions due', when: dayTimeFormat.format(new Date(settings.submission_due_at)), detail: 'Repository, README and a demo video. Late work is not judged.', until: new Date(settings.submission_due_at) });
  }
  if (settings.finale_on) {
    steps.push({ key: 'finale', title: 'Finale', when: dayFormat.format(new Date(settings.finale_on)), detail: `${settings.finale_venue}. Finalists present and demo to a panel of professors.`, from: startOfDay(settings.finale_on), until: endOfDay(settings.finale_on) });
  }

  // The first milestone not yet over is the one to watch.
  let current = false;
  return steps.map(({ from, until, ...step }) => {
    if (now > until) return { ...step, state: 'done', live: false };
    if (current) return { ...step, state: 'next', live: false };
    current = true;
    return { ...step, state: 'now', live: Boolean(from && now >= from) };
  });
}

export type QuestionStatus = 'waiting' | 'answered' | 'closed';

export const QUESTION_STATUSES: readonly { value: QuestionStatus; label: string }[] = [
  { value: 'waiting', label: 'Waiting for a reply' },
  { value: 'answered', label: 'Answered' },
  { value: 'closed', label: 'Closed' },
];

export function questionStatusLabel(value: string): string {
  return QUESTION_STATUSES.find((status) => status.value === value)?.label ?? value;
}

export const QUESTION_MAX = 4000;

/** Slides for the idea: a PDF or PowerPoint file, uploaded straight to private storage. */
export const SLIDES_BUCKET = 'hackathon-slides';
export const SLIDES_MAX_BYTES = 10 * 1024 * 1024;
export const SLIDES_TYPES: Record<string, string> = {
  pdf: 'application/pdf',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
};
/** Where an upload waits: pending/<uuid>/<safe file name>. */
export const SLIDES_PATH = /^pending\/[0-9a-f-]{36}\/[A-Za-z0-9._-]{1,120}$/;
/** How many questions one email address can ask in a day. */
export const QUESTIONS_PER_DAY = 5;
/** The secret in a question's private link: 32 random bytes, base64url. */
export const QUESTION_TOKEN = /^[A-Za-z0-9_-]{43}$/;

/** "Teams of 2 to 4", "Solo or teams of up to 4", or "Teams of 3" when both ends match. */
export function describeTeamSize(min: number, max: number): string {
  if (min === max) return min === 1 ? 'Solo entries' : `Teams of ${min}`;
  return min === 1 ? `Solo or teams of up to ${max}` : `Teams of ${min} to ${max}`;
}

/** Whether one person can take part on their own, from the smallest team size. */
export function soloAllowed(minTeamSize: number): boolean {
  return minTeamSize <= 1;
}
