import { requireAdmin } from '@/lib/auth';
import { hackathonStatusLabel } from '@/lib/hackathon/options';
import { yearLabel } from '@/lib/recruitment/options';

/**
 * One CSV cell. Quotes every value, and keeps spreadsheets from reading a cell
 * that starts with =, +, - or @ as a formula.
 */
function cell(value: string | number | null | undefined): string {
  let text = value == null ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

/** Every participant, one row each, for certificates and contact lists. Admins only. */
export async function GET() {
  const { supabase } = await requireAdmin();
  const { data: teams, error } = await supabase
    .from('hackathon_teams')
    .select('name, status, problem, idea, idea_slides_name, showcase_agreed_at, community_joined_at, wants_mentor, created_at, hackathon_members(position, name, roll_number, year_of_study, email, phone, github)')
    .order('created_at', { ascending: true })
    .order('position', { referencedTable: 'hackathon_members' });
  if (error) return new Response('The registrations could not be loaded.', { status: 500 });

  const header = ['Team', 'Status', 'Registered', 'Role', 'Name', 'Roll number', 'Year', 'Email', 'Phone', 'GitHub', 'Problem', 'Idea', 'Slides', 'Showcase agreed', 'Joined community', 'Wants a mentor'];
  const rows = teams.flatMap((team) => team.hackathon_members.map((member) => [
    team.name,
    hackathonStatusLabel(team.status),
    team.created_at.slice(0, 10),
    team.hackathon_members.length === 1 ? 'Solo' : member.position === 0 ? 'Leader' : 'Member',
    member.name,
    member.roll_number,
    yearLabel(member.year_of_study),
    member.email,
    member.phone,
    member.github,
    team.problem,
    team.idea,
    team.idea_slides_name,
    team.showcase_agreed_at?.slice(0, 10) ?? '',
    team.community_joined_at?.slice(0, 10) ?? '',
    team.wants_mentor == null ? 'Not asked' : team.wants_mentor ? 'Yes' : 'No',
  ]));
  // The byte order mark lets Excel read the names as UTF-8.
  const csv = '﻿' + [header, ...rows].map((row) => row.map(cell).join(',')).join('\r\n');
  const date = new Date().toISOString().slice(0, 10);
  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="hackathon-registrations-${date}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}
