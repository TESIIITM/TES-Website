'use client';

import { useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import { initialFormState, type FormState } from '@/lib/admin/form-state';
import { QUESTION_MAX } from '@/lib/hackathon/options';
import { CountedText, Field } from '../../field';

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button className="hk-button hk-button-go" type="submit" disabled={pending} aria-disabled={pending}>
      {pending ? 'Sending…' : 'Comment'}
    </button>
  );
}

export function FollowUpForm({ action }: { action: (previous: FormState, formData: FormData) => Promise<FormState> }) {
  const [state, formAction] = useActionState(action, initialFormState);
  return (
    // Remounted after each send, so a sent message clears the box.
    <form key={JSON.stringify(state)} className="hack-form" action={formAction} noValidate>
      {state.status === 'error' && state.message && <p className="join-message" role="alert">{state.message}</p>}
      {state.status === 'saved' && state.message && <p className="hack-sent" role="status">{state.message}</p>}
      <Field name="body" label="Add a message" state={state} wide>
        {(props) => <CountedText {...props} rows={4} max={QUESTION_MAX} />}
      </Field>
      <div className="hack-reply-row"><Submit /></div>
    </form>
  );
}
