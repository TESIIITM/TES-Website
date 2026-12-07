import type { Tables } from '@/lib/supabase/database.types';

export type HackathonSettings = Tables<'hackathon_settings'>;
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
export const IDEA_MAX = 2000;

/** Form field names for member `index` (0 is the leader). */
export function memberField(index: number, field: 'name' | 'rollNumber' | 'email' | 'yearOfStudy' | 'github'): string {
  return `member${index}_${field}`;
}

/**
 * Whether teams can register right now: the admin has opened registration and
 * its closing time, if any, has not passed.
 */
export function isRegistrationOpen(settings: Pick<HackathonSettings, 'is_open' | 'registration_closes_at'> | null, now = new Date()): boolean {
  if (!settings?.is_open) return false;
  return !settings.registration_closes_at || new Date(settings.registration_closes_at) > now;
}

/** The prizes field holds one prize or perk per line. */
export function prizeLines(prizes: string): string[] {
  return prizes.split('\n').map((line) => line.trim()).filter(Boolean);
}

/** "2 to 4 members", or "Teams of 3" when both ends match. */
export function describeTeamSize(min: number, max: number): string {
  if (min === max) return min === 1 ? 'Solo entries' : `Teams of ${min}`;
  return `${min === 1 ? 'Solo or teams' : 'Teams of'} ${min === 1 ? `up to ${max}` : `${min} to ${max}`}`;
}
