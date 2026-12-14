import { describe, expect, it } from 'vitest';
import { announcementTitle, formatCount, formatDate, formatEventDates, formatStoryDate, formatStoryDates, indiaToday, initials, ordinal, splitEvents, weekStart } from '@/lib/format';

describe('formatStoryDate', () => {
  it('formats ISO dates the way the reading list shows them', () => {
    expect(formatStoryDate('2026-01-30')).toBe('30 JAN 2026');
    expect(formatStoryDate('2026-12-01')).toBe('01 DEC 2026');
  });
});

describe('initials', () => {
  it('skips honorifics and uses the first and last name', () => {
    expect(initials('Aman Dabral')).toBe('AD');
    expect(initials('Dr. Rahul Kala')).toBe('RK');
    expect(initials('Rohinth')).toBe('R');
    expect(initials('  ')).toBe('');
  });
});

describe('formatDate', () => {
  it('writes a dashboard date without a leading zero', () => {
    expect(formatDate('2026-01-30')).toBe('30 Jan 2026');
    expect(formatDate('2026-12-01')).toBe('1 Dec 2026');
  });

  it('ignores a time part', () => {
    expect(formatDate('2026-12-01T23:30:00Z')).toBe('1 Dec 2026');
  });
});

describe('ordinal', () => {
  it('pads to two digits without truncating larger numbers', () => {
    expect(ordinal(1)).toBe('01');
    expect(ordinal(12)).toBe('12');
    expect(ordinal(100)).toBe('100');
  });
});

describe('announcementTitle', () => {
  it('joins the two title lines', () => {
    expect(announcementTitle({ title: 'Tech', titleEmphasis: 'Lekhan.' })).toBe('Tech Lekhan.');
    expect(announcementTitle({ title: 'Hackathon', titleEmphasis: null })).toBe('Hackathon');
  });
});

describe('weekStart', () => {
  it('returns the Tuesday on or before a date', () => {
    expect(weekStart('2026-10-13')).toBe('2026-10-13');
    expect(weekStart('2026-10-14')).toBe('2026-10-13');
    expect(weekStart('2026-10-19')).toBe('2026-10-13');
    expect(weekStart('2027-01-01')).toBe('2026-12-29');
  });
});

describe('formatCount', () => {
  it('shortens thousands without rounding up', () => {
    expect([0, 950, 1000, 1299, 9999, 25_900].map(formatCount)).toEqual(['0', '950', '1k', '1.2k', '9.9k', '25k']);
  });
});

describe('formatEventDates', () => {
  it('shows one day once', () => {
    expect(formatEventDates('2026-12-14', null)).toBe('14 Dec 2026');
    expect(formatEventDates('2026-12-14', '2026-12-14')).toBe('14 Dec 2026');
  });

  it('shares the month and year of a range where it can', () => {
    expect(formatEventDates('2026-12-14', '2026-12-15')).toBe('14–15 Dec 2026');
    expect(formatEventDates('2026-11-30', '2026-12-02')).toBe('30 Nov – 2 Dec 2026');
    expect(formatEventDates('2026-12-30', '2027-01-02')).toBe('30 Dec 2026 – 2 Jan 2027');
  });
});

describe('indiaToday', () => {
  it('turns over at midnight in India, not in UTC', () => {
    expect(indiaToday(new Date('2026-12-13T18:29:00Z'))).toBe('2026-12-13');
    expect(indiaToday(new Date('2026-12-13T18:31:00Z'))).toBe('2026-12-14');
  });
});

describe('splitEvents', () => {
  const event = (id: string, startsOn: string, endsOn: string | null = null) => ({ id, startsOn, endsOn });

  it('keeps an event upcoming until its last day is over', () => {
    const { upcoming, past } = splitEvents([event('old', '2026-10-01'), event('running', '2026-12-13', '2026-12-15'), event('today', '2026-12-14'), event('later', '2027-01-10')], '2026-12-14');
    expect(upcoming.map((item) => item.id)).toEqual(['running', 'today', 'later']);
    expect(past.map((item) => item.id)).toEqual(['old']);
  });

  it('lists past events latest first', () => {
    const { past } = splitEvents([event('sep', '2026-09-01'), event('oct', '2026-10-24'), event('aug', '2026-08-15')], '2026-12-14');
    expect(past.map((item) => item.id)).toEqual(['oct', 'sep', 'aug']);
  });
});

describe('formatStoryDates', () => {
  it('writes event days like the reading list does', () => {
    expect(formatStoryDates('2026-12-05', null)).toBe('05 DEC 2026');
    expect(formatStoryDates('2026-12-14', '2026-12-15')).toBe('14–15 DEC 2026');
    expect(formatStoryDates('2026-11-30', '2026-12-02')).toBe('30 NOV – 02 DEC 2026');
    expect(formatStoryDates('2026-12-30', '2027-01-02')).toBe('30 DEC 2026 – 02 JAN 2027');
  });
});
