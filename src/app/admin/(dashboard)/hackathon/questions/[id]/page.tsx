import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { DeleteButton } from '@/components/admin/delete-button';
import { PageHeader } from '@/components/admin/page-header';
import { requireStaff } from '@/lib/auth';
import { questionStatusLabel } from '@/lib/hackathon/options';
import { deleteQuestion, replyToQuestion, setQuestionStatus } from '../../actions';
import { QuestionReplyForm } from '../reply-form';

export const metadata: Metadata = { title: 'Hackathon query' };

const dateTime = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' });

const EMAIL_NOTE: Record<string, string> = {
  sent: 'Email sent',
  disabled: 'No email: not set up',
  failed: 'Email failed',
};

export default async function HackathonQuestionPage({ params }: PageProps<'/admin/hackathon/questions/[id]'>) {
  const { id } = await params;
  const { supabase, isAdmin } = await requireStaff();
  const { data: question } = await supabase
    .from('hackathon_questions')
    .select('id, name, email, subject, status, created_at, hackathon_question_messages(*)')
    .eq('id', id)
    .order('created_at', { referencedTable: 'hackathon_question_messages' })
    .maybeSingle();
  if (!question) notFound();
  const closed = question.status === 'closed';

  return (
    <>
      <PageHeader
        meta={questionStatusLabel(question.status)}
        title={question.subject}
        description={<>Asked {dateTime.format(new Date(question.created_at))} by {question.name} · <a className="admin-link" href={`mailto:${question.email}`}>{question.email}</a></>}
        back={{ href: '/admin/hackathon/questions', label: 'Queries' }}
      />

      <div className="admin-application">
        <div>
          <section className="admin-panel" aria-labelledby="thread-title">
            <h2 id="thread-title">Conversation</h2>
            <ol className="admin-thread">
              {question.hackathon_question_messages.map((message) => (
                <li key={message.id} data-author={message.author}>
                  <p className="admin-thread-who">
                    <strong>{message.author === 'admin' ? (message.replier_name ?? message.admin_email ?? 'Team TES') : question.name}</strong>{message.author === 'admin' && <span className="admin-muted">as Team TES</span>}
                    <span>{dateTime.format(new Date(message.created_at))}</span>
                    {message.email_status && <span className="admin-thread-email" data-status={message.email_status} title={message.email_error ?? undefined}>{EMAIL_NOTE[message.email_status]}</span>}
                  </p>
                  <p className="admin-thread-body">{message.body}</p>
                </li>
              ))}
            </ol>
          </section>

          <section className="admin-panel" aria-labelledby="reply-title">
            <h2 id="reply-title">Reply</h2>
            {closed && <p className="admin-muted">This question is closed. Replying opens it to them again as answered.</p>}
            <QuestionReplyForm action={replyToQuestion.bind(null, question.id)} />
          </section>
        </div>

        <aside className="admin-application-side">
          <section className="admin-panel" aria-labelledby="state-title">
            <h2 id="state-title">Status</h2>
            <p className="admin-muted">{closed ? 'Closed: the asker can read it but not add to it.' : 'Open: the asker can add follow-ups from their link.'}</p>
            <form action={setQuestionStatus.bind(null, question.id, closed ? 'answered' : 'closed')}>
              <button className="admin-button admin-button-quiet" type="submit">{closed ? 'Open it again' : 'Close the question'}</button>
            </form>
          </section>
          {isAdmin && (
            <section className="admin-panel" aria-labelledby="danger-title">
              <h2 id="danger-title">Remove the question</h2>
              <p className="admin-muted">For spam. Removes the question and every message for good; the asker&apos;s link stops working.</p>
              <DeleteButton action={deleteQuestion.bind(null, question.id)} itemName={question.subject} label="Delete question" />
            </section>
          )}
        </aside>
      </div>
    </>
  );
}
