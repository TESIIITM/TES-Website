import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { ArrowLeft, Lock } from 'lucide-react';
import { QUESTION_TOKEN, questionStatusLabel } from '@/lib/hackathon/options';
import { loadQuestionByToken } from '@/lib/hackathon/questions';
import { loadHackathonSettings } from '@/lib/hackathon/server';
import { followUpQuestion } from '../../actions';
import { HackFrame } from '../../topbar';
import { FollowUpForm } from './follow-up-form';

// A private page: kept out of search engines, and its address is not passed on to other sites.
export const metadata: Metadata = {
  title: 'Your question — campus/fix',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

const sentAt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata' });

export default async function QuestionPage({ params }: PageProps<'/hackathon/questions/[token]'>) {
  const { token } = await params;
  // A link that cannot be one of ours is turned away before anything else runs.
  if (!QUESTION_TOKEN.test(token)) notFound();
  await connection();
  const [question, settings] = await Promise.all([loadQuestionByToken(token), loadHackathonSettings()]);
  if (!question || settings?.is_public === false) notFound();
  const closed = question.status === 'closed';
  const messages = question.hackathon_question_messages;

  return (
    <HackFrame actions={<Link className="join-back" href="/hackathon"><ArrowLeft size={16} /> The hackathon</Link>}>
      <main className="join-main hack-thread-page">
        <p className="hack-private"><Lock size={15} aria-hidden="true" />Private: only you and the TES admins can see this. Keep the link to yourself.</p>
        <h1 className="hack-thread-title">{question.subject}</h1>
        <p className="hack-thread-meta">{questionStatusLabel(question.status)} · asked by {question.name} · {messages.length} {messages.length === 1 ? 'message' : 'messages'}</p>

        <ol className="hack-thread">
          {messages.map((message) => (
            <li key={message.id} className="hack-comment" data-author={message.author}>
              <p className="hack-comment-head">
                <span className="hack-avatar" aria-hidden="true">
                  {message.author === 'admin'
                    ? <svg viewBox="0 0 200 200" width="20" height="20"><circle cx="100" cy="100" r="77" fill="none" stroke="currentColor" strokeWidth="10" /><path d="M100 0 111 85 100 100 89 85ZM200 100 115 111 100 100 115 89ZM100 200 89 115 100 100 111 115ZM0 100 85 89 100 100 85 111Z" fill="currentColor" /></svg>
                    : question.name.trim().charAt(0).toUpperCase()}
                </span>
                <strong>{message.author === 'admin' ? 'Team TES' : 'You'}</strong>
                <span>wrote on <time dateTime={message.created_at}>{sentAt.format(new Date(message.created_at))}</time></span>
                {message.author === 'admin' && <span className="hack-comment-role">Organisers</span>}
              </p>
              <p className="hack-comment-body">{message.body}</p>
            </li>
          ))}
        </ol>

        <section className="hk-card hack-thread-reply" aria-label="Reply">
          {closed ? (
            <p className="hack-prose">The organisers have closed this question. To ask something else, use the form on the <Link href="/hackathon#questions">hackathon page</Link>.</p>
          ) : (
            <FollowUpForm action={followUpQuestion.bind(null, token)} />
          )}
        </section>
      </main>
    </HackFrame>
  );
}
