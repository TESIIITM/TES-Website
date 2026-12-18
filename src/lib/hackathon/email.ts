import { emailLogo, escapeHtml } from '@/lib/recruitment/email-template';

export type Email = { subject: string; text: string; html: string };

const firstNameOf = (name: string) => name.trim().split(/\s+/)[0] || name.trim();
/** The logo is served by the site itself, next to the link in the email. Email apps do not show SVG, so it is a PNG. */
const logoFor = (link: string) => new URL('/assets/email-logo.png', link).toString();

const paragraph = (words: string, style = 'margin:0 0 16px;font-size:15px;line-height:1.6;') => `<p style="${style}">${escapeHtml(words)}</p>`;
const note = (words: string) => paragraph(words, 'margin:0 0 16px;font-size:13px;line-height:1.6;color:#5c5b57;');
const button = (link: string, label: string) =>
  `<p style="margin:0 0 20px;"><a href="${escapeHtml(link)}" style="display:inline-block;padding:12px 22px;border-radius:999px;background:#1b1b1b;color:#ffffff;font-size:15px;font-weight:bold;text-decoration:none;">${escapeHtml(label)}</a></p>`;
/** Where further updates are shared, with the invite as a link; empty when no community link is set. */
const COMMUNITY_WORDS = 'All further updates about the hackathon are shared in the TES community groups. If you have not joined yet, join here:';
const communityText = (link?: string | null) => (link ? [`${COMMUNITY_WORDS} ${link}`] : []);
const communityHtml = (link?: string | null) => (link
  ? `<p style="margin:0 0 16px;font-size:15px;line-height:1.6;">${escapeHtml(COMMUNITY_WORDS)} <a href="${escapeHtml(link)}" style="color:#0969da;">join the TES community</a>.</p>`
  : '');
/** Paragraphs and <br> rather than white-space: pre-wrap, which Gmail ignores. */
const quoted = (words: string) => `<div style="margin:0 0 20px;padding:16px 18px 2px;border-left:3px solid #1b1b1b;background:#f4f3ef;">
        ${words.split(/\n{2,}/).map((block) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.65;">${block.split('\n').map(escapeHtml).join('<br>')}</p>`).join('\n        ')}
      </div>`;
/** Label and value rows, as a table so every email app lays them out the same. */
const rows = (entries: [string, string][]) => `<table role="presentation" style="width:100%;margin:0 0 20px;border-collapse:collapse;font-size:14px;line-height:1.5;">
        ${entries.map(([label, value]) => `<tr><td style="width:110px;padding:8px 12px 8px 0;border-top:1px solid #e6e4dd;color:#5c5b57;vertical-align:top;">${escapeHtml(label)}</td><td style="padding:8px 0;border-top:1px solid #e6e4dd;vertical-align:top;">${escapeHtml(value).replace(/\n/g, '<br>')}</td></tr>`).join('\n        ')}
      </table>`;

function layout(logoLink: string, name: string, body: string): string {
  return `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:24px;background:#f4f3ef;font-family:Arial,Helvetica,sans-serif;color:#1b1b1b;">
    <div style="max-width:560px;margin:0 auto;padding:32px;background:#ffffff;border:1px solid #dddcd6;">
      ${emailLogo(logoFor(logoLink))}
      <p style="margin:0 0 16px;font-size:16px;">Hi ${escapeHtml(firstNameOf(name))},</p>
      ${body}
      <p style="margin:24px 0 0;font-size:15px;line-height:1.6;">Regards,<br><strong>Team TES</strong><br>The Enigma Society</p>
    </div>
  </body>
