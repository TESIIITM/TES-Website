const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

/** `2026-01-30` → `30 JAN 2026`. Parsed by hand so it never shifts with the time zone. */
export function formatStoryDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-');
  return `${day} ${MONTHS[Number(month) - 1]} ${year}`;
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** `2026-01-30` → `30 Jan 2026`, for the dashboard. Parsed by hand like formatStoryDate. */
export function formatDate(isoDate: string): string {
  const [year, month, day] = isoDate.slice(0, 10).split('-');
  return `${Number(day)} ${MONTH_NAMES[Number(month) - 1]} ${year}`;
}

/** The Tuesday on or before a date, as `YYYY-MM-DD`. Weekly news goes out on Tuesdays and is grouped by it. */
export function weekStart(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 5) % 7));
  return date.toISOString().slice(0, 10);
}

/** Short counts for stats: 950 → `950`, 1234 → `1.2k`, 25000 → `25k`. */
export function formatCount(value: number): string {
  if (value < 1000) return String(value);
  const thousands = value / 1000;
  return `${thousands < 10 ? Math.floor(thousands * 10) / 10 : Math.floor(thousands)}k`;
}

/** Initials for a portrait placeholder, skipping titles such as "Dr.". */
export function initials(name: string): string {
  const words = name.split(/\s+/).filter((word) => word && !word.endsWith('.'));
  if (words.length === 0) return '';
  const first = words[0][0];
  const last = words.length > 1 ? words[words.length - 1][0] : '';
  return `${first}${last}`.toUpperCase();
}

/** Two-digit index used throughout the design: 1 → `01`. */
export function ordinal(index: number): string {
  return String(index).padStart(2, '0');
}

/**
 * An event's days: `14 Dec 2026`, `14–15 Dec 2026`, `30 Nov – 2 Dec 2026` or
 * `30 Dec 2026 – 2 Jan 2027`. A one-day event may repeat its start as its end.
 */
export function formatEventDates(startsOn: string, endsOn: string | null): string {
  if (!endsOn || endsOn === startsOn) return formatDate(startsOn);
  const [startYear, startMonth, startDay] = startsOn.split('-');
  if (startYear !== endsOn.slice(0, 4)) return `${formatDate(startsOn)} – ${formatDate(endsOn)}`;
  if (startMonth !== endsOn.slice(5, 7)) return `${Number(startDay)} ${MONTH_NAMES[Number(startMonth) - 1]} – ${formatDate(endsOn)}`;
  return `${Number(startDay)}–${formatDate(endsOn)}`;
}

/** An event's days in the public site's style, like formatStoryDate: `05 DEC 2026`, `14–15 DEC 2026`. */
export function formatStoryDates(startsOn: string, endsOn: string | null): string {
  if (!endsOn || endsOn === startsOn) return formatStoryDate(startsOn);
  const [startYear, startMonth, startDay] = startsOn.split('-');
  if (startYear !== endsOn.slice(0, 4)) return `${formatStoryDate(startsOn)} – ${formatStoryDate(endsOn)}`;
  if (startMonth !== endsOn.slice(5, 7)) return `${startDay} ${MONTHS[Number(startMonth) - 1]} – ${formatStoryDate(endsOn)}`;
  return `${startDay}–${formatStoryDate(endsOn)}`;
}

/** Today in India as `YYYY-MM-DD`, which decides whether an event is coming up or over. */
export function indiaToday(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(now);
}

/** Events still running or ahead, soonest first, and those over, latest first. */
export function splitEvents<T extends { startsOn: string; endsOn: string | null }>(events: T[], today: string): { upcoming: T[]; past: T[] } {
  const isOver = (event: T) => (event.endsOn ?? event.startsOn) < today;
  const upcoming = events.filter((event) => !isOver(event)).sort((a, b) => a.startsOn.localeCompare(b.startsOn));
  const past = events.filter(isOver).sort((a, b) => b.startsOn.localeCompare(a.startsOn));
  return { upcoming, past };
}

/** "Tech" + "Lekhan." → "Tech Lekhan." */
export function announcementTitle({ title, titleEmphasis }: { title: string; titleEmphasis: string | null }): string {
  return titleEmphasis ? `${title} ${titleEmphasis}` : title;
}
