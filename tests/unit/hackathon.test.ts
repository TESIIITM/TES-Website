import { describe, expect, it } from 'vitest';
import { describeTeamSize, isRegistrationOpen, memberField, prizeLines } from '@/lib/hackathon/options';
import { hackathonSettingsSchema, parseRegistration, registrationFields } from '@/lib/hackathon/validation';

const sizes = { minTeamSize: 2, maxTeamSize: 4 };

function member(index: number, overrides: Partial<Record<'name' | 'rollNumber' | 'email' | 'yearOfStudy' | 'github', string>> = {}) {
  const base = { name: `Sample Member ${index}`, rollNumber: `2024imt-0${index}0`, email: `Sample${index}@IIITM.ac.in`, yearOfStudy: '2', github: '', ...overrides };
  return Object.fromEntries(Object.entries(base).map(([field, value]) => [memberField(index, field as keyof typeof base), value]));
}

function registration(count: number, extra: Record<string, string> = {}) {
  const values: Record<string, string> = {
    teamName: '  Sample Team  ',
    problem: 'The mess menu is only on paper.',
    idea: 'A small web app that shows it.',
    leaderPhone: '98765 43210',
    consent: 'on',
    memberCount: String(count),
  };
  for (let index = 0; index < count; index++) Object.assign(values, member(index));
  return { ...values, ...extra };
}

describe('parseRegistration', () => {
  it('accepts a full team and normalises it', () => {
    const result = parseRegistration(registration(2, { [memberField(1, 'github')]: 'https://github.com/octocat/' }), sizes);
    expect('data' in result).toBe(true);
    if (!('data' in result)) return;
    expect(result.data.teamName).toBe('Sample Team');
    expect(result.data.leaderPhone).toBe('9876543210');
    expect(result.data.members.map((entry) => [entry.rollNumber, entry.email, entry.github])).toEqual([
      ['2024IMT-000', 'sample0@iiitm.ac.in', null],
      ['2024IMT-010', 'sample1@iiitm.ac.in', 'octocat'],
    ]);
  });

  it('keeps teams within the size limits', () => {
    for (const count of [1, 5]) {
      const result = parseRegistration(registration(count), sizes);
      expect('fieldErrors' in result && result.fieldErrors.memberCount).toEqual(['Teams have 2 to 4 members.']);
    }
  });

  it('accepts college email addresses only', () => {
    const result = parseRegistration(registration(2, { [memberField(1, 'email')]: 'sample@gmail.com' }), sizes);
    expect('fieldErrors' in result && result.fieldErrors[memberField(1, 'email')]).toEqual(['Use the @iiitm.ac.in address.']);
  });

  it('catches the same person twice in one team', () => {
    const result = parseRegistration(registration(3, { ...member(2, { rollNumber: '2024IMT-000', email: 'sample0@iiitm.ac.in' }) }), sizes);
    expect('fieldErrors' in result && result.fieldErrors).toEqual({
      [memberField(2, 'rollNumber')]: ['This roll number is already in the team.'],
      [memberField(2, 'email')]: ['This email is already in the team.'],
    });
  });

  it('needs the problem, the idea, a phone and consent', () => {
    const result = parseRegistration(registration(2, { problem: ' ', idea: '', leaderPhone: '123', consent: '' }), sizes);
    expect('fieldErrors' in result && Object.keys(result.fieldErrors).sort()).toEqual(['consent', 'idea', 'leaderPhone', 'problem']);
  });

  it('lists every field the largest team can send', () => {
    expect(registrationFields(4)).toContain(memberField(3, 'github'));
    expect(registrationFields(4)).not.toContain(memberField(4, 'name'));
  });
});

describe('isRegistrationOpen', () => {
  const now = new Date('2026-12-20T12:00:00Z');
  it('is closed until an admin opens it, and after the closing time', () => {
    expect(isRegistrationOpen(null, now)).toBe(false);
    expect(isRegistrationOpen({ is_open: false, registration_closes_at: null }, now)).toBe(false);
    expect(isRegistrationOpen({ is_open: true, registration_closes_at: null }, now)).toBe(true);
    expect(isRegistrationOpen({ is_open: true, registration_closes_at: '2026-12-21T00:00:00Z' }, now)).toBe(true);
    expect(isRegistrationOpen({ is_open: true, registration_closes_at: '2026-12-20T11:59:00Z' }, now)).toBe(false);
  });
});

describe('hackathon settings', () => {
  const settings = {
    isOpen: true, title: 'TES Hackathon', tagline: 'Solve a campus problem.', about: 'About.', schedule: 'Online.',
    startsOn: '2026-12-26', endsOn: '2027-01-02', registrationClosesAt: '2026-12-24T23:59', minTeamSize: '2', maxTeamSize: '4', prizes: 'Prizes',
  };

  it('reads the closing time as India time', () => {
    expect(hackathonSettingsSchema.parse(settings).registrationClosesAt).toBe('2026-12-24T18:29:00.000Z');
  });

  it('keeps sizes and dates in order', () => {
    const result = hackathonSettingsSchema.safeParse({ ...settings, minTeamSize: '5', endsOn: '2026-12-01' });
    expect(result.success ? [] : result.error.issues.map((issue) => issue.path[0]).sort()).toEqual(['endsOn', 'maxTeamSize']);
  });

  it('describes team sizes and prize lines', () => {
    expect(describeTeamSize(2, 4)).toBe('Teams of 2 to 4');
    expect(describeTeamSize(1, 4)).toBe('Solo or teams up to 4');
    expect(describeTeamSize(3, 3)).toBe('Teams of 3');
    expect(prizeLines('Prizes\n\n  Certificates  \n')).toEqual(['Prizes', 'Certificates']);
  });
});
