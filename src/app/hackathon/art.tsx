/* The line drawings on /hackathon, in the style of the /join form's (form-art.tsx). Decoration only. */

import type { ReactNode } from 'react';

const drawing = (children: ReactNode) => (
  <svg className="join-section-art" viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

export const ART = {
  // A campus building under a flag: the problem is on our own campus.
  about: drawing(<><path d="M10 52h44" /><path d="M14 52V30l18-11 18 11v22" /><path d="M22 52V38h8v14M36 38h8v8h-8z" /><path d="M32 19V8" /><path d="M32 8l10 3.5L32 15" /></>),
  // A branch of commits: the milestones in order.
  timeline: drawing(<><path d="M20 8v48" /><circle cx="20" cy="16" r="4" /><circle cx="20" cy="32" r="4" /><circle cx="20" cy="48" r="4" fill="currentColor" /><path d="M20 24c0 8 20 4 20 14v2" /><circle cx="40" cy="44" r="4" /><path d="M30 16h20M30 32h14" strokeDasharray="1.5 3" /></>),
  // A list with ticks.
  rules: drawing(<><rect x="12" y="8" width="40" height="48" rx="3" /><path d="M20 20l3 3 5-6M20 32l3 3 5-6M20 44l3 3 5-6" /><path d="M33 21h11M33 33h11M33 45h8" /></>),
  // A balance.
  judging: drawing(<><path d="M32 10v42M22 52h20" /><path d="M14 18h36" /><path d="M14 18L7 34h14zM50 18l-7 16h14z" /><path d="M7 34a7 4 0 0 0 14 0M43 34a7 4 0 0 0 14 0" /><circle cx="32" cy="10" r="2" /></>),
  // A lightbulb: the problem and the idea.
  team: drawing(<><path d="M32 8a15 15 0 0 0-9 27c2 1.6 3 4 3 6.5V45h12v-3.5c0-2.5 1-4.9 3-6.5a15 15 0 0 0-9-27z" /><path d="M26 50h12M28 55h8" /><path d="M32 45V31l-4-4M32 31l4-4" /></>),
  // Two ID cards: the people in the team.
  members: drawing(<><rect x="16" y="10" width="38" height="26" rx="3" /><rect x="8" y="26" width="38" height="26" rx="3" /><circle cx="19" cy="37" r="4.5" /><path d="M12 48c.5-3.6 3.3-6 7-6s6.5 2.4 7 6" /><path d="M31 35h9M31 41h7" /></>),
  // A pen over a line: sign and send.
  confirm: drawing(<><path d="M10 50h44" strokeDasharray="1.5 3" /><path d="M42 10l8 8-22 22-10 2 2-10z" /><path d="M38 14l8 8" /><path d="M12 44c6-6 9-6 9-2s5 2 8-1" /></>),
  // Two speech bubbles.
  questions: drawing(<><path d="M8 12h32a3 3 0 0 1 3 3v17a3 3 0 0 1-3 3H22l-8 7v-7H8a3 3 0 0 1-3-3V15a3 3 0 0 1 3-3z" /><path d="M47 24h9a3 3 0 0 1 3 3v15a3 3 0 0 1-3 3h-4v6l-7-6H32a3 3 0 0 1-3-3v-3" /><path d="M20 21c0-3 6-3 6 0 0 2-3 2.5-3 5M23 29v.5" /></>),
};

export type ArtKey = keyof typeof ART;

/** Little people, one per member, for the team size choices. */
export function PeopleGlyph({ count }: { count: number }) {
  return (
    <svg className="join-commit-glyph" viewBox="0 0 120 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true">
      {Array.from({ length: count }, (_, index) => {
        const x = 8 + index * 22;
        return <g key={index}><circle cx={x} cy="5" r="3" fill={index === 0 ? 'currentColor' : 'none'} /><path d={`M${x - 6} 15c.6-3.5 3-5.5 6-5.5s5.4 2 6 5.5`} /></g>;
      })}
    </svg>
  );
}

const prizeDrawing = (children: ReactNode) => (
  <svg className="hk-prize-art" viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

const PRIZE_ART = {
  // A cup on a stand.
  trophy: prizeDrawing(<><path d="M20 10h24v14a12 12 0 0 1-24 0z" /><path d="M20 15h-7c0 7 3 11 8 12M44 15h7c0 7-3 11-8 12" /><path d="M32 36v9M24 54h16M27 45h10v9H27z" /><path d="M27 17l3 3 6-7" strokeDasharray="1.5 2.5" /></>),
  // A certificate with a seal and ribbon.
  certificate: prizeDrawing(<><rect x="8" y="12" width="48" height="34" rx="3" /><path d="M16 21h24M16 27h18M16 33h12" /><circle cx="45" cy="38" r="6" /><path d="M41.5 43l-2.5 10 6-3.5 6 3.5-2.5-10" /></>),
  // A gift box: more to come.
  more: prizeDrawing(<><rect x="10" y="26" width="44" height="28" rx="2" /><path d="M8 18h48v8H8zM32 18v36" /><path d="M32 18c-4-8-14-9-14-3s10 3 14 3zM32 18c4-8 14-9 14-3s-10 3-14 3z" /></>),
  // A medal, for anything else.
  medal: prizeDrawing(<><path d="M22 8l8 18M42 8l-8 18M26 8h12" /><circle cx="32" cy="40" r="14" /><circle cx="32" cy="40" r="9" strokeDasharray="1.5 2.5" /><path d="M32 35l1.6 3.3 3.6.5-2.6 2.5.6 3.6-3.2-1.7-3.2 1.7.6-3.6-2.6-2.5 3.6-.5z" /></>),
};

/** A drawing for a prize line, matched by its words, as the home page matches domain drawings; admins can write any prize. */
export function PrizeArt({ text }: { text: string }) {
  const words = text.toLowerCase();
  if (/certificat/.test(words)) return PRIZE_ART.certificate;
  if (/prize|top|winner|cash|first|1st/.test(words)) return PRIZE_ART.trophy;
  if (/more|announce|surprise|goodies|swag/.test(words)) return PRIZE_ART.more;
  return PRIZE_ART.medal;
}
