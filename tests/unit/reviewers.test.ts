import { describe, expect, it } from 'vitest';
import { describeReach, describeTeams, describeVisibleYears, seesAllTeams, REVIEWER_YEARS, temporaryPassword, visibleYears, yearRank } from '@/lib/reviewers';
import { newReviewerSchema } from '@/lib/validation';

describe('visibleYears', () => {
  it('shows a reviewer only the years before theirs', () => {
    expect(visibleYears('2')).toEqual(['1']);
    expect(visibleYears('3')).toEqual(['1', '2']);
    expect(visibleYears('5')).toEqual(['1', '2', '3', '4']);
  });

  it('treats postgraduates as senior to every undergraduate year', () => {
    expect(yearRank('pg')).toBeGreaterThan(yearRank('5'));
    expect(visibleYears('pg')).toEqual(['1', '2', '3', '4', '5']);
  });

  it('never includes batchmates', () => {
    for (const year of REVIEWER_YEARS) expect(visibleYears(year.value)).not.toContain(year.value);
  });
});

describe('describeVisibleYears', () => {
  it('reads naturally', () => {
    expect(describeVisibleYears('2')).toBe('1st year');
    expect(describeVisibleYears('3')).toBe('1st and 2nd year');
    expect(describeVisibleYears('4')).toBe('1st, 2nd and 3rd year');
  });
});

describe('describeTeams', () => {
  it('names one team or several, in a fixed order', () => {
    expect(describeTeams(['technical'])).toBe('Technical team');
    expect(describeTeams(['design', 'technical'])).toBe('Technical and design teams');
    expect(describeTeams(['promotions', 'design', 'operations'])).toBe('Operations, design and promotions teams');
    expect(describeTeams(['mentor', 'technical'])).toBe('Technical and mentor teams');
  });
});

describe('seesAllTeams', () => {
  it('opens every team from 3rd year up', () => {
    expect(seesAllTeams('2')).toBe(false);
    for (const year of ['3', '4', '5', 'pg']) expect(seesAllTeams(year)).toBe(true);
    expect(describeReach(['technical'], '2')).toBe('Technical team');
    expect(describeReach(['technical'], '3')).toBe('All teams');
  });
});

describe('temporaryPassword', () => {
  it('is 20 characters without look-alike letters', () => {
    for (let i = 0; i < 50; i++) {
      const password = temporaryPassword();
      expect(password).toHaveLength(20);
      expect(password).toMatch(/^[a-km-zA-HJ-NP-Z2-9]+$/);
    }
  });

  it('is different every time', () => {
    expect(new Set(Array.from({ length: 50 }, temporaryPassword)).size).toBe(50);
  });
});

describe('newReviewerSchema', () => {
  const valid = { name: 'Asha', email: ' Asha@IIITM.ac.in ', teams: 'technical', yearOfStudy: '3' };

  it('accepts a reviewer and lowercases the email', () => {
    expect(newReviewerSchema.parse(valid).email).toBe('asha@iiitm.ac.in');
  });

  it('takes several teams and drops repeats', () => {
    expect(newReviewerSchema.parse({ ...valid, teams: 'technical,design,technical' }).teams).toEqual(['technical', 'design']);
    expect(newReviewerSchema.parse({ ...valid, teams: 'mentor' }).teams).toEqual(['mentor']);
  });

  it('rejects first years, no team and unknown teams', () => {
    expect(newReviewerSchema.safeParse({ ...valid, yearOfStudy: '1' }).success).toBe(false);
    expect(newReviewerSchema.safeParse({ ...valid, teams: '' }).success).toBe(false);
    expect(newReviewerSchema.safeParse({ ...valid, teams: 'technical,domain_lead' }).success).toBe(false);
  });
});
