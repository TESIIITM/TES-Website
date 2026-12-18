import 'server-only';
import { createServiceClient } from '@/lib/supabase/server';
import { yearLabel } from '@/lib/recruitment/options';
import { sendMail } from '@/lib/recruitment/email';
import { memberNoticeEmail, registrationEmail } from './email';
import { HACKATHON_NAME, QUESTION_TOKEN, memberField, problemHeadline } from './options';

/** Edit links use the same shape of secret as question links. */
export const TEAM_TOKEN = QUESTION_TOKEN;

export function teamEditPath(token: string): string {
  return `/hackathon/team/${token}`;
}

const closingFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata' });
const dayFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

/**
 * A team and its members, for whoever holds its edit link. Read with the server's
 * key: visitors have no access to these tables, and the link opens this one team.
 */
export async function loadTeamByToken(token: string) {
  if (!TEAM_TOKEN.test(token)) return null;
  const client = createServiceClient();
  if (!client) return null;
  const { data, error } = await client
    .from('hackathon_teams')
    .select('id, name, problem_title, problem, idea, idea_slides_name, status, community_joined_at, wants_mentor, hackathon_members(name, roll_number, email, year_of_study, phone, github, position)')
    .eq('edit_token', token)
    .order('position', { referencedTable: 'hackathon_members' })
    .maybeSingle();
  if (error) throw new Error(`Could not load the team: ${error.message}`);
  return data;
}

type LoadedTeam = NonNullable<Awaited<ReturnType<typeof loadTeamByToken>>>;

/** The team as the registration form's fields, to fill the form for an edit. */
export function teamFormValues(team: LoadedTeam): Record<string, string> {
  const values: Record<string, string> = {
    teamName: team.name,
    problemTitle: team.problem_title ?? '',
    problem: team.problem,
    idea: team.idea ?? '',
    memberCount: String(team.hackathon_members.length),
    // Not a form field: tells the form which slides are already saved, which stay unless replaced.
    savedSlides: team.idea_slides_name ?? '',
  };
  // A team that has said it joined the community keeps the box ticked.
  if (team.community_joined_at) values.community = 'on';
  if (team.wants_mentor) values.mentor = 'on';
  team.hackathon_members.forEach((member, index) => {
    values[memberField(index, 'name')] = member.name;
    values[memberField(index, 'rollNumber')] = member.roll_number;
    values[memberField(index, 'email')] = member.email;
    values[memberField(index, 'yearOfStudy')] = member.year_of_study;
    values[memberField(index, 'github')] = member.github ?? '';
    if (index === 0) values.leaderPhone = member.phone ?? '';
  });
  return values;
}

/**
 * Emails a team after it registers or changes its registration: the leader gets
 * the confirmation with the edit link, and each other member (on an edit, each
 * new member) is told they are on the team. Never throws; the leader's email
 * is recorded on the team for the dashboard.
 */
export async function sendTeamEmails(teamId: string, origin: string, options: { updated: boolean; notify?: string[] }) {
  const client = createServiceClient();
  if (!client) return;
  const [team, settings] = await Promise.all([
    client.from('hackathon_teams')
      .select('name, problem_title, problem, idea_slides_name, wants_mentor, edit_token, hackathon_members(name, roll_number, email, year_of_study, position)')
      .eq('id', teamId)
      .order('position', { referencedTable: 'hackathon_members' })
      .maybeSingle(),
    client.from('hackathon_settings').select('title, registration_closes_at, shortlist_on, community_url').maybeSingle(),
  ]);
  if (team.error || !team.data) {
    console.error('Hackathon team emails: could not load the team', teamId, team.error?.message);
    return;
  }
  const [leader, ...others] = team.data.hackathon_members;
  if (!leader) return;
  const closesAt = settings.data?.registration_closes_at ? closingFormat.format(new Date(settings.data.registration_closes_at)) : null;
  const shortlistOn = settings.data?.shortlist_on ? dayFormat.format(new Date(settings.data.shortlist_on)) : null;

  const result = await sendMail(leader.email, registrationEmail({
    leader: leader.name,
    team: team.data.name,
    problem: problemHeadline(team.data, 120),
    slides: team.data.idea_slides_name,
    mentor: team.data.wants_mentor,
    members: team.data.hackathon_members.map((member) => ({ name: member.name, year: yearLabel(member.year_of_study), roll: member.roll_number, email: member.email })),
    link: `${origin}${teamEditPath(team.data.edit_token)}`,
    closesAt,
    shortlistOn,
    updated: options.updated,
    event: settings.data?.title ?? HACKATHON_NAME,
    community: settings.data?.community_url,
  }));
  if (result.status === 'failed') console.error('Hackathon confirmation email failed for team', teamId, result.error);
  await client.from('hackathon_teams').update({ email_status: result.status, email_error: result.status === 'failed' ? result.error : null }).eq('id', teamId);

  const notify = new Set(options.notify ?? others.map((member) => member.email));
  for (const member of others.filter((entry) => notify.has(entry.email))) {
    const notice = await sendMail(member.email, memberNoticeEmail({ name: member.name, team: team.data.name, leader: leader.name, leaderEmail: leader.email, page: `${origin}/hackathon`, closesAt, event: settings.data?.title ?? HACKATHON_NAME, community: settings.data?.community_url }));
    if (notice.status === 'failed') console.error('Hackathon member notice failed for team', teamId, notice.error);
  }
}
