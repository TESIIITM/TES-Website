'use client';

import { useActionState } from 'react';
import { FormMessage, SelectField, TextArea } from '@/components/admin/fields';
import { SubmitButton } from '@/components/admin/submit-button';
import { initialFormState, type FormState } from '@/lib/admin/form-state';
import { HACKATHON_STATUSES } from '@/lib/hackathon/options';

type Props = {
  action: (previous: FormState, formData: FormData) => Promise<FormState>;
  status: string;
  notes: string | null;
};

export function TeamReviewForm({ action, status, notes }: Props) {
  const [state, formAction] = useActionState(action, initialFormState);
  return (
    // Remounted after each save: React resets a select to its first default after a form action.
    <form key={JSON.stringify(state.values ?? null)} className="admin-form admin-form-single" action={formAction} noValidate>
      <FormMessage state={state} />
      <SelectField name="status" label="Status" state={state} defaultValue={status} options={HACKATHON_STATUSES.map((entry) => ({ value: entry.value, label: entry.label }))} />
      <TextArea name="adminNotes" label="Notes" rows={5} maxLength={5000} hint="Only admins see these." state={state} defaultValue={notes} />
      <div className="admin-form-actions"><SubmitButton>Save</SubmitButton></div>
    </form>
  );
}
