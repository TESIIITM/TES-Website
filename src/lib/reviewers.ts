import type { Enums } from '@/lib/supabase/database.types';
import { YEARS } from '@/lib/recruitment/options';

export type ReviewerTeam = Enums<'reviewer_team'>;

export const TEAMS: { value: ReviewerTeam; label: string }[] = [
  { value: 'operations', label: 'Operations' },
  { value: 'technical', label: 'Technical' },
  { value: 'design', label: 'Design' },
  { value: 'promotions', label: 'Promotions' },
  { value: 'mentor', label: 'Mentor' },
];

/** "Technical team", or "Technical and design teams" for a reviewer on both. In the order of TEAMS. */
export function describeTeams(teams: readonly string[]): string {
  const labels = TEAMS.filter((entry) => teams.includes(entry.value)).map((entry, index) => (index === 0 ? entry.label : entry.label.toLowerCase()));
  if (labels.length <= 1) return `${labels[0] ?? 'No'} team`;
  return `${labels.slice(0, -1).join(', ')} and ${labels[labels.length - 1]} teams`;
}

/** From 3rd year up, reviewers see every junior applicant whatever team they chose. Mirrors public.can_review_application(). */
export const ALL_TEAMS_FROM_YEAR = 3;

export function seesAllTeams(year: string): boolean {
  return yearRank(year) >= ALL_TEAMS_FROM_YEAR;
}

/** Whose applications a reviewer sees, by team: "All teams" from 3rd year up, otherwise their own. */
export function describeReach(teams: readonly string[], year: string): string {
  return seesAllTeams(year) ? 'All teams' : describeTeams(teams);
}

/** First years have nobody junior to them, so they cannot review. */
export const REVIEWER_YEARS = YEARS.filter((year) => year.value !== '1');

/** Seniority of a year of study, as public.year_rank() has it. Postgraduates are senior to every undergraduate year. */
export function yearRank(year: string): number {
  return year === 'pg' ? 6 : Number(year) || 0;
}

/** The years a reviewer in `year` can see: every earlier one. Mirrors public.can_review_application(). */
export function visibleYears(year: string): string[] {
  return YEARS.filter((entry) => yearRank(entry.value) < yearRank(year)).map((entry) => entry.value);
}

/** "1st and 2nd year" for a 3rd-year reviewer. */
export function describeVisibleYears(year: string): string {
  const labels = YEARS.filter((entry) => visibleYears(year).includes(entry.value)).map((entry) => entry.label.replace(' year', ''));
  if (labels.length === 0) return 'no';
  if (labels.length === 1) return `${labels[0]} year`;
  return `${labels.slice(0, -1).join(', ')} and ${labels[labels.length - 1]} year`;
}

/**
 * A random temporary password: 20 characters from a 56-letter alphabet without
 * look-alikes (0/O, 1/l/I), about 116 bits. Shown once to the admin who creates it.
 */
export function temporaryPassword(): string {
  const alphabet = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(40));
  let password = '';
  // Rejection sampling keeps every letter equally likely.
  for (const byte of bytes) {
    if (byte < 224) password += alphabet[byte % alphabet.length];
    if (password.length === 20) return password;
  }
  return password + temporaryPassword().slice(0, 20 - password.length);
}
