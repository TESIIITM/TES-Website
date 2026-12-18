import type { Metadata } from 'next';
import Link from 'next/link';
import { HackathonTabs } from '@/components/admin/hackathon-tabs';
import { EmptyState, PageHeader } from '@/components/admin/page-header';
import { ShareLink } from '@/components/share-link';
import { requireStaff } from '@/lib/auth';
import { createServiceClient } from '@/lib/supabase/server';
import { HACKATHON_NAME, HACKATHON_STATUSES, hackathonStatusLabel, isRegistrationOpen, problemHeadline, type HackathonStatus } from '@/lib/hackathon/options';
import { yearLabel } from '@/lib/recruitment/options';

export const metadata: Metadata = { title: 'Hackathon' };

const registeredOn = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });


export default async function HackathonPage({ searchParams }: PageProps<'/admin/hackathon'>) {
  const params = await searchParams;
  const status = HACKATHON_STATUSES.some((entry) => entry.value === params.status) ? (params.status as HackathonStatus) : null;
  const query = typeof params.q === 'string' ? params.q.trim().slice(0, 80) : '';

  // Reviewers read teams with the server's key, so their session is confirmed as still open first.
  const { supabase, isAdmin } = await requireStaff();
  if (!isAdmin) await requireStaff({ live: true });
  // Reviewers read teams through the server, limited to these columns; the rows also hold each team's edit link and the admins' notes.
  const reader = isAdmin ? supabase : createServiceClient();
  if (!reader) throw new Error('The hackathon teams cannot be read: the server key is missing.');
  const [settings, teams] = await Promise.all([
    supabase.from('hackathon_settings').select('is_open, registration_closes_at, min_team_size, max_team_size').maybeSingle(),
    reader.from('hackathon_teams')
      .select('id, name, problem_title, problem, status, wants_mentor, created_at, hackathon_members(name, roll_number, email, year_of_study, position)')
      .order('created_at', { ascending: false })
      .order('position', { referencedTable: 'hackathon_members' }),
  ]);
  if (teams.error) throw teams.error;

  const open = isRegistrationOpen(settings.data);
  const counts = Object.fromEntries(HACKATHON_STATUSES.map((entry) => [entry.value, 0])) as Record<HackathonStatus, number>;
  for (const team of teams.data) counts[team.status as HackathonStatus]++;
  const participants = teams.data.reduce((total, team) => total + team.hackathon_members.length, 0);
  const soloCount = teams.data.filter((team) => team.hackathon_members.length === 1).length;
  const mentorCount = teams.data.filter((team) => team.wants_mentor).length;

  const needle = query.toLowerCase();
  const rows = teams.data
    .filter((team) => !status || team.status === status)
    .filter((team) => !needle || [team.name, ...team.hackathon_members.flatMap((member) => [member.name, member.roll_number, member.email])].some((field) => field.toLowerCase().includes(needle)));

  const href = (nextStatus: string | null) => {
    const search = new URLSearchParams();
    if (nextStatus) search.set('status', nextStatus);
    if (query) search.set('q', query);
    const string = search.toString();
    return string ? `/admin/hackathon?${string}` : '/admin/hackathon';
  };

  return (
    <>
      <PageHeader title="Hackathon" />
      <HackathonTabs current="teams" />

      <div className="admin-recruit-bar">
        <span className="admin-status" data-published={open}>{open ? 'Registration open' : 'Registration closed'}</span>
        <span className="admin-muted">{teams.data.length} {teams.data.length === 1 ? 'entry' : 'entries'}{soloCount > 0 && ` (${soloCount} solo)`} · {participants} {participants === 1 ? 'participant' : 'participants'}{mentorCount > 0 && ` · ${mentorCount} ${mentorCount === 1 ? 'wants' : 'want'} a mentor`}</span>
        <Link className="admin-link" href="/hackathon" target="_blank">Open the page ↗</Link>
        <ShareLink path="/hackathon" label="Copy page link" title={HACKATHON_NAME} className="admin-link admin-share" />
        {isAdmin && teams.data.length > 0 && <a className="admin-link" href="/admin/hackathon/export" download>Download CSV</a>}
      </div>

      <nav className="admin-filters" aria-label="Filter by status">
        <Link href={href(null)} aria-current={!status ? 'page' : undefined}>All <span>{teams.data.length}</span></Link>
        {HACKATHON_STATUSES.map((entry) => (
          <Link key={entry.value} href={href(entry.value)} aria-current={status === entry.value ? 'page' : undefined}>{entry.label} <span>{counts[entry.value]}</span></Link>
        ))}
      </nav>
      <form className="admin-toolbar" action="/admin/hackathon">
        {status && <input type="hidden" name="status" value={status} />}
        <label className="sr-only" htmlFor="q">Search teams</label>
        <input id="q" name="q" type="search" placeholder="Search team, name, roll number, email" defaultValue={query} />
        <button className="admin-button admin-button-quiet" type="submit">Search</button>
      </form>

      {rows.length === 0 ? (
        <EmptyState>{teams.data.length === 0 ? (open ? 'No teams yet. Share the page link to get started.' : 'No teams yet. Turn on registration in Settings when you are ready.') : 'No teams match these filters.'}</EmptyState>
      ) : (
        <ul className="admin-hack-teams">
          {rows.map((team) => {
            const leader = team.hackathon_members.find((member) => member.position === 0);
            return (
              <li key={team.id}>
                <Link className="admin-hack-team" href={`/admin/hackathon/${team.id}`}>
                  <div className="admin-hack-team-head">
                    <h2>{team.name}</h2>
                    <span className="admin-status admin-application-status" data-status={team.status === 'registered' ? 'pending' : team.status === 'rejected' ? 'rejected' : 'shortlisted'}>{hackathonStatusLabel(team.status)}</span>
                  </div>
                  <p className="admin-hack-problem">{problemHeadline(team, 180)}</p>
                  <p className="admin-hack-meta">
                    {team.hackathon_members.length === 1
                      ? `Solo · ${leader ? `${leader.name}, ${yearLabel(leader.year_of_study)}` : 'unknown'}`
                      : `${team.hackathon_members.length} members · led by ${leader ? `${leader.name}, ${yearLabel(leader.year_of_study)}` : 'unknown'}`}
                    {team.wants_mentor && ' · wants a mentor'} · {registeredOn.format(new Date(team.created_at))}
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
