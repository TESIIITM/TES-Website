import { describe, expect, it } from 'vitest';
import { describeTeamSize, hackathonTimeline, isRegistrationOpen, memberField, opensLater, parseJudging, prizeLines } from '@/lib/hackathon/options';
import { memberNoticeEmail, questionReplyEmail, registrationEmail } from '@/lib/hackathon/email';
import { hackathonSettingsSchema, parseRegistration, questionSchema, registrationFields } from '@/lib/hackathon/validation';

const sizes = { minTeamSize: 2, maxTeamSize: 4 };

function member(index: number, overrides: Partial<Record<'name' | 'rollNumber' | 'email' | 'yearOfStudy' | 'github', string>> = {}) {
  const base = { name: `Sample Member ${index}`, rollNumber: `2024imt-0${index}0`, email: `Sample${index}@IIITM.ac.in`, yearOfStudy: '2', github: `sample-${index}`, ...overrides };
  return Object.fromEntries(Object.entries(base).map(([field, value]) => [memberField(index, field as keyof typeof base), value]));
}

function registration(count: number, extra: Record<string, string> = {}) {
  const values: Record<string, string> = {
    teamName: '  Sample Team  ',
    problemTitle: ' Mess menu on paper ',
    ideaSlidesPath: 'pending/0f8c2b1e-7a8d-4c4e-9f1b-2b6a3c9d1e00/pitch.pdf',
    ideaSlidesName: 'Pitch.pdf',
    problem: 'The mess menu is only on paper.',
    idea: 'A small web app that shows it.',
    leaderPhone: '98765 43210',
    consent: 'on',
    showcase: 'on',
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
      ['2024IMT-000', 'sample0@iiitm.ac.in', 'sample-0'],
      ['2024IMT-010', 'sample1@iiitm.ac.in', 'octocat'],
    ]);
  });

  it('keeps teams within the size limits', () => {
    for (const count of [1, 5]) {
      const result = parseRegistration(registration(count), sizes);
      expect('fieldErrors' in result && result.fieldErrors.memberCount).toEqual(['Teams have 2 to 4 members.']);
    }
  });

  it('accepts a solo entry when the smallest team is 1, and reads the mentor tick', () => {
    const solo = { minTeamSize: 1, maxTeamSize: 4 };
    const result = parseRegistration(registration(1, { mentor: 'on' }), solo);
    expect('data' in result && result.data.members.length).toBe(1);
    expect('data' in result && result.data.mentor).toBe(true);
    const without = parseRegistration(registration(2), solo);
    expect('data' in without && without.data.mentor).toBe(false);
    const tooMany = parseRegistration(registration(5), solo);
    expect('fieldErrors' in tooMany && tooMany.fieldErrors.memberCount).toEqual(['Take part on your own, or in a team of up to 4.']);
    const none = parseRegistration(registration(0), solo);
    expect('fieldErrors' in none && none.fieldErrors.memberCount).toEqual(['Take part on your own, or in a team of up to 4.']);
  });

  it('lists the mentor tick among the form fields', () => {
    expect(registrationFields(1)).toContain('mentor');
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

  it('needs the problem and its title, the idea, a phone, consent and the showcase agreement', () => {
    const result = parseRegistration(registration(2, { problemTitle: 'ab', problem: ' ', idea: '', ideaSlidesPath: '', leaderPhone: '123', consent: '', showcase: '' }), sizes);
    expect('fieldErrors' in result && Object.keys(result.fieldErrors).sort()).toEqual(['consent', 'idea', 'leaderPhone', 'problem', 'problemTitle', 'showcase']);
  });

  it('needs the community box only once a community link is set', () => {
    expect('data' in parseRegistration(registration(2), sizes)).toBe(true);
    const asked = parseRegistration(registration(2), { ...sizes, communityRequired: true });
    expect('fieldErrors' in asked && Object.keys(asked.fieldErrors)).toEqual(['community']);
    const ticked = parseRegistration(registration(2, { community: 'on' }), { ...sizes, communityRequired: true });
    expect('data' in ticked && ticked.data.community).toBe(true);
  });

  it('takes the idea in words, as slides (new or kept from an earlier save), or both', () => {
    const slidesOnly = parseRegistration(registration(2, { idea: '' }), sizes);
    expect('data' in slidesOnly && [slidesOnly.data.problemTitle, slidesOnly.data.idea, slidesOnly.data.ideaSlidesName]).toEqual(['Mess menu on paper', null, 'Pitch.pdf']);
    const wordsOnly = parseRegistration(registration(2, { ideaSlidesPath: '', ideaSlidesName: '' }), sizes);
    expect('data' in wordsOnly && [wordsOnly.data.idea, wordsOnly.data.ideaSlidesPath]).toEqual(['A small web app that shows it.', null]);
    expect('data' in parseRegistration(registration(2, { idea: '', ideaSlidesPath: '', ideaSlidesName: '' }), { ...sizes, savedSlides: true })).toBe(true);
    const none = parseRegistration(registration(2, { idea: '  ', ideaSlidesPath: '', ideaSlidesName: '' }), sizes);
    expect('fieldErrors' in none && none.fieldErrors).toEqual({ idea: ['Describe your idea in a few lines, or upload slides.'] });
    const forged = parseRegistration(registration(2, { ideaSlidesPath: '../resumes/someone.pdf' }), sizes);
    expect('fieldErrors' in forged && forged.fieldErrors.ideaSlidesPath).toEqual(['Upload the slides again.']);
  });

  it("needs every member's GitHub username", () => {
    const result = parseRegistration(registration(2, { [memberField(1, 'github')]: ' ' }), sizes);
    expect('fieldErrors' in result && result.fieldErrors[memberField(1, 'github')]).toEqual(['Enter your GitHub username, e.g. octocat.']);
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

  it('is closed while the hackathon is hidden from the site', () => {
    expect(isRegistrationOpen({ is_open: true, is_public: false, registration_closes_at: null }, now)).toBe(false);
  });

  it('waits for the opening time', () => {
    const settings = { is_open: true, registration_opens_at: '2026-12-21T00:00:00Z', registration_closes_at: '2026-12-25T00:00:00Z' };
    expect(isRegistrationOpen(settings, now)).toBe(false);
    expect(opensLater(settings, now)).toBe(true);
    expect(isRegistrationOpen(settings, new Date('2026-12-22T00:00:00Z'))).toBe(true);
    expect(opensLater({ ...settings, is_open: false }, now)).toBe(false);
  });
});

describe('hackathon settings', () => {
  const settings = {
    isPublic: true, isOpen: true, title: 'campus/fix', tagline: 'Solve a campus problem.', about: 'About.', schedule: 'Online.',
    startsOn: '2026-12-26', endsOn: '2027-01-02', registrationOpensAt: '2026-12-14T00:00', registrationClosesAt: '2026-12-24T23:59', minTeamSize: '2', maxTeamSize: '4', prizes: 'Prizes',
    shortlistOn: '2026-12-25', submissionDueAt: '2027-01-02T23:59', finaleOn: '2027-01-17', finaleVenue: 'On campus',
    rules: 'Rule one\nRule two', siteButtonVisible: false, siteButtonLabel: 'campus/fix', siteButtonDetail: 'Register your team',
    popupVisible: false, popupTitle: 'Open', popupBody: 'Come build.', popupButtonLabel: 'Register', popupButtonHref: '/hackathon', judging: 'Execution | 60 | Does it work?\nPresentation | 40 | A clear demo.',
  };

  it('reads the closing time as India time', () => {
    expect(hackathonSettingsSchema.parse(settings).registrationClosesAt).toBe('2026-12-24T18:29:00.000Z');
  });

  it('opens registration before it closes', () => {
    const result = hackathonSettingsSchema.safeParse({ ...settings, registrationOpensAt: '2026-12-25T00:00' });
    expect(result.success ? [] : result.error.issues.map((issue) => issue.path[0])).toEqual(['registrationClosesAt']);
  });

  it('keeps sizes and dates in order', () => {
    const result = hackathonSettingsSchema.safeParse({ ...settings, minTeamSize: '5', endsOn: '2026-12-01' });
    expect(result.success ? [] : result.error.issues.map((issue) => issue.path[0]).sort()).toEqual(['endsOn', 'maxTeamSize']);
    const late = hackathonSettingsSchema.safeParse({ ...settings, finaleOn: '2027-01-01' });
    expect(late.success ? [] : late.error.issues.map((issue) => issue.path[0])).toEqual(['finaleOn']);
  });

  it('takes an https community link, or none', () => {
    expect(hackathonSettingsSchema.parse({ ...settings, communityUrl: '' }).communityUrl).toBeNull();
    expect(hackathonSettingsSchema.parse({ ...settings, communityUrl: ' https://chat.example.test/invite ' }).communityUrl).toBe('https://chat.example.test/invite');
    for (const link of ['http://chat.example.test', 'chat.example.test', 'javascript:alert(1)']) expect(hackathonSettingsSchema.safeParse({ ...settings, communityUrl: link }).success).toBe(false);
  });

  it('takes a site page or an https link for the popup button', () => {
    for (const href of ['/hackathon', '/hackathon#register', 'https://example.test/form']) expect(hackathonSettingsSchema.safeParse({ ...settings, popupButtonHref: href }).success).toBe(true);
    for (const href of ['hackathon', 'http://example.test', 'javascript:alert(1)', '/a b']) expect(hackathonSettingsSchema.safeParse({ ...settings, popupButtonHref: href }).success).toBe(false);
  });

  it('checks the judging criteria', () => {
    expect(parseJudging(settings.judging)).toEqual({ criteria: [
      { name: 'Execution', weight: 60, detail: 'Does it work?' },
      { name: 'Presentation', weight: 40, detail: 'A clear demo.' },
    ] });
    expect(parseJudging('Execution | 60 | Does it work?')).toEqual({ error: 'The weights add up to 60; they should add up to 100.' });
    expect(parseJudging('Execution, 100')).toEqual({ error: 'Line 1: write it as Name | weight | what the judges look for.' });
    expect(parseJudging('Execution | lots | Does it work?')).toEqual({ error: 'Line 1: the weight is a whole number from 1 to 100.' });
    const result = hackathonSettingsSchema.safeParse({ ...settings, judging: 'Execution | 50 | Works.' });
    expect(result.success ? [] : result.error.issues.map((issue) => issue.path[0])).toEqual(['judging']);
  });

  it('describes team sizes and prize lines', () => {
    expect(describeTeamSize(2, 4)).toBe('Teams of 2 to 4');
    expect(describeTeamSize(1, 4)).toBe('Solo or teams of up to 4');
    expect(describeTeamSize(3, 3)).toBe('Teams of 3');
    expect(prizeLines('Prizes\n\n  Certificates  \n')).toEqual(['Prizes', 'Certificates']);
  });
});

describe('hackathonTimeline', () => {
  const settings = {
    registration_opens_at: null as string | null, registration_closes_at: '2026-12-22T18:29:00Z', shortlist_on: '2026-12-25', starts_on: '2026-12-26', ends_on: '2027-01-10',
    submission_due_at: '2027-01-10T18:29:00Z', finale_on: '2027-01-17', finale_venue: 'On campus',
  };
  const states = (now: string) => hackathonTimeline(settings, new Date(now)).map((step) => `${step.key}:${step.state}${step.live ? ' live' : ''}`);

  it('starts with the opening when it is set', () => {
    const withOpening = { ...settings, registration_opens_at: '2026-12-13T18:30:00Z' };
    expect(hackathonTimeline(withOpening, new Date('2026-12-12T12:00:00Z')).map((step) => `${step.key}:${step.state}`).slice(0, 2)).toEqual(['opens:now', 'registration:next']);
  });

  it('lists the milestones in order, the next one marked', () => {
    expect(states('2026-12-12T12:00:00Z')).toEqual(['registration:now', 'shortlist:next', 'build:next', 'submission:next', 'finale:next']);
  });

  it('marks a milestone that is under way as live', () => {
    expect(states('2027-01-02T12:00:00Z')).toEqual(['registration:done', 'shortlist:done', 'build:now live', 'submission:next', 'finale:next']);
    expect(states('2027-02-01T12:00:00Z').every((state) => state.endsWith(':done'))).toBe(true);
  });

  it('leaves out milestones without dates', () => {
    expect(hackathonTimeline({ ...settings, shortlist_on: null, starts_on: null }, new Date('2026-12-12')).map((step) => step.key)).toEqual(['registration', 'submission', 'finale']);
  });
});

describe('questionSchema', () => {
  it('takes a college email only, and normalises it', () => {
    const question = { name: 'Sample Asker', email: ' Sample@IIITM.ac.in ', subject: 'Teams?', body: 'Can a team have 5?' };
    expect(questionSchema.parse(question).email).toBe('sample@iiitm.ac.in');
    const outside = questionSchema.safeParse({ ...question, email: 'sample@example.test', body: ' ' });
    expect(outside.success ? [] : outside.error.issues.map((issue) => issue.path[0]).sort()).toEqual(['body', 'email']);
  });
});

describe('questionReplyEmail', () => {
  it('carries the reply in full, escaped, with the private link', () => {
    const email = questionReplyEmail({ name: 'Sample Asker', subject: 'Teams?', reply: 'Yes.\n\n<b>Any</b> year & branch.', link: 'https://example.test/hackathon/questions/abc', event: 'campus/fix' });
    expect(email.subject).toBe('Re: Teams?');
    expect(email.text).toContain('Hi Sample,');
    expect(email.text).toContain('Yes.\n\n<b>Any</b> year & branch.');
    expect(email.text).toContain('https://example.test/hackathon/questions/abc');
    expect(email.html).toContain('&#60;b&#62;Any&#60;/b&#62; year &#38; branch.');
    expect(email.html).not.toContain('<b>Any</b>');
    expect(email.html).toContain('>Yes.</p>');
    expect(email.html).toContain('src="https://example.test/assets/email-logo.png"');
    expect(questionReplyEmail({ name: 'A', subject: 'B', reply: 'One\nTwo', link: 'https://example.test/q', event: 'campus/fix' }).html).toContain('One<br>Two');
  });
});

describe('team emails', () => {
  const members = [
    { name: 'Sample Leader', year: '2nd year', roll: '2024IMT-001', email: 'leader@iiitm.ac.in' },
    { name: 'Sample <b>Member</b>', year: '1st year', roll: '2025IMT-002', email: 'member@iiitm.ac.in' },
  ];
  const base = { leader: 'Sample Leader', team: 'Mess & Menu', problem: 'The menu is on paper.', members, link: 'https://example.test/hackathon/team/abc', closesAt: '22 Dec, 11:59 pm', shortlistOn: '25 Dec', event: 'campus/fix' };

  it('confirms the registration with the team, the dates and the edit link', () => {
    const email = registrationEmail(base);
    expect(email.subject).toBe('Mess & Menu is registered for campus/fix');
    expect(email.text).toContain('Hi Sample,');
    expect(email.text).toContain('until registration closes on 22 Dec, 11:59 pm');
    expect(email.text).toContain('announces the shortlist on 25 Dec');
    expect(email.text).toContain('https://example.test/hackathon/team/abc');
    expect(email.html).toContain('Edit your registration');
    expect(email.html).toContain('Mess &#38; Menu');
    expect(email.html).toContain('Sample &#60;b&#62;Member&#60;/b&#62;');
    expect(email.html).toContain('src="https://example.test/assets/email-logo.png"');
  });

  it('points to the community groups for further updates when a link is set', () => {
    expect(registrationEmail(base).text).not.toContain('community');
    const community = 'https://chat.example.test/invite?a=1&b=2';
    const leader = registrationEmail({ ...base, community });
    expect(leader.text).toContain(`shared in the TES community groups. If you have not joined yet, join here: ${community}`);
    expect(leader.html).toContain('href="https://chat.example.test/invite?a=1&#38;b=2"');
    const member = memberNoticeEmail({ name: 'Sample Member', team: 'Mess & Menu', leader: 'Sample Leader', leaderEmail: 'leader@iiitm.ac.in', page: 'https://example.test/hackathon', closesAt: null, event: 'campus/fix', community });
    expect(member.text).toContain(community);
  });

  it('says when the registration was changed', () => {
    expect(registrationEmail({ ...base, updated: true }).subject).toBe('Mess & Menu: registration updated');
  });

  it('speaks to a solo entrant, and shows the mentor answer when given', () => {
    const solo = registrationEmail({ ...base, members: base.members.slice(0, 1), mentor: true });
    expect(solo.subject).toBe('You are registered for campus/fix');
    expect(solo.text).toContain('on your own');
    expect(solo.text).toContain('Entry: Mess & Menu');
    expect(solo.text).toContain('Mentor: Yes, you asked for a mentor');
    expect(solo.text).not.toContain('has been told they are on the team');
    expect(registrationEmail(base).text).not.toContain('Mentor:');
    expect(registrationEmail({ ...base, mentor: false }).text).toContain('Mentor: No');
  });

  it('tells a member who registered them, without the edit link', () => {
    const email = memberNoticeEmail({ name: 'Sample Member', team: 'Mess & Menu', leader: 'Sample Leader', leaderEmail: 'leader@iiitm.ac.in', page: 'https://example.test/hackathon', closesAt: '22 Dec, 11:59 pm', event: 'campus/fix' });
    expect(email.subject).toBe('You are on Mess & Menu for campus/fix');
    expect(email.text).toContain('Sample Leader has registered you');
    expect(email.text).toContain('leader@iiitm.ac.in');
    expect(email.text).not.toContain('/hackathon/team/');
  });
});
