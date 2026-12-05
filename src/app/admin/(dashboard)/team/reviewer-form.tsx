'use client';

import { useActionState, useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { CheckboxGroup, FormMessage, SelectField, TextField } from '@/components/admin/fields';
import { SubmitButton } from '@/components/admin/submit-button';
import { initialFormState, type FormState } from '@/lib/admin/form-state';
import type { Tables } from '@/lib/supabase/database.types';
import { REVIEWER_YEARS, TEAMS } from '@/lib/reviewers';

type Action = (previous: FormState, formData: FormData) => Promise<FormState>;

/** A temporary password, shown once with a copy button. */
export function OneTimeSecret({ secret, email }: { secret: string; email?: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(secret);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };
  return (
    <div className="admin-secret" role="status">
      <p><strong>Temporary password{email ? ` for ${email}` : ''}</strong></p>
      <div className="admin-secret-value">
        <code>{secret}</code>
        <button className="admin-button admin-button-quiet" type="button" onClick={copy}>
          {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}{copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <p className="admin-field-hint">Shown only this once. Send it to them privately, not in a group chat. They should change it under Password after signing in.</p>
    </div>
  );
}

const yearOptions = [{ value: '', label: 'Choose their year' }, ...REVIEWER_YEARS.map((year) => ({ value: year.value, label: year.label }))];

export function AddReviewerForm({ action }: { action: Action }) {
  const [state, formAction] = useActionState(action, initialFormState);
  // After a save, clear the form for the next person by remounting the fields.
  const key = state.status === 'saved' ? state.secret : 'form';
  return (
    <form className="admin-form" action={formAction} noValidate key={key}>
      {state.status === 'saved' && state.secret ? (
        <div className="admin-field-wide"><FormMessage state={state} /><OneTimeSecret secret={state.secret} /></div>
      ) : <FormMessage state={state} />}
      <TextField name="name" label="Name" required maxLength={120} autoComplete="off" state={state} />
      <TextField name="email" label="Email" type="email" required maxLength={254} autoComplete="off" hint="Their institute email works best. They sign in with it." state={state} />
      <CheckboxGroup name="teams" label="Teams" options={TEAMS} state={state} hint="Tick every team they are on. 2nd years see applicants who chose one of them; 3rd years and up see every team." />
      <SelectField name="yearOfStudy" label="Their year" options={yearOptions} state={state} hint="They see applicants from earlier years only." />
      <div className="admin-form-actions"><SubmitButton pendingLabel="Creating…">Add reviewer</SubmitButton></div>
    </form>
  );
}

export function EditReviewerForm({ reviewer, action }: { reviewer: Tables<'reviewers'>; action: Action }) {
  const [state, formAction] = useActionState(action, initialFormState);
  return (
    <form className="admin-form" action={formAction} noValidate>
      <FormMessage state={state} />
      <TextField name="name" label="Name" required maxLength={120} state={state} defaultValue={reviewer.name} />
      <CheckboxGroup name="teams" label="Teams" options={TEAMS} state={state} defaultValue={reviewer.teams} hint="2nd years see applicants who chose one of these teams; 3rd years and up see every team." />
      <SelectField name="yearOfStudy" label="Their year" options={yearOptions.slice(1)} state={state} defaultValue={reviewer.year_of_study} hint="Update this each academic year." />
      <div className="admin-form-actions"><SubmitButton>Save changes</SubmitButton></div>
    </form>
  );
}

export function ResetPasswordForm({ action, email }: { action: (previous: FormState) => Promise<FormState>; email: string }) {
  const [state, formAction] = useActionState(action, initialFormState);
  return (
    <form className="admin-reset" action={formAction}>
      {state.status === 'saved' && state.secret ? <OneTimeSecret secret={state.secret} email={email} /> : <FormMessage state={state} />}
      <div className="admin-form-actions">
        <SubmitButton pendingLabel="Resetting…">Reset password</SubmitButton>
        <p className="admin-muted">Gives them a new temporary password. The old one stops working.</p>
      </div>
    </form>
  );
}
