'use client';

import { useActionState } from 'react';
import { Checkbox, FormMessage, TextArea } from '@/components/admin/fields';
import { SubmitButton } from '@/components/admin/submit-button';
import { initialFormState, type FormState } from '@/lib/admin/form-state';
import { QUESTION_MAX } from '@/lib/hackathon/options';

type Props = { action: (previous: FormState, formData: FormData) => Promise<FormState> };

export function QuestionReplyForm({ action }: Props) {
  const [state, formAction] = useActionState(action, initialFormState);
  return (
    // Remounted after each send, so a sent reply clears the box.
    <form key={JSON.stringify(state)} className="admin-form admin-form-single" action={formAction} noValidate>
      <FormMessage state={state} />
      <TextArea name="body" label="Your reply" rows={6} maxLength={QUESTION_MAX} required hint="Emailed to the asker in full, signed as TES organisers, and shown on their private page." state={state} />
      <Checkbox name="close" label="Close the question after replying" hint="They can read it, but cannot add to it." state={state} defaultChecked={false} />
      <div className="admin-form-actions"><SubmitButton>Send reply</SubmitButton></div>
    </form>
  );
}
