import type { Metadata } from 'next';
import Link from 'next/link';
import { EmptyState, PageHeader } from '@/components/admin/page-header';
import { requireAdmin } from '@/lib/auth';
import { QUESTION_STATUSES, questionStatusLabel, type QuestionStatus } from '@/lib/hackathon/options';

export const metadata: Metadata = { title: 'Hackathon questions' };

const askedOn = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });

function truncate(text: string, max: number) {
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

export default async function HackathonQuestionsPage({ searchParams }: PageProps<'/admin/hackathon/questions'>) {
  const params = await searchParams;
  const status = QUESTION_STATUSES.some((entry) => entry.value === params.status) ? (params.status as QuestionStatus) : null;
  const query = typeof params.q === 'string' ? params.q.trim().slice(0, 80) : '';

  const { supabase } = await requireAdmin();
  const { data: questions, error } = await supabase
    .from('hackathon_questions')
    .select('id, name, email, subject, status, last_message_at, hackathon_question_messages(body, author, created_at)')
    .order('last_message_at', { ascending: false })
    .order('created_at', { referencedTable: 'hackathon_question_messages', ascending: false });
  if (error) throw error;

  const counts = Object.fromEntries(QUESTION_STATUSES.map((entry) => [entry.value, 0])) as Record<QuestionStatus, number>;
  for (const question of questions) counts[question.status as QuestionStatus]++;

  const needle = query.toLowerCase();
  const rows = questions
    .filter((question) => !status || question.status === status)
    .filter((question) => !needle || [question.name, question.email, question.subject].some((field) => field.toLowerCase().includes(needle)))
    // Questions waiting for a reply first, oldest wait at the top.
    .sort((a, b) => Number(b.status === 'waiting') - Number(a.status === 'waiting') || (a.status === 'waiting' ? a.last_message_at.localeCompare(b.last_message_at) : 0));

  const href = (nextStatus: string | null) => {
    const search = new URLSearchParams();
    if (nextStatus) search.set('status', nextStatus);
    if (query) search.set('q', query);
    const string = search.toString();
    return string ? `/admin/hackathon/questions?${string}` : '/admin/hackathon/questions';
  };

  return (
    <>
      <PageHeader
        title="Hackathon questions"
        description="Questions sent from /hackathon. Each asker sees only their own question, through a private link; any admin can reply here, and the reply is emailed to the asker."
        back={{ href: '/admin/hackathon', label: 'Hackathon' }}
      />

      <nav className="admin-filters" aria-label="Filter by status">
        <Link href={href(null)} aria-current={!status ? 'page' : undefined}>All <span>{questions.length}</span></Link>
        {QUESTION_STATUSES.map((entry) => (
          <Link key={entry.value} href={href(entry.value)} aria-current={status === entry.value ? 'page' : undefined}>{entry.label} <span>{counts[entry.value]}</span></Link>
        ))}
      </nav>
      <form className="admin-toolbar" action="/admin/hackathon/questions">
        {status && <input type="hidden" name="status" value={status} />}
        <label className="sr-only" htmlFor="q">Search questions</label>
        <input id="q" name="q" type="search" placeholder="Search subject, name, email" defaultValue={query} />
        <button className="admin-button admin-button-quiet" type="submit">Search</button>
      </form>

      {rows.length === 0 ? (
        <EmptyState>{questions.length === 0 ? 'No questions yet. They arrive from the form on /hackathon.' : 'No questions match these filters.'}</EmptyState>
      ) : (
        <ul className="admin-hack-teams">
          {rows.map((question) => {
            const latest = question.hackathon_question_messages[0];
            return (
              <li key={question.id}>
                <Link className="admin-hack-team" href={`/admin/hackathon/questions/${question.id}`}>
                  <div className="admin-hack-team-head">
                    <h2>{question.subject}</h2>
                    <span className="admin-status admin-application-status" data-status={question.status === 'waiting' ? 'pending' : question.status === 'closed' ? 'rejected' : 'shortlisted'}>{questionStatusLabel(question.status)}</span>
                  </div>
                  {latest && <p className="admin-hack-problem">{latest.author === 'admin' ? 'Admin: ' : ''}{truncate(latest.body, 180)}</p>}
                  <p className="admin-hack-meta">
                    {question.name} · {question.email} · {question.hackathon_question_messages.length} {question.hackathon_question_messages.length === 1 ? 'message' : 'messages'} · last {askedOn.format(new Date(question.last_message_at))}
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