</html>`;
}

const signOff = 'Regards,\nTeam TES\nThe Enigma Society';

type ReplyEmail = { name: string; subject: string; reply: string; link: string; event: string };

/**
 * The email an asker receives when an organiser replies: the reply in full,
 * and their private link for answering back on the site.
 */
export function questionReplyEmail({ name, subject, reply, link, event }: ReplyEmail): Email {
  const intro = `Team TES has replied to your ${event} question, “${subject}”:`;
  const followUp = 'To answer back, use your private link. Replying to this email will not add to your question.';
  const keep = 'Only people with this link can see your question, so keep it to yourself.';
  return {
    subject: `Re: ${subject}`,
    text: [`Hi ${firstNameOf(name)},`, intro, reply, followUp, link, keep, signOff].join('\n\n'),
    html: layout(link, name, `${paragraph(intro)}
      ${quoted(reply)}
      ${paragraph(followUp)}
      ${button(link, 'Open your question')}
      ${note(keep)}`),
  };
}

export type RegisteredMember = { name: string; year: string; roll: string; email: string };

type RegistrationEmail = {
  leader: string;
  team: string;
  problem: string;
  /** The name of the uploaded slides, if any. */
  slides?: string | null;
  /** Whether the team asked for a mentor; null for teams from before the question. */
  mentor?: boolean | null;
  members: RegisteredMember[];
  /** The leader's private edit link. */
  link: string;
  /** "22 Dec, 11:59 pm", or null when no closing time is set. */
  closesAt: string | null;
  /** "25 Dec", or null. */
  shortlistOn: string | null;
  updated?: boolean;
  /** The hackathon's name, from its settings. */
  event: string;
  /** The TES community invite, from the settings. */
  community?: string | null;
};

/**
 * The confirmation the team leader receives after registering, or after editing
 * the registration: the team as saved, what happens next, and the edit link.
 */
export function registrationEmail({ leader, team, problem, slides, mentor, members, link, closesAt, shortlistOn, updated, event, community }: RegistrationEmail): Email {
  // One person on their own: the email speaks to them, not to a team.
  const solo = members.length === 1;
  const intro = updated
    ? solo ? `You changed your registration for ${event}. This is your entry as it stands now.` : `You changed your team's registration for ${event}. This is the team as it stands now.`
    : solo ? `You are registered for ${event}, the TES hackathon, on your own. This is what we have.` : `Your team is registered for ${event}, the TES hackathon. This is what we have.`;
  const details: [string, string][] = [
    [solo ? 'Entry' : 'Team', team],
    ['Problem', problem],
    ...(slides ? [['Slides', slides] as [string, string]] : []),
    ...members.map((member, index): [string, string] => [solo ? 'You' : index === 0 ? 'Leader' : `Member ${index + 1}`, `${member.name}\n${[member.year, member.roll, member.email].filter(Boolean).join(' · ')}`]),
    ...(mentor == null ? [] : [['Mentor', mentor ? 'Yes, you asked for a mentor' : 'No'] as [string, string]]),
  ];
  const changes = solo ? 'your entry or the problem' : 'the team, the problem or the members';
  const editing = `You can change ${changes} until registration closes${closesAt ? ` on ${closesAt}` : ''}, from your private link.`;
  const heard = solo ? 'If you are shortlisted, you hear by email and phone.' : 'Shortlisted teams hear by email and phone.';
  const next = `TES reads every registration and announces the shortlist ${shortlistOn ? `on ${shortlistOn}` : 'after registration closes'}. ${heard}`;
  const keep = `Anyone with this link can change your registration, so keep it to yourself.${solo ? '' : ` ${updated ? 'Anyone new to the team' : 'Each member'} has been told they are on the team.`}`;
  const detailText = details.map(([label, value]) => `${label}: ${value.replace(/\n/g, ' — ')}`).join('\n');
  return {
    subject: updated ? `${team}: registration updated` : solo ? `You are registered for ${event}` : `${team} is registered for ${event}`,
    text: [`Hi ${firstNameOf(leader)},`, intro, detailText, editing, link, next, ...communityText(community), keep, signOff].join('\n\n'),
    html: layout(link, leader, `${paragraph(intro)}
      ${rows(details)}
      ${paragraph(editing)}
      ${button(link, 'Edit your registration')}
      ${paragraph(next)}
      ${communityHtml(community)}
      ${note(keep)}`),
  };
}

type MemberEmail = { name: string; team: string; leader: string; leaderEmail: string; page: string; closesAt: string | null; event: string; community?: string | null };

/**
 * The note every other member receives: they are on a team, who registered them,
 * and what to do if that is a mistake. It carries no edit link.
 */
export function memberNoticeEmail({ name, team, leader, leaderEmail, page, closesAt, event, community }: MemberEmail): Email {
  const intro = `${leader} has registered you as a member of ${team} for ${event}, the TES hackathon.`;
  const changes = `Changes to the team go through your team leader${closesAt ? `, until registration closes on ${closesAt}` : ''}: ${leaderEmail}.`;
  const mistake = 'Not expecting this? Each student can be on one team only, so tell your team leader or ask the organisers from the hackathon page.';
  return {
    subject: `You are on ${team} for ${event}`,
    text: [`Hi ${firstNameOf(name)},`, intro, changes, page, ...communityText(community), mistake, signOff].join('\n\n'),
    html: layout(page, name, `${paragraph(intro)}
      ${paragraph(changes)}
      ${button(page, 'The rules and timeline')}
      ${communityHtml(community)}
      ${note(mistake)}`),
  };
}
