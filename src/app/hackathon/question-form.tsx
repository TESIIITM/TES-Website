'use client';

import { useActionState, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { Check, Copy, Lock } from 'lucide-react';
import { initialFormState } from '@/lib/admin/form-state';
import { IIITM_EMAIL_DOMAIN, QUESTION_MAX } from '@/lib/hackathon/options';
import { askQuestion } from './actions';
import { CountedText, Field } from './field';

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button className="hk-button hk-button-go" type="submit" disabled={pending} aria-disabled={pending}>
      {pending ? 'Sending…' : 'Send the question'}
    </button>
  );
}

/** The private link, shown once after a question is sent, with a copy button. */
function PrivateLink({ path, email }: { path: string; email?: string }) {
  // Only shown after the action has run, so this is always in the browser.
  const url = new URL(path, window.location.href).toString();
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      // The link is on screen to copy by hand.
    }
  };
  return (
    <div className="join-done hack-done" role="status">
      <span className="join-done-mark" aria-hidden="true"><Check size={28} /></span>
      <h2>Your question is with the organisers.</h2>
      <p>
        Keep this private link. It opens your question and the replies, and only people who have it can see them.
        {email && <> When an organiser replies, the reply comes to {email}.</>}
      </p>
      <div className="hack-link-box">
        <a href={path} className="hack-link-url">{url}</a>
        <button className="hack-copy" type="button" onClick={copy}>
          {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
          {copied ? 'Copied' : 'Copy link'}
        </button>
      </div>
    </div>
  );
}

export function QuestionForm() {
  const [state, formAction] = useActionState(askQuestion, initialFormState);

  if (state.status === 'saved' && state.secret) return <PrivateLink path={state.secret} email={state.message} />;

  return (
    <form key={JSON.stringify(state.values ?? null)} className="hack-form" action={formAction} noValidate>
      {state.status === 'error' && state.message && <p className="join-message" role="alert">{state.message}</p>}
      <div className="join-trap" aria-hidden="true">
        <label htmlFor="question-website">Website</label>
        <input id="question-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      <div className="join-grid">
        <Field name="name" id="question-name" label="Your name" state={state}>
          {(props) => <input {...props} type="text" autoComplete="name" maxLength={120} required />}
        </Field>
        <Field name="email" id="question-email" label="College email" state={state} hint="The reply comes here.">
          {(props) => <input {...props} type="email" placeholder={`you@${IIITM_EMAIL_DOMAIN}`} autoComplete="email" maxLength={254} required />}
        </Field>
      </div>
      <Field name="subject" id="question-subject" label="Subject" state={state} wide>
        {(props) => <input {...props} type="text" placeholder="Can first years take part?" maxLength={120} required />}
      </Field>
      <Field name="body" id="question-body" label="Your question" state={state} wide>
        {(props) => <CountedText {...props} rows={5} max={QUESTION_MAX} />}
      </Field>
      <div className="hack-ask-row">
        <p className="hack-private"><Lock size={15} aria-hidden="true" />Only you and the TES admins can see your question and the replies.</p>
        <Submit />
      </div>
    </form>
  );
}
